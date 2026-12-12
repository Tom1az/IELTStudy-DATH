"""Builds the seed courses' recordings (MP3) and videos (MP4) from the script in
src/prisma/seed-media.ts, with Piper neural voices. See README.md in this folder.

    python media-gen/build_media.py --voices ~/piper-voices [--only word-stress] [--check]

Writes into ../frontend/public/media/<mediaPath>. --check transcribes every file with
Whisper and fails if it doesn't match the transcript closely enough.
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from piper import PiperVoice, SynthesisConfig

HERE = Path(__file__).resolve().parent
BACKEND = HERE.parent
FRONTEND = BACKEND.parent / "frontend"
OUT_ROOT = FRONTEND / "public" / "media"
FONT_DIR = FRONTEND / "node_modules" / "@fontsource" / "plus-jakarta-sans" / "files"

SR = 22050  # Piper's output rate
FPS = 30
SAMPLES_PER_FRAME = SR // FPS  # 735, so every segment can be a whole number of frames

VOICE_FILES = {
    "cori": ("en_GB-cori-high", None),
    "alba": ("en_GB-alba-medium", None),
    "northern": ("en_GB-northern_english_male-medium", None),
    "vctk": ("en_GB-vctk-medium", 4),  # speaker p259, a male southern English voice
}

# British letter names, as phonemes: Piper reads a lone capital letter as a word ("A" as "uh")
LETTERS = {
    "A": "ˈeɪ", "B": "bˈiː", "C": "sˈiː", "D": "dˈiː", "E": "ˈiː", "F": "ˈɛf", "G": "dʒˈiː",
    "H": "ˈeɪtʃ", "I": "ˈaɪ", "J": "dʒˈeɪ", "K": "kˈeɪ", "L": "ˈɛl", "M": "ˈɛm", "N": "ˈɛn",
    "O": "ˈəʊ", "P": "pˈiː", "Q": "kjˈuː", "R": "ˈɑː", "S": "ˈɛs", "T": "tˈiː", "U": "jˈuː",
    "V": "vˈiː", "W": "dˈʌbəljuː", "X": "ˈɛks", "Y": "wˈaɪ", "Z": "zˈɛd",
}
SPELLED = re.compile(r"\b[A-Z](?:-[A-Z]){1,}\b")

# Every sentence, and every spelled letter, is brought to the same speech level before the parts
# are joined, so no voice or word jumps out (measured on the voiced frames only).
TARGET_DBFS = -20.0

# Pauses, in seconds, modelled on recorded exam dialogues: a short beat between sentences of one
# turn and a quicker reply after a question.
SENTENCE_GAP = 0.32
AFTER_QUESTION_GAP = 0.38
LETTER_GROUP_GAP = 0.35  # between groups of three letters in a long spelled name
TURN_GAP = 0.45
REPLY_GAP = 0.3  # the other speaker answering a question
SAME_SPEAKER_GAP = 0.5  # a narrator's next paragraph, or one speaker's next line

# Spelled words: Piper is slowed down (a person spells more slowly than they talk), and each word
# gets up to this many takes until Whisper hears every letter right (see Voices.spell)
SPELL_SPEEDS = (1.55, 1.45, 1.65)
SPELL_ATTEMPTS = 16

# ---------------------------------------------------------------------------------------------
# Speech


class Voices:
    def __init__(self, folder: Path):
        self.folder = folder
        self.loaded: dict[str, PiperVoice] = {}
        self.unclear: list[str] = []  # spelled words no take got right, reported at the end

    def _voice(self, vid: str) -> tuple[PiperVoice, SynthesisConfig]:
        name, speaker = VOICE_FILES[vid]
        if vid not in self.loaded:
            self.loaded[vid] = PiperVoice.load(str(self.folder / f"{name}.onnx"))
        # A touch slower than the default, as in exam recordings. Low noise settings keep the
        # intonation steady from one sentence to the next instead of varying at random.
        return self.loaded[vid], SynthesisConfig(speaker_id=speaker, length_scale=1.06, noise_scale=0.45, noise_w_scale=0.55)

    def _sentences(self, vid: str, text: str) -> list[tuple[np.ndarray, str]]:
        """Each sentence Piper makes of `text`, trimmed and levelled, with its phonemes."""
        voice, cfg = self._voice(vid)
        out = []
        for chunk in voice.synthesize(text, syn_config=cfg):
            audio = trim(chunk.audio_int16_array)
            if audio.size:
                out.append((level(audio), "".join(chunk.phonemes)))
        return out

    def _speak(self, vid: str, text: str) -> list[np.ndarray]:
        """The sentences of `text` joined with natural pauses (a little longer after a question)."""
        parts: list[np.ndarray] = []
        for i, (audio, phonemes) in enumerate(self._sentences(vid, text)):
            if i:
                parts.append(silence(AFTER_QUESTION_GAP if prev.rstrip().endswith("?") else SENTENCE_GAP))
            parts.append(audio)
            prev = phonemes
        return parts

    def _spelling_takes(self, vid: str, letters: list[str]):
        """Ways to say a spelled word, tried in turn: the letters as one list in a single breath
        (the most natural intonation), then in groups of three, as people spell long names."""
        voice, base = self._voice(vid)
        for attempt in range(SPELL_ATTEMPTS):
            ls = SPELL_SPEEDS[attempt % len(SPELL_SPEEDS)]
            cfg = SynthesisConfig(speaker_id=base.speaker_id, length_scale=ls, noise_scale=0.45, noise_w_scale=0.55)
            if attempt % 2 == 0 or len(letters) <= 4:
                chunks = [", ".join(f"[[ {LETTERS[x]} ]]" for x in letters) + "."]
            else:
                chunks = [", ".join(f"[[ {LETTERS[x]} ]]" for x in letters[i : i + 3]) + "." for i in range(0, len(letters), 3)]
            parts: list[np.ndarray] = []
            for chunk in chunks:
                if parts:
                    parts.append(silence(LETTER_GROUP_GAP))
                parts += [level(trim(c.audio_int16_array), TARGET_DBFS - 1.0) for c in voice.synthesize(chunk, syn_config=cfg)]
            yield np.concatenate(parts)

    def spell(self, vid: str, word: str) -> np.ndarray:
        """A spelled word such as H-A-R-T-L-E-Y. Piper often blurs a letter (M heard as N, a G as
        a D, a first A swallowed), so each take is transcribed with Whisper and the first one in
        which every letter is heard correctly is kept; if none is, the closest one, with a warning."""
        import difflib

        letters = word.split("-")
        target = "".join(letters)
        best: tuple[float, np.ndarray | None] = (-1.0, None)
        for take in self._spelling_takes(vid, letters):
            heard = heard_letters(take)
            if heard == target:
                return take
            score = difflib.SequenceMatcher(None, heard, target).ratio()
            if score > best[0]:
                best = (score, take)
        print(f"  warning: no take of {word} ({vid}) was heard letter for letter; kept the closest ({best[0]:.2f})", file=sys.stderr)
        self.unclear.append(f"{word} ({vid})")
        return best[1]

    def say(self, vid: str, text: str) -> np.ndarray:
        """Speaks one turn. Spelled words such as H-A-R-T-L-E-Y are read as one list with the
        intonation of a person spelling (see `spell`), at the same level as the rest of the turn."""
        parts: list[np.ndarray] = []
        pos = 0
        for m in SPELLED.finditer(text):
            before = text[pos : m.start()].strip()
            if before:
                parts += self._speak(vid, before) + [silence(SENTENCE_GAP)]
            parts += [self.spell(vid, m.group(0)), silence(SENTENCE_GAP)]
            pos = m.end()
        rest = text[pos:].strip(" .")
        if rest:
            parts += self._speak(vid, text[pos:].strip())
        while parts and not parts[-1].any():
            parts.pop()  # no trailing pause: the caller decides the gap after a turn
        return np.concatenate(parts) if parts else silence(0.1)


_whisper = None


def heard_letters(audio: np.ndarray) -> str:
    """The letters Whisper hears in a spelled word (Piper's 22.05 kHz audio, resampled to 16 kHz)."""
    global _whisper
    if _whisper is None:
        from faster_whisper import WhisperModel

        _whisper = WhisperModel("small.en", device="cpu", compute_type="int8")
    x = audio.astype(np.float32) / 32768
    pcm = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), x).astype(np.float32)
    segs, _ = _whisper.transcribe(pcm, language="en", beam_size=5, initial_prompt="The caller spells the name letter by letter: B-R-O-W-N.")
    return "".join(c for c in " ".join(s.text for s in segs).upper() if c.isalpha())


def silence(seconds: float) -> np.ndarray:
    return np.zeros(int(SR * seconds), dtype=np.int16)


def trim(audio: np.ndarray, threshold: int = 300) -> np.ndarray:
    """Cuts leading and trailing silence, keeping 40 ms so consonants aren't clipped."""
    loud = np.nonzero(np.abs(audio) > threshold)[0]
    if loud.size == 0:
        return audio
    pad = int(SR * 0.04)
    return audio[max(0, loud[0] - pad) : loud[-1] + pad]


def _biquad_gain(b: list[float], a: list[float], freqs: np.ndarray, rate: float) -> np.ndarray:
    z = np.exp(-2j * np.pi * freqs / rate)
    return np.abs((b[0] + b[1] * z + b[2] * z**2) / (a[0] + a[1] * z + a[2] * z**2))


def k_weighted(x: np.ndarray) -> np.ndarray:
    """The signal as loudness meters hear it (ITU-R BS.1770 K-weighting: a high shelf that
    counts the 2-4 kHz region more, and a low cut), applied in the frequency domain."""
    freqs = np.fft.rfftfreq(len(x), 1 / SR)
    shelf = _biquad_gain([1.53512485958697, -2.69169618940638, 1.19839281085285], [1.0, -1.69065929318241, 0.73248077421585], freqs, 48000)
    lowcut = _biquad_gain([1.0, -2.0, 1.0], [1.0, -1.99004745483398, 0.99007225036621], freqs, 48000)
    return np.fft.irfft(np.fft.rfft(x) * shelf * lowcut, n=len(x))


def level(audio: np.ndarray, target_dbfs: float = TARGET_DBFS) -> np.ndarray:
    """Scales speech so its voiced frames sit at `target_dbfs` of K-weighted level, so a deep
    voice and a bright one sound equally loud, without clipping."""
    x = audio.astype(np.float32)
    frame = int(SR * 0.02)
    n = len(x) // frame
    if n == 0:
        return audio
    rms = np.sqrt((x[: n * frame].reshape(n, frame) ** 2).mean(axis=1))
    voiced = rms > rms.max() * 0.1
    if not voiced.any():
        return audio
    weighted = k_weighted(x)[: n * frame].reshape(n, frame)[voiced]
    gain = 10 ** (target_dbfs / 20) * 32768 / float(np.sqrt((weighted**2).mean()))
    gain = min(gain, 0.98 * 32767 / max(1.0, float(np.abs(x).max())))
    return np.clip(x * gain, -32768, 32767).astype(np.int16)


def write_wav(path: Path, audio: np.ndarray) -> None:
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(audio.astype(np.int16).tobytes())


def ffmpeg(*args: str) -> None:
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args], check=True)


# Broadcast loudness (EBU R128 style, -16 LUFS for speech on the web), 44.1 kHz. Two passes:
# measure, then apply one fixed gain (linear mode), so the level never drifts within a file.
LOUDNORM = "loudnorm=I=-16:TP=-1.5:LRA=11"


def loudnorm_filter(wav: Path) -> str:
    probe = subprocess.run(
        ["ffmpeg", "-hide_banner", "-i", str(wav), "-af", f"{LOUDNORM}:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True, check=True,
    ).stderr
    start = probe.rindex("{")
    m = json.loads(probe[start : probe.index("}", start) + 1])
    return (
        f"{LOUDNORM}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
        f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample=44100"
    )


def turn_gap(previous: dict, line: dict) -> float:
    """The pause before `line`: a quick reply to a question, a normal hand-over between speakers,
    and a longer breath when the same voice carries on (a narrator's next paragraph)."""
    if previous.get("speaker", "") == line.get("speaker", ""):
        return SAME_SPEAKER_GAP
    return REPLY_GAP if previous["text"].rstrip().endswith("?") else TURN_GAP


def build_audio(spec: dict, voices: Voices, out: Path) -> None:
    parts = [silence(0.6)]
    previous = None
    for line in spec["lines"]:
        vid = spec["voices"][line.get("speaker", "")]
        if previous is not None:
            parts.append(silence(turn_gap(previous, line)))
        parts.append(voices.say(vid, line.get("tts") or line["text"]))
        previous = line
    parts.append(silence(1.0))
    with tempfile.TemporaryDirectory() as tmp:
        wav = Path(tmp) / "a.wav"
        write_wav(wav, np.concatenate(parts))
        # Constant bit rate, so the browser's time bar and seeking are exact
        ffmpeg("-i", str(wav), "-af", loudnorm_filter(wav), "-ac", "1", "-c:a", "libmp3lame", "-b:a", "96k", "-map_metadata", "-1", str(out))


# ---------------------------------------------------------------------------------------------
# Slides

W, H = 1920, 1080
IVORY = "#FBFCEE"
INK = "#343B1B"
MUTED = "#626950"
LINE = "#E0E5D4"
BRAND = "#3971B8"
WHITE = "#FFFFFF"
SKILL = {  # accent, tint, ink
    "Listening": ("#3971B8", "#E3ECF7", "#24497A"),
    "Reading": ("#B8921F", "#F6E6A5", "#5C4A0E"),
    "Writing": ("#7F9148", "#E6EDCF", "#46521F"),
    "Speaking": ("#7A6A4F", "#ECE7DC", "#4B3F2A"),
}
MARGIN = 140
CAPTION_TOP = 900


def font(weight: int, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT_DIR / f"plus-jakarta-sans-latin-{weight}-normal.woff"), size)


def wrap(draw: ImageDraw.ImageDraw, text: str, f: ImageFont.FreeTypeFont, width: int) -> list[str]:
    lines: list[str] = []
    current = ""
    for word in text.split():
        trial = f"{current} {word}".strip()
        if draw.textlength(trial, font=f) <= width or not current:
            current = trial
        else:
            lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def draw_frame(label: str) -> tuple[Image.Image, ImageDraw.ImageDraw, tuple[str, str, str]]:
    accent = SKILL[label.split()[-1]]
    img = Image.new("RGB", (W, H), IVORY)
    d = ImageDraw.Draw(img)
    # Brand mark and the skill pill, top corners
    d.text((MARGIN, 64), "IELTStudy", font=font(800, 34), fill=BRAND)
    pill = font(700, 24)
    tw = d.textlength(label.upper(), font=pill)
    x1 = W - MARGIN
    d.rounded_rectangle((x1 - tw - 48, 60, x1, 108), radius=24, fill=accent[1])
    d.text((x1 - tw - 24, 70), label.upper(), font=pill, fill=accent[2])
    return img, d, accent


def draw_caption(d: ImageDraw.ImageDraw, text: str) -> None:
    for size in (36, 32, 28):
        f = font(500, size)
        lines = wrap(d, text, f, W - 2 * MARGIN - 80)
        if len(lines) <= 2 or size == 28:
            break
    lh = int(size * 1.4)
    box_h = lh * len(lines) + 44
    top = H - 48 - box_h
    d.rounded_rectangle((MARGIN, top, W - MARGIN, H - 48), radius=20, fill=INK)
    for i, line in enumerate(lines):
        tw = d.textlength(line, font=f)
        d.text(((W - tw) / 2, top + 22 + i * lh), line, font=f, fill=WHITE)


def draw_title(d, slide, accent) -> None:
    # Soft circles on the right, in the skill's colours
    d.ellipse((1180, 170, 1700, 690), fill=accent[1])
    d.ellipse((1440, 470, 1760, 790), fill=accent[0])
    d.ellipse((1250, 560, 1400, 710), fill=WHITE)
    # Smaller type rather than a lone short word on the last line
    for size in (92, 84, 76):
        lines = wrap(d, slide["heading"], font(800, size), 1000)
        if len(lines[-1]) > 3:
            break
    y = 300
    for line in lines:
        d.text((MARGIN, y), line, font=font(800, size), fill=INK)
        y += int(size * 1.22)
    d.text((MARGIN, y + 28), slide["subheading"], font=font(500, 44), fill=MUTED)


def draw_heading(d, text: str) -> int:
    d.text((MARGIN, 170), text, font=font(800, 66), fill=INK)
    return 300


def draw_items(d, items: list[dict], shown: int, current: int, accent, top: int) -> None:
    # Shrink the text if the cards wouldn't fit above the caption
    texts = [(i, it["text"]) for i, it in enumerate(items[:shown]) if it.get("text")]
    for size in (42, 37, 33):
        f = font(600, size)
        lh = int(size * 1.33)
        pad = 48 if size == 42 else 36
        wrapped = [(i, wrap(d, t, f, W - 2 * MARGIN - 160)) for i, t in texts]
        total = sum(lh * len(ls) + pad + 20 for _, ls in wrapped)
        if top + total <= CAPTION_TOP - 20:
            break
    y = top
    for n, (i, lines) in enumerate(wrapped, start=1):
        h = lh * len(lines) + pad
        active = i == current
        d.rounded_rectangle((MARGIN, y, W - MARGIN, y + h), radius=22, fill=accent[1] if active else WHITE, outline=accent[0] if active else LINE, width=3)
        cx, cy = MARGIN + 58, y + h / 2
        d.ellipse((cx - 24, cy - 24, cx + 24, cy + 24), fill=accent[0])
        nf = font(800, 28)
        d.text((cx - d.textlength(str(n), font=nf) / 2, cy - 19), str(n), font=nf, fill=WHITE)
        for j, line in enumerate(lines):
            d.text((MARGIN + 112, y + pad / 2 + j * lh - 2), line, font=f, fill=INK)
        y += h + 20


def draw_quote(d, quote: str, accent, top: int) -> int:
    f = font(700, 54)
    lines = wrap(d, quote, f, W - 2 * MARGIN - 160)
    h = 74 * len(lines) + 80
    d.rounded_rectangle((MARGIN, top, W - MARGIN, top + h), radius=26, fill=WHITE, outline=accent[0], width=4)
    d.text((MARGIN + 40, top + 8), "“", font=font(800, 110), fill=accent[0])
    for j, line in enumerate(lines):
        d.text((MARGIN + 110, top + 40 + j * 74), line, font=f, fill=INK)
    return top + h + 36


# Hollins Park, in slide coordinates. The letters' places follow the guide's directions.
DX = 240  # the map sits right of the heading column
MAP_PLACES = {
    "A": ((640, 520), "Café"),
    "B": ((1420, 520), "Rose garden"),
    "C": ((1196, 520), "Playground"),
    "D": ((960, 252), "Observatory"),
    "E": ((1080, 790), "Toilets"),
    "F": ((840, 790), None),  # not used
}


def draw_map(d, reveal: bool) -> None:
    def box(x1, y1, x2, y2):
        return (x1 + DX, y1, x2 + DX, y2)

    d.rounded_rectangle(box(420, 190, 1500, 860), radius=36, fill="#E6EDCF", outline="#7F9148", width=5)
    # The gate is a gap in the south wall
    d.rectangle(box(910, 852, 1010, 866), fill="#E6EDCF")
    for b in ((935, 700, 985, 866), (700, 680, 1240, 720), (680, 330, 720, 720), (1220, 330, 1260, 720), (680, 310, 1260, 350)):
        d.rectangle(box(*b), fill="#F3EBD0")
    # Lake and boathouse
    d.ellipse(box(760, 400, 1140, 640), fill="#A9C4E6", outline=BRAND, width=3)
    d.text((900 + DX, 500), "Lake", font=font(700, 32), fill="#24497A")
    d.rounded_rectangle(box(738, 492, 808, 548), radius=8, fill="#7A6A4F")
    small = font(600, 24)
    d.text((725 + DX, 556), "Boathouse", font=small, fill=INK)
    d.text((906 + DX, 812), "Main gate", font=small, fill=INK)
    # North arrow
    d.polygon([(1440 + DX, 226), (1424 + DX, 266), (1456 + DX, 266)], fill=INK)
    d.text((1430 + DX, 270), "N", font=font(800, 28), fill=INK)
    letter_font = font(800, 34)
    for letter, ((x, y), name) in MAP_PLACES.items():
        x += DX
        d.ellipse((x - 30, y - 30, x + 30, y + 30), fill=WHITE, outline=BRAND, width=4)
        d.text((x - d.textlength(letter, font=letter_font) / 2, y - 22), letter, font=letter_font, fill=BRAND)
        if reveal and name:
            lf = font(700, 26)
            tw = d.textlength(name, font=lf)
            ty = y + 36 if letter not in ("E", "F") else y - 76
            d.rounded_rectangle((x - tw / 2 - 12, ty, x + tw / 2 + 12, ty + 40), radius=10, fill=BRAND)
            d.text((x - tw / 2, ty + 6), name, font=lf, fill=WHITE)


def draw_map_column(d, slide) -> None:
    y = 200
    for line in wrap(d, slide["heading"], font(800, 52), 480):
        d.text((MARGIN, y), line, font=font(800, 52), fill=INK)
        y += 66
    y += 30
    f = font(600, 30)
    if slide["reveal"]:
        rows = [f"{k}  {v[1]}" for k, v in MAP_PLACES.items() if v[1]] + ["F  not used"]
    else:
        rows = ["Find:", "café", "rose garden", "playground", "observatory", "toilets"]
    for row in rows:
        d.text((MARGIN, y), row, font=f, fill=MUTED if row == "Find:" else INK)
        y += 46


def render_slide(spec: dict, slide: dict, shown: int, caption: str) -> Image.Image:
    img, d, accent = draw_frame(spec["label"])
    kind = slide["kind"]
    if kind == "title":
        draw_title(d, slide, accent)
    elif kind == "map":
        draw_map_column(d, slide)
        draw_map(d, slide["reveal"])
    else:
        top = draw_heading(d, slide["heading"])
        if kind == "example":
            top = draw_quote(d, slide["quote"], accent, top)
        draw_items(d, slide["items"], shown, shown - 1, accent, top)
    draw_caption(d, caption)
    return img


def build_video(spec: dict, voices: Voices, out: Path) -> None:
    guide = spec.get("guide")
    segments: list[tuple[Image.Image, np.ndarray]] = []
    for si, slide in enumerate(spec["slides"]):
        vid = guide["voice"] if guide and guide["slide"] == si else spec["voice"]
        for ii, item in enumerate(slide["items"]):
            speech = voices.say(vid, item.get("tts") or item["say"])
            lead = 0.5 if ii == 0 else 0.25
            tail = 0.9 if ii == len(slide["items"]) - 1 else 0.35
            audio = np.concatenate([silence(lead), speech, silence(tail)])
            # Pad to whole frames so picture and sound stay in step to the sample
            audio = np.concatenate([audio, silence((-len(audio) % SAMPLES_PER_FRAME) / SR)])
            segments.append((render_slide(spec, slide, ii + 1, item["say"]), audio))

    with tempfile.TemporaryDirectory() as tmp:
        t = Path(tmp)
        concat = []
        audio_parts = []
        n = 0

        def add(img: Image.Image, frames: int, audio: np.ndarray) -> None:
            nonlocal n
            path = t / f"f{n:04d}.png"
            img.save(path)
            concat.append(f"file '{path}'\nduration {frames / FPS:.6f}")
            audio_parts.append(audio)
            n += 1

        FADE = 10  # frames of cross-fade between segments
        for k, (img, audio) in enumerate(segments):
            frames = len(audio) // SAMPLES_PER_FRAME
            if k == 0:
                # Fade in from the background colour
                base = Image.new("RGB", (W, H), IVORY)
                for f in range(FADE):
                    add(Image.blend(base, img, (f + 1) / FADE), 1, audio[f * SAMPLES_PER_FRAME : (f + 1) * SAMPLES_PER_FRAME])
                add(img, frames - FADE, audio[FADE * SAMPLES_PER_FRAME :])
            else:
                prev = segments[k - 1][0]
                for f in range(FADE):
                    add(Image.blend(prev, img, (f + 1) / FADE), 1, audio[f * SAMPLES_PER_FRAME : (f + 1) * SAMPLES_PER_FRAME])
                add(img, frames - FADE, audio[FADE * SAMPLES_PER_FRAME :])
        # The concat demuxer needs the last file repeated
        concat.append(f"file '{t / f'f{n - 1:04d}.png'}'")
        (t / "list.txt").write_text("\n".join(concat) + "\n")
        wav = t / "a.wav"
        write_wav(wav, np.concatenate(audio_parts))
        ffmpeg(
            "-f", "concat", "-safe", "0", "-i", str(t / "list.txt"),
            "-i", str(wav),
            "-vf", f"fps={FPS},format=yuv420p",
            "-c:v", "libx264", "-preset", "slow", "-tune", "stillimage", "-crf", "20",
            "-af", loudnorm_filter(wav), "-c:a", "aac", "-b:a", "128k", "-ac", "1",
            "-shortest", "-movflags", "+faststart", "-map_metadata", "-1",
            str(out),
        )


# ---------------------------------------------------------------------------------------------
# Checking with speech recognition


def words(text: str) -> list[str]:
    text = re.sub(r"\[\[.*?\]\]", " ", text.lower())
    return re.findall(r"[a-z0-9']+", text)


def check(specs: list[dict]) -> bool:
    import difflib

    from faster_whisper import WhisperModel

    model = WhisperModel("small.en", device="cpu", compute_type="int8")
    ok = True
    for spec in specs:
        path = OUT_ROOT / spec["mediaPath"]
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000", "-f", "s16le", "-"], capture_output=True, check=True).stdout
        pcm = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
        segs, _ = model.transcribe(pcm, beam_size=5)
        heard = " ".join(s.text for s in segs)
        if spec["type"] == "video":
            expected = " ".join(i["say"] for s in spec["slides"] for i in s["items"])
        else:
            expected = " ".join(l["text"] for l in spec["lines"])
        # Digits and spelled letters are transcribed in many forms, so compare words only
        a, b = [w for w in words(expected) if not w.isdigit() and len(w) > 1], [w for w in words(heard) if not w.isdigit() and len(w) > 1]
        ratio = difflib.SequenceMatcher(None, a, b).ratio()
        status = "ok " if ratio >= 0.85 else "LOW"
        ok &= ratio >= 0.85
        print(f"{status} {ratio:.2f} {spec['mediaPath']}", flush=True)
        if ratio < 0.85:
            print("    heard:", heard.strip())
    return ok


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--voices", type=Path, required=True, help="folder with the Piper .onnx voices")
    ap.add_argument("--only", help="build only media paths containing this text")
    ap.add_argument("--check", action="store_true", help="transcribe the files with Whisper afterwards")
    ap.add_argument("--check-only", action="store_true")
    args = ap.parse_args()

    spec_json = subprocess.run(["node", str(HERE / "export-spec.ts")], cwd=BACKEND, capture_output=True, check=True, text=True).stdout
    specs = [s for s in json.loads(spec_json) if not args.only or args.only in s["mediaPath"]]

    if not args.check_only:
        voices = Voices(args.voices)
        for spec in specs:
            out = OUT_ROOT / spec["mediaPath"]
            out.parent.mkdir(parents=True, exist_ok=True)
            (build_audio if spec["type"] == "listening_audio" else build_video)(spec, voices, out)
            print("built", spec["mediaPath"], flush=True)
        if voices.unclear:
            # Try another voice for that speaker in seed-media.ts, or other letters
            print("Spelled words not heard letter for letter: " + ", ".join(voices.unclear), file=sys.stderr)
            sys.exit(1)
    if (args.check or args.check_only) and not check(specs):
        sys.exit(1)


if __name__ == "__main__":
    main()

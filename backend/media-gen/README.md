# media-gen: recordings and videos for the seed courses

`build_media.py` turns the script in [`src/prisma/seed-media.ts`](../src/prisma/seed-media.ts)
into the files in [`frontend/public/media/seed/`](../../frontend/public/media/seed/):

- **Recordings (MP3):** the three quiz recordings in the seed (placement test and the
  Foundations quiz) and seven lesson practice recordings. Each speaker has their own voice.
- **Videos (MP4, 1080p):** a narrated explainer for each of the nine core lessons, plus a
  map-labelling video. Points appear as they are spoken, with captions.

The files are committed, so you only need this folder to change a recording or a video.
The transcripts the learner sees come from the same file (`seed-media.ts`, and `seed-data.ts`
for the quiz recordings), so what is shown always matches what is said.

## Run it

Python 3.11+ and `ffmpeg` on the PATH. From `backend/`:

```bash
python3 -m venv media-gen/.venv && media-gen/.venv/bin/pip install -r media-gen/requirements.txt
# The four voices (about 320 MB), from https://huggingface.co/rhasspy/piper-voices
#   en_GB-cori-high, en_GB-alba-medium, en_GB-northern_english_male-medium, en_GB-vctk-medium
#   (each is an .onnx file and its .onnx.json; put them in one folder)
media-gen/.venv/bin/python media-gen/build_media.py --voices ~/piper-voices --check
```

`--only <text>` rebuilds only the files whose path contains the text. `--check` transcribes
every file with Whisper and fails if fewer than 85% of the words match the transcript.

After changing a transcript, also update existing databases with `npm run seed:sync-content`
(it adds new passages; for a changed transcript, edit the passage or reseed).

## How it works

- Speech: [Piper](https://github.com/rhasspy/piper) neural voices, offline, slightly slower than
  their default speed and with less random variation, so a voice keeps the same tone from one
  sentence to the next. A line can carry phonemes (`tts` in `seed-media.ts`) to force a stress,
  e.g. PREsent / preSENT.
- Spelled words (`W-H-I-T-C-O-M-B-E`): read as one list, a little slower than speech, with the
  rising tone of a list and a falling tone on the last letter, as a person spells a name. Piper
  sometimes blurs a letter (M heard as N, G as D), so each spelled word is made in several takes
  and transcribed with Whisper (so `faster-whisper` is needed for every build), and the first take
  in which every letter is heard right is kept. The build fails if no take is right: give that
  speaker another voice in `seed-media.ts` (`alba` spells most clearly) or change the letters.
- Level: every sentence is brought to the same perceived loudness (K-weighted, as in ITU-R
  BS.1770) before the lines are joined, so no speaker or sentence is much louder than the rest.
  The finished file is then normalised to −16 LUFS in two passes with one fixed gain, which keeps
  those differences small.
- Pauses: about 0.3 s between sentences, a little longer after a question, 0.3 s when someone
  answers a question, 0.45 s when the speaker changes otherwise, and 0.5 s when the same speaker
  goes on with a new line.
- Audio: 44.1 kHz, constant bit rate (so the time bar and seeking in the browser are exact).
- Video: slides drawn with Pillow in the app's colours and font (Plus Jakarta Sans), one image per
  spoken point, cross-faded, encoded with H.264 + AAC and `+faststart`. Every segment is a whole
  number of frames, so picture and sound stay in step.

## Voice licences

| Voice | Used for | Licence |
| --- | --- | --- |
| `en_GB-cori-high` | Narrator, receptionist | Public domain |
| `en_GB-alba-medium` | Woman in the booking, candidate | CC BY 4.0 |
| `en_GB-northern_english_male-medium` | Narrator, caller, examiner | CC BY-SA 4.0 |
| `en_GB-vctk-medium` (speaker p259) | Lecture in the placement test | CC BY 4.0 (VCTK corpus, University of Edinburgh) |

The voices come from the Piper project (rhasspy/piper-voices). The recordings are synthetic:
no real person was recorded.

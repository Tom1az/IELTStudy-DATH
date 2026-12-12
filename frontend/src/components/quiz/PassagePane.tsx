"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import type { Passage, SkillCategory } from "@/lib/types";
import { LinkedText } from "@/components/ui";
import { AudioPlayer } from "@/components/media/AudioPlayer";
import { TextWithMedia } from "@/components/media/TextWithMedia";
import { cx } from "@/lib/format";

type ScriptLine = { speaker?: string; text: string };

// English voices, British first, with the better-sounding built-in voices ahead of the rest
const rankVoices = (all: SpeechSynthesisVoice[]) =>
  all
    .filter((v) => v.lang.toLowerCase().startsWith("en"))
    .sort((a, b) => {
      const score = (v: SpeechSynthesisVoice) =>
        (v.lang.toLowerCase().includes("gb") ? 4 : 0) + (/natural|neural|premium|enhanced|google/i.test(v.name) ? 2 : 0) + (v.localService ? 1 : 0);
      return score(b) - score(a);
    });

/**
 * Reads a transcript aloud with the browser's speech synthesis, for recordings that have no
 * audio file. Each speaker gets a different voice. Pausing remembers the last word spoken and
 * playing carries on from there; the bar follows the characters spoken so far.
 */
function SpeechPlayer({ lines, onLine }: { lines: ScriptLine[]; onLine: (index: number) => void }) {
  const [supported, setSupported] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  // Where reading stopped: the line, and the character in it (always at the start of a word)
  const [pos, setPos] = useState({ line: 0, char: 0 });
  const posRef = useRef(pos);
  // Bumped on every start and stop, so events from a cancelled utterance are ignored
  const run = useRef(0);

  useEffect(() => {
    const runs = run;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSupported(false);
      return;
    }
    const load = () => setVoices(rankVoices(window.speechSynthesis.getVoices()));
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      runs.current++;
      window.speechSynthesis.cancel();
    };
  }, []);

  const speakers = Array.from(new Set(lines.map((l) => l.speaker ?? "")));
  const lengths = lines.map((l) => l.text.length);
  const total = lengths.reduce((a, b) => a + b, 0) || 1;
  const done = lengths.slice(0, pos.line).reduce((a, b) => a + b, 0) + pos.char;
  const finished = pos.line >= lines.length;

  const move = (next: { line: number; char: number }) => {
    posRef.current = next;
    setPos(next);
    onLine(next.line < lines.length ? next.line : -1);
  };

  const stop = () => {
    run.current++;
    window.speechSynthesis.cancel();
    setPlaying(false);
  };

  const speak = (from: { line: number; char: number }) => {
    const synth = window.speechSynthesis;
    run.current++;
    synth.cancel();
    const token = run.current;
    const say = (line: number, char: number) => {
      if (token !== run.current) return;
      if (line >= lines.length) {
        move({ line: lines.length, char: 0 });
        setPlaying(false);
        return;
      }
      move({ line, char });
      const u = new SpeechSynthesisUtterance(lines[line].text.slice(char));
      const voice = voices.length ? voices[speakers.indexOf(lines[line].speaker ?? "") % voices.length] : undefined;
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? "en-GB";
      u.rate = rate;
      u.onboundary = (e) => {
        if (token === run.current && e.name === "word") move({ line, char: char + e.charIndex });
      };
      u.onend = () => setTimeout(() => say(line + 1, 0), 350);
      u.onerror = (e) => {
        // "interrupted" and "canceled" come from our own stop(); anything else skips the line
        if (e.error !== "interrupted" && e.error !== "canceled") say(line + 1, 0);
      };
      synth.speak(u);
    };
    setPlaying(true);
    say(from.line, from.char);
  };

  const toggle = () => {
    if (playing) stop();
    else speak(finished ? { line: 0, char: 0 } : posRef.current);
  };

  const changeRate = () => {
    const next = rate >= 1.25 ? 0.75 : rate + 0.25;
    setRate(next);
    // Takes effect from the current word
    if (playing) setTimeout(() => speak(posRef.current), 0);
  };

  if (!supported) {
    return <p className="text-xs text-ink-muted">Audio playback isn&apos;t supported in this browser, so the transcript is shown instead.</p>;
  }

  return (
    <div className="rounded-2xl bg-brand p-4 text-white">
      <div className="flex items-center gap-3">
        <button type="button" onClick={toggle} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand" aria-label={playing ? "Pause recording" : "Play recording"}>
          {playing ? <Pause className="h-5 w-5 fill-brand" /> : <Play className="ml-0.5 h-5 w-5 fill-brand" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 text-xs text-white/80"><Volume2 className="h-3.5 w-3.5" /> Read aloud by your browser · line {Math.min(pos.line + 1, lines.length)} of {lines.length}</p>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/25" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((done / total) * 100)} aria-label="Position in the recording">
            <div className="h-full bg-white transition-[width] duration-200" style={{ width: `${finished ? 100 : (done / total) * 100}%` }} />
          </div>
        </div>
        <button type="button" className="w-11 text-xs font-semibold" onClick={changeRate} aria-label={`Speed ${rate}x, change speed`}>{rate}x</button>
        <button type="button" onClick={() => speak({ line: 0, char: 0 })} aria-label="Restart recording" className="rounded p-1 hover:bg-white/10"><RotateCcw className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/**
 * Listening audio. A set with an audio file plays it in AudioPlayer; otherwise the transcript
 * is read aloud by the browser (SpeechPlayer).
 */
export function ListeningPlayer({ passage, showScript }: { passage: Passage; showScript: boolean }) {
  const lines = passage.audioScript ?? [];
  const [speaking, setSpeaking] = useState(-1);
  const noSpeech = typeof window !== "undefined" && !("speechSynthesis" in window);
  return (
    <div>
      {passage.audioUrl ? <AudioPlayer src={passage.audioUrl} title={passage.title} /> : <SpeechPlayer lines={lines} onLine={setSpeaking} />}
      {(showScript || (!passage.audioUrl && noSpeech)) && (
        <ol className="mt-5 space-y-3">
          {lines.map((l, i) => (
            <li key={i} className={cx("rounded-lg px-3 py-2 text-[15px] leading-relaxed", i === speaking && "bg-skill-l-bg")}>
              {l.speaker && <span className="mr-1.5 font-semibold text-ink">{l.speaker}:</span>}
              <span className="text-ink">{l.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** `skill` is the quiz section's skill: a Listening part may show its question sheet as text. */
export function PassagePane({ passage, revealScript = false, skill }: { passage: Passage; revealScript?: boolean; skill?: SkillCategory }) {
  const [showScript, setShowScript] = useState(revealScript);
  const label = passage.kind === "listening" || skill === "listening" ? "Listening" : "Reading passage";
  // Questions without a passage (grammar, vocabulary...) come with an empty one
  if (passage.kind !== "listening" && passage.paragraphs.length === 0 && !passage.audioScript) {
    return <p className="text-sm text-ink-muted">These questions don&apos;t use a passage. Answer them on the right.</p>;
  }
  return (
    <div>
      <p className="pill bg-brand-tint uppercase text-brand">{label}</p>
      <h2 className="mt-5 text-[24px] leading-tight md:text-[29px]">{passage.title}</h2>
      {passage.kind === "listening" ? (
        <div className="mt-5">
          {passage.paragraphs.map((p, i) => <p key={i} className="mb-4 text-[15px] leading-relaxed text-ink-muted">{p.text}</p>)}
          <ListeningPlayer passage={passage} showScript={showScript} />
          {!revealScript && (
            <button className="mt-4 text-sm font-semibold text-brand hover:underline" onClick={() => setShowScript((s) => !s)} aria-pressed={showScript}>
              {showScript ? "Hide transcript" : "Show transcript (practice mode)"}
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 space-y-5">
          {passage.paragraphs.map((p, i) => (
            p.label ? (
              <p key={i} className="text-[15px] leading-[1.85] text-ink">
                <span className="mr-2 font-extrabold text-brand">{p.label}</span>
                <LinkedText text={p.text} />
              </p>
            ) : (
              <TextWithMedia key={i} text={p.text} tone="brand" className="text-[15px] leading-[1.85] text-ink" />
            )
          ))}
        </div>
      )}
    </div>
  );
}

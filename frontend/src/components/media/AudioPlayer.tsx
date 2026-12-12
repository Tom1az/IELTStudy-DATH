"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Pause, Play, RotateCcw, RotateCw, Volume2 } from "lucide-react";
import { cx } from "@/lib/format";

const SPEEDS = [0.75, 1, 1.25, 1.5];

/** 75 -> "1:15" */
export function formatClock(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/**
 * A recording with a time bar that follows the audio exactly: the bar and the clock are read
 * from the audio element's own currentTime, the bar can be dragged to seek, and pausing then
 * playing carries on from the same moment.
 */
export function AudioPlayer({ src, title, tone = "brand" }: { src: string; title?: string | null; tone?: "brand" | "light" }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [failed, setFailed] = useState(false);

  // While playing, follow the audio every frame so the bar moves smoothly (timeupdate fires only ~4 times a second)
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    const tick = () => {
      if (audio.current) setCurrent(audio.current.currentTime);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  // A new recording (next quiz section) starts from the beginning
  useEffect(() => {
    setPlaying(false);
    setCurrent(0);
    setDuration(0);
    setFailed(false);
  }, [src]);

  const toggle = async () => {
    const el = audio.current;
    if (!el) return;
    if (el.paused) {
      try {
        await el.play();
      } catch {
        setFailed(true);
      }
    } else {
      el.pause();
    }
  };

  const seek = (to: number) => {
    const el = audio.current;
    if (!el) return;
    const max = Number.isFinite(el.duration) ? el.duration : duration;
    el.currentTime = Math.max(0, Math.min(max || 0, to));
    setCurrent(el.currentTime);
  };

  const changeSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (audio.current) audio.current.playbackRate = next;
  };

  const light = tone === "light";
  const pct = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;
  const iconBtn = cx("rounded-full p-2 transition-colors", light ? "text-ink hover:bg-brand-tint" : "text-white hover:bg-white/10");

  return (
    <div className={cx("rounded-2xl p-4", light ? "border border-line bg-ivory" : "bg-brand text-white")}>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setFailed(true)}
      />
      <div className="flex items-center gap-2 sm:gap-3">
        <button type="button" onClick={toggle} disabled={failed}
          className={cx("flex h-11 w-11 shrink-0 items-center justify-center rounded-full disabled:opacity-50", light ? "bg-brand text-white" : "bg-white text-brand")}
          aria-label={playing ? "Pause recording" : "Play recording"}>
          {playing ? <Pause className={cx("h-5 w-5", light ? "fill-white" : "fill-brand")} /> : <Play className={cx("ml-0.5 h-5 w-5", light ? "fill-white" : "fill-brand")} />}
        </button>
        <button type="button" onClick={() => seek(current - 5)} className={cx(iconBtn, "hidden sm:block")} aria-label="Back 5 seconds"><RotateCcw className="h-4 w-4" /></button>
        <div className="min-w-0 flex-1">
          <p className={cx("flex items-center gap-1.5 truncate text-xs", light ? "text-ink-muted" : "text-white/80")}>
            <Volume2 className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{title || "Recording"}</span>
          </p>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(current, duration || 0)}
            onChange={(e) => seek(Number(e.target.value))}
            disabled={failed || !duration}
            aria-label="Position in the recording"
            aria-valuetext={`${formatClock(current)} of ${formatClock(duration)}`}
            className={cx("audio-range mt-2 w-full", light && "audio-range-light")}
            style={{ "--pct": `${pct}%` } as CSSProperties}
          />
        </div>
        <span className={cx("shrink-0 text-xs tabular-nums", light ? "text-ink-muted" : "text-white/90")}>{formatClock(current)} / {formatClock(duration)}</span>
        <button type="button" onClick={() => seek(current + 5)} className={cx(iconBtn, "hidden sm:block")} aria-label="Forward 5 seconds"><RotateCw className="h-4 w-4" /></button>
        <button type="button" onClick={changeSpeed} className={cx("w-11 shrink-0 rounded-md py-1 text-xs font-bold", light ? "hover:bg-brand-tint" : "hover:bg-white/10")} aria-label={`Playback speed ${speed}x, change speed`}>{speed}x</button>
      </div>
      {failed && <p className={cx("mt-2 text-xs", light ? "text-danger" : "text-white")}>The recording couldn&apos;t be loaded. Check your connection and reload the page.</p>}
    </div>
  );
}

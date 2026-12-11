"use client";

import { LinkedText } from "@/components/ui";
import { cx } from "@/lib/format";
import { AudioPlayer } from "./AudioPlayer";

/**
 * Text that can carry media on its own lines, shown in place:
 * - a path such as "/media/seed/mock-tests/listening-part-1.mp3" (files shipped with the site):
 *   audio gets the AudioPlayer, a picture is shown;
 * - a Google Drive file link (instructors' own content): Drive's player. Drive plays it only
 *   when the file is shared as "Anyone with the link".
 * The words before the path on that line ("Recording:", "Map for questions 5–10:") become its label.
 */
export type MediaRef = { key: string; kind: "audio" | "image" | "drive-audio" | "drive-file"; src: string; label: string };

const LOCAL = /(^|\s)(\/media\/[\w./-]+\.(mp3|m4a|wav|ogg|png|jpe?g|webp|gif))(?=\s|$)/i;
const DRIVE = /https:\/\/drive\.google\.com\/file\/d\/([\w-]+)\S*/;

const labelOf = (rest: string) => rest.trim().replace(/[:\s]+$/, "");

/** The media a single line refers to, if any */
export function mediaOnLine(line: string): MediaRef | null {
  const local = LOCAL.exec(line);
  if (local) {
    const src = local[2];
    const audio = /\.(mp3|m4a|wav|ogg)$/i.test(src);
    return { key: src, kind: audio ? "audio" : "image", src, label: labelOf(line.replace(src, "")) };
  }
  const drive = DRIVE.exec(line);
  if (drive) {
    const audio = /audio|recording/i.test(line);
    return { key: drive[1], kind: audio ? "drive-audio" : "drive-file", src: `https://drive.google.com/file/d/${drive[1]}/preview`, label: labelOf(line.replace(drive[0], "")) };
  }
  return null;
}

/** Every media item in a text, once each */
export function mediaIn(text: string): MediaRef[] {
  const found: MediaRef[] = [];
  for (const line of text.split("\n")) {
    const ref = mediaOnLine(line);
    if (ref && !found.some((f) => f.key === ref.key)) found.push(ref);
  }
  return found;
}

function MediaItem({ item, tone }: { item: MediaRef; tone: "brand" | "light" }) {
  switch (item.kind) {
    case "audio":
      return <div><AudioPlayer src={item.src} title={item.label || "Recording"} tone={tone} /></div>;
    case "image":
      return (
        <figure>
          <a href={item.src} target="_blank" rel="noopener noreferrer" title="Open the full-size picture">
            {/* eslint-disable-next-line @next/next/no-img-element -- a static file of any size; next/image would need its dimensions */}
            <img src={item.src} alt={item.label || "Picture for the questions"} className="w-full rounded-xl border border-line bg-white" loading="lazy" />
          </a>
          {item.label && <figcaption className="mt-1.5 text-xs text-ink-muted">{item.label}</figcaption>}
        </figure>
      );
    default:
      return (
        <iframe src={item.src} title={item.label || "Google Drive file"} allow="autoplay" loading="lazy"
          className={cx("block w-full rounded-xl border border-line bg-white", item.kind === "drive-audio" ? "h-[120px]" : "aspect-[4/3]")} />
      );
  }
}

/**
 * Text (kept with its line breaks, links clickable) with each media line shown in place.
 * `skip` lists media already shown elsewhere on the page: those lines are left out.
 */
export function TextWithMedia({ text, className, skip = [], tone = "light" }: { text: string; className?: string; skip?: string[]; tone?: "brand" | "light" }) {
  const blocks: ({ text: string } | { media: MediaRef })[] = [];
  let buffer: string[] = [];
  const flush = () => {
    const joined = buffer.join("\n").replace(/^\n+|\n+$/g, "");
    if (joined.trim() !== "") blocks.push({ text: joined });
    buffer = [];
  };
  const seen = new Set(skip);
  for (const line of text.split("\n")) {
    const ref = mediaOnLine(line);
    if (!ref) {
      buffer.push(line);
      continue;
    }
    flush();
    if (!seen.has(ref.key)) blocks.push({ media: ref });
    seen.add(ref.key);
  }
  flush();
  return (
    <div className="space-y-3">
      {blocks.map((b, i) =>
        "media" in b ? <MediaItem key={i} item={b.media} tone={tone} /> : <p key={i} className={cx("whitespace-pre-line", className)}><LinkedText text={b.text} /></p>,
      )}
    </div>
  );
}

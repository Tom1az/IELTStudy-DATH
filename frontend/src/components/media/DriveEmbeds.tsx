"use client";

import { LinkedText } from "@/components/ui";
import { cx } from "@/lib/format";

/**
 * Google Drive files linked in a text (the mock tests' recordings, maps and charts), shown in
 * Drive's own player on the page so learners don't have to leave the test. The link stays in
 * the text as a fallback. Drive only plays a file shared as "Anyone with the link".
 */
const DRIVE_FILE = /https:\/\/drive\.google\.com\/file\/d\/([\w-]+)/g;

export function driveFiles(text: string) {
  const files: { id: string; audio: boolean }[] = [];
  for (const line of text.split("\n")) {
    for (const match of line.matchAll(DRIVE_FILE)) {
      if (files.some((f) => f.id === match[1])) continue;
      // The mock tests label each link: "Audio (opens in Google Drive): …", "Map for questions …"
      files.push({ id: match[1], audio: /audio|recording/i.test(line) });
    }
  }
  return files;
}

function DriveFrame({ id, audio }: { id: string; audio: boolean }) {
  return (
    <iframe
      src={`https://drive.google.com/file/d/${id}/preview`}
      title={audio ? "Recording (Google Drive)" : "Picture (Google Drive)"}
      allow="autoplay"
      loading="lazy"
      className={audio ? "my-3 block h-[120px] w-full rounded-xl border border-line bg-white" : "my-3 block aspect-[4/3] w-full rounded-xl border border-line bg-white"}
    />
  );
}

/**
 * Text (kept with its line breaks) in which links are clickable and each Drive file plays right
 * under the line that links to it. `skip` lists files already shown elsewhere on the page.
 */
export function TextWithDriveEmbeds({ text, className, skip = [] }: { text: string; className?: string; skip?: string[] }) {
  const chunks: { text: string; file?: { id: string; audio: boolean } }[] = [];
  let buffer: string[] = [];
  const seen = new Set(skip);
  for (const line of text.split("\n")) {
    buffer.push(line);
    const file = driveFiles(line).find((f) => !seen.has(f.id));
    if (file) {
      seen.add(file.id);
      chunks.push({ text: buffer.join("\n"), file });
      buffer = [];
    }
  }
  if (buffer.length) chunks.push({ text: buffer.join("\n") });
  return (
    <>
      {chunks.map((c, i) => (
        <div key={i}>
          {c.text.trim() !== "" && <p className={cx("whitespace-pre-line", className)}><LinkedText text={c.text.replace(/^\n+|\n+$/g, "")} /></p>}
          {c.file && <DriveFrame id={c.file.id} audio={c.file.audio} />}
        </div>
      ))}
    </>
  );
}

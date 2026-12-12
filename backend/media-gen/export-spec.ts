// Prints the media script as JSON for build_media.py: every quiz recording of the seed (its
// transcript split into lines) and every lesson recording or video from seed-media.ts.
// Run from backend/: node media-gen/export-spec.ts
import { courses, diagnostic, type QuestionGroup } from "../src/prisma/seed-data.ts";
import {
  LESSON_MEDIA,
  QUIZ_AUDIO_VOICES,
  type AudioSpec,
  type ScriptLine,
} from "../src/prisma/seed-media.ts";

const toLines = (transcript: string): ScriptLine[] =>
  transcript
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "")
    .map((line) => {
      const match = /^([A-Z][\w .'-]{0,30}):\s+(.*)$/.exec(line);
      return match ? { speaker: match[1], text: match[2]! } : { text: line };
    });

const quizGroups: QuestionGroup[] = [
  ...diagnostic.groups,
  ...courses.flatMap((c) => c.quiz.groups),
];
const quizAudio: AudioSpec[] = [];
for (const group of quizGroups) {
  const passage = group.passage;
  if (passage?.type !== "listening_audio" || !passage.mediaPath) continue;
  const voices = QUIZ_AUDIO_VOICES[passage.mediaPath];
  if (!voices) throw new Error(`No voices for ${passage.mediaPath} in QUIZ_AUDIO_VOICES`);
  quizAudio.push({
    type: "listening_audio",
    title: passage.title,
    mediaPath: passage.mediaPath,
    voices,
    lines: toLines(passage.content),
  });
}

const media = [...quizAudio, ...Object.values(LESSON_MEDIA).flat()];
process.stdout.write(JSON.stringify(media, null, 2));

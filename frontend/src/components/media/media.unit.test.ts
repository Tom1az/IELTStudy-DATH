import { describe, expect, it } from "vitest";
import { formatClock } from "./AudioPlayer";
import { mediaIn } from "./TextWithMedia";

describe("formatClock", () => {
  it("shows minutes and two-digit seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(75.9)).toBe("1:15");
    expect(formatClock(Number.NaN)).toBe("0:00");
  });
});

describe("mediaIn", () => {
  it("finds site files and Drive links once each, with the words before them as the label", () => {
    const text =
      "Recording: /media/seed/mock-tests/listening-part-1.mp3\n" +
      "Map for questions 5–10: /media/seed/mock-tests/map.png\n" +
      "Audio (opens in Google Drive): https://drive.google.com/file/d/abc_1-X/view?usp=sharing\n" +
      "Again: /media/seed/mock-tests/listening-part-1.mp3";
    expect(mediaIn(text)).toEqual([
      { key: "/media/seed/mock-tests/listening-part-1.mp3", kind: "audio", src: "/media/seed/mock-tests/listening-part-1.mp3", label: "Recording" },
      { key: "/media/seed/mock-tests/map.png", kind: "image", src: "/media/seed/mock-tests/map.png", label: "Map for questions 5–10" },
      { key: "abc_1-X", kind: "drive-audio", src: "https://drive.google.com/file/d/abc_1-X/preview", label: "Audio (opens in Google Drive)" },
    ]);
  });

  it("ignores other links and paths inside a sentence's words", () => {
    expect(mediaIn("See https://example.com/file/d/x and /mediafile.mp3")).toEqual([]);
  });
});

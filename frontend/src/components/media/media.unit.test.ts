import { describe, expect, it } from "vitest";
import { formatClock } from "./AudioPlayer";
import { driveFiles } from "./DriveEmbeds";

describe("formatClock", () => {
  it("shows minutes and two-digit seconds", () => {
    expect(formatClock(0)).toBe("0:00");
    expect(formatClock(75.9)).toBe("1:15");
    expect(formatClock(Number.NaN)).toBe("0:00");
  });
});

describe("driveFiles", () => {
  it("finds each Drive file once and tells recordings from pictures by their label", () => {
    const text =
      "Audio (opens in Google Drive): https://drive.google.com/file/d/abc_1-X/view?usp=sharing\n" +
      "Map for questions 5–10: https://drive.google.com/file/d/map22/view\n" +
      "Again: https://drive.google.com/file/d/abc_1-X/view";
    expect(driveFiles(text)).toEqual([
      { id: "abc_1-X", audio: true },
      { id: "map22", audio: false },
    ]);
  });

  it("ignores other links", () => {
    expect(driveFiles("See https://example.com/file/d/x")).toEqual([]);
  });
});

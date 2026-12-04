import { describe, expect, it } from "vitest";
import { splitLinks } from "./format";

describe("splitLinks", () => {
  it("keeps text without links as one part", () => {
    expect(splitLinks("No links here.")).toEqual([{ text: "No links here." }]);
  });

  it("finds links between text, without trailing punctuation", () => {
    expect(splitLinks("Audio: https://drive.google.com/file/d/abc/view?usp=sharing. Then answer.")).toEqual([
      { text: "Audio: " },
      { text: "https://drive.google.com/file/d/abc/view?usp=sharing", href: "https://drive.google.com/file/d/abc/view?usp=sharing" },
      { text: ". Then answer." },
    ]);
  });

  it("ignores other schemes", () => {
    expect(splitLinks("javascript:alert(1) ftp://x")).toEqual([{ text: "javascript:alert(1) ftp://x" }]);
  });
});

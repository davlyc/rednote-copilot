import { describe, expect, it } from "vitest";
import { formatDraftForClipboard } from "./post";

describe("formatDraftForClipboard", () => {
  it("combines title, body, and hashtags with blank lines", () => {
    expect(
      formatDraftForClipboard({
        title: "面试前一周我只做三件事",
        body: "第一件事：把题目写下来。",
        hashtags: ["#牛津面试", "#留学申请"],
      }),
    ).toBe("面试前一周我只做三件事\n\n第一件事：把题目写下来。\n\n#牛津面试 #留学申请");
  });

  it("normalizes missing hashtag prefixes and trims surrounding whitespace", () => {
    expect(
      formatDraftForClipboard({
        title: "  标题  ",
        body: "  正文  ",
        hashtags: [" 学习 ", "#留学"],
      }),
    ).toBe("标题\n\n正文\n\n#学习 #留学");
  });

  it("omits empty sections", () => {
    expect(
      formatDraftForClipboard({
        title: "  ",
        body: "只有正文",
        hashtags: ["", " "],
      }),
    ).toBe("只有正文");
  });
});

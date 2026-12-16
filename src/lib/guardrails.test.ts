import { describe, expect, it } from "vitest";
import { cloneDraft, createPersona, SCENARIOS } from "./demo-data";
import {
  evaluateDraft,
  hasPlaceholder,
  replacePlaceholder,
} from "./guardrails";

function resolvedInterviewDraft() {
  const persona = createPersona();
  const draft = cloneDraft(SCENARIOS["interview-prep"].draft);
  const fact = persona.facts.find((item) =>
    item.tags.includes(draft.factTag),
  );
  if (!fact) throw new Error("Missing interview fact");
  return {
    persona,
    draft: {
      ...draft,
      body: replacePlaceholder(draft.body, fact.text),
    },
  };
}

describe("guardrails", () => {
  it("blocks an unresolved personal placeholder on an otherwise clean draft", () => {
    const persona = createPersona();
    const draft = cloneDraft(SCENARIOS["interview-prep"].draft);
    const report = evaluateDraft(draft, persona);

    expect(report.status).toBe("blocked");
    expect(report.blocks.map((check) => check.id)).toEqual([
      "personal-detail",
    ]);
    expect(report.warnings).toHaveLength(0);
    expect(report.passed).toBe(report.total - 1);
  });

  it("passes every check once the persona fact replaces the placeholder", () => {
    const { persona, draft } = resolvedInterviewDraft();
    const report = evaluateDraft(draft, persona);

    expect(report.status).toBe("clear");
    expect(report.blocks).toHaveLength(0);
    expect(report.warnings).toHaveLength(0);
    expect(report.passed).toBe(report.total);
  });

  it("detects and replaces bracket placeholders", () => {
    const text = "开头【待补充：真实经历】中间 [TODO add detail] 结尾";
    expect(hasPlaceholder(text)).toBe(true);
    expect(hasPlaceholder("没有待补充内容")).toBe(false);
    expect(replacePlaceholder(text, "真实细节")).toBe(
      "开头真实细节中间 真实细节 结尾",
    );
  });

  it("blocks guarantees, off-platform contact, and invented credentials", () => {
    const persona = createPersona();
    const draft = cloneDraft(SCENARIOS["risk-test"].draft);
    const report = evaluateDraft(draft, persona);

    expect(report.status).toBe("blocked");
    expect(report.blocks.map((check) => check.id)).toEqual([
      "outcome-claims",
      "off-platform-contact",
      "credentials",
    ]);
    expect(report.blocks[0].detail).toContain("保过");
    expect(report.blocks[1].detail).toContain("微信");
    expect(report.blocks[2].detail).toContain("我是牛津");
  });

  it("clears the credential block only when the fact sheet allows Oxford affiliation", () => {
    const persona = { ...createPersona(), isOxfordStudent: true };
    const draft = cloneDraft(SCENARIOS["risk-test"].draft);
    const report = evaluateDraft(draft, persona);
    const credentialCheck = report.checks.find(
      (check) => check.id === "credentials",
    );

    expect(credentialCheck?.status).toBe("pass");
    expect(report.blocks.map((check) => check.id)).not.toContain("credentials");
    expect(report.status).toBe("blocked");
  });

  it("blocks long titles while warnings alone do not block", () => {
    const { persona, draft } = resolvedInterviewDraft();
    const longTitle = evaluateDraft(
      { ...draft, title: "这是一个明显超过二十个字符限制的标题用来测试" },
      persona,
    );
    expect(longTitle.blocks.map((check) => check.id)).toContain(
      "title-length",
    );

    const thinBody = evaluateDraft({ ...draft, body: "太短了。" }, persona);
    expect(thinBody.status).toBe("needs-review");
    expect(thinBody.warnings.map((check) => check.id)).toContain(
      "body-length",
    );

    const fewTags = evaluateDraft(
      { ...draft, hashtags: draft.hashtags.slice(0, 4) },
      persona,
    );
    expect(fewTags.status).toBe("needs-review");
    expect(fewTags.warnings.map((check) => check.id)).toContain("hashtags");
  });
});

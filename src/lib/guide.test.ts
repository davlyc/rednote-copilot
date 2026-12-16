import { describe, expect, it } from "vitest";
import { evaluateDraft, replacePlaceholder } from "./guardrails";
import { getDraftNextStep } from "./guide";
import { SCENARIOS, cloneDraft, createPersona } from "./demo-data";

const persona = createPersona();

function draftFrom(scenarioId: keyof typeof SCENARIOS) {
  return cloneDraft(SCENARIOS[scenarioId].draft);
}

describe("getDraftNextStep", () => {
  it("guides the interview draft from placeholder to approval to manual handoff", () => {
    const draft = draftFrom("interview-prep");
    const initial = getDraftNextStep(
      draft,
      evaluateDraft(draft, persona),
      "Mon 20:00",
    );
    expect(initial.id).toBe("insert-persona-fact");

    const filled = {
      ...draft,
      body: replacePlaceholder(draft.body, "面试前一晚"),
    };
    const ready = getDraftNextStep(
      filled,
      evaluateDraft(filled, persona),
      "Mon 20:00",
    );
    expect(ready.id).toBe("approve");
    expect(ready.title).toContain("Mon 20:00");

    const approved = getDraftNextStep(
      { ...filled, status: "approved" },
      evaluateDraft(filled, persona),
      null,
    );
    expect(approved.id).toBe("post-manually");
  });

  it("starts the risky sample with the safe rewrite, then the placeholder", () => {
    const draft = draftFrom("risk-test");
    const initial = getDraftNextStep(
      draft,
      evaluateDraft(draft, persona),
      "Mon 20:00",
    );
    expect(initial.id).toBe("apply-safe-rewrite");

    const rewritten = draftFrom("interview-prep");
    const next = getDraftNextStep(
      rewritten,
      evaluateDraft(rewritten, persona),
      "Mon 20:00",
    );
    expect(next.id).toBe("insert-persona-fact");
  });

  it("reports blocking checks, warnings, and a filled studio slot", () => {
    const draft = draftFrom("interview-prep");
    const filled = {
      ...draft,
      body: replacePlaceholder(draft.body, "面试前一晚"),
    };

    const longTitle = {
      ...filled,
      title: "这是一个远远超过二十个字符限制的标题文字内容",
    };
    const blocked = getDraftNextStep(
      longTitle,
      evaluateDraft(longTitle, persona),
      "Mon 20:00",
    );
    expect(blocked.id).toBe("fix-blocks");
    expect(blocked.title).toContain("1 trust block");

    const fewHashtags = { ...filled, hashtags: filled.hashtags.slice(0, 4) };
    const warned = getDraftNextStep(
      fewHashtags,
      evaluateDraft(fewHashtags, persona),
      "Mon 20:00",
    );
    expect(warned.id).toBe("review-warning");

    const noSlot = getDraftNextStep(
      filled,
      evaluateDraft(filled, persona),
      null,
    );
    expect(noSlot.id).toBe("slot-filled");
  });
});

import { describe, expect, it } from "vitest";
import { createPersona } from "./demo-data";
import {
  buildLiveDraft,
  parseLiveChatApiResponse,
  parseLiveChatRequest,
  parseLiveDraftPayload,
  toLiveDraftContext,
  type LiveDraftPayload,
} from "./live";

const payload: LiveDraftPayload = {
  pillar: "interviews",
  format: "carousel",
  title: "面试前一周，我只做三件事",
  body: "面试前一周，我不再刷新题。\n\n我只做了三件更有用的事，也把真实感受写下来。",
  hashtags: ["#牛津面试", "#英国留学", "#面试准备"],
  cover: {
    kicker: "牛津面试 · 准备笔记",
    headline: "面试前一周\n我只做这 3 件事",
    subline: "把焦虑变成可重复的练习",
  },
  factTag: "interview",
  coverTemplate: "note",
};

function validRequest(overrides: Record<string, unknown> = {}) {
  return {
    message: "Write a post about interview anxiety.",
    history: [],
    persona: createPersona(),
    currentDraft: null,
    currentTab: "draft",
    ...overrides,
  };
}

describe("live contract", () => {
  it("normalizes a valid draft payload and builds a review draft", () => {
    const parsed = parseLiveDraftPayload({
      ...payload,
      title: `  ${payload.title}  `,
      hashtags: [" 牛津面试 ", "", "留学申请"],
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.title).toBe(payload.title);
    expect(parsed?.hashtags).toEqual(["#牛津面试", "#留学申请"]);

    const draft = buildLiveDraft(parsed!, "draft-live-1");
    expect(draft).toMatchObject({
      id: "draft-live-1",
      scenarioId: "custom",
      status: "review",
      pillar: "interviews",
      format: "carousel",
      factTag: "interview",
    });
    expect(draft.hashtags).not.toBe(parsed!.hashtags);
    expect(draft.cover).not.toBe(parsed!.cover);

    const context = toLiveDraftContext(draft, "poster");
    expect(context).toEqual({ ...parsed, coverTemplate: "poster", status: "review" });
    expect(context.hashtags).not.toBe(draft.hashtags);
    expect(context.cover).not.toBe(draft.cover);
  });

  it("rejects structurally invalid draft payloads", () => {
    expect(parseLiveDraftPayload(null)).toBeNull();
    expect(parseLiveDraftPayload({ ...payload, pillar: "unknown" })).toBeNull();
    expect(parseLiveDraftPayload({ ...payload, format: "video" })).toBeNull();
    expect(parseLiveDraftPayload({ ...payload, coverTemplate: "neon" })).toBeNull();
    expect(parseLiveDraftPayload({ ...payload, title: "  " })).toBeNull();
    expect(parseLiveDraftPayload({ ...payload, hashtags: "#one" })).toBeNull();
    expect(parseLiveDraftPayload({ ...payload, hashtags: [1] })).toBeNull();
    expect(parseLiveDraftPayload({ ...payload, cover: { kicker: "k" } })).toBeNull();
    expect(parseLiveDraftPayload({ ...payload, factTag: 3 })).toBeNull();
  });

  it("parses chat requests and sanitizes history", () => {
    const parsed = parseLiveChatRequest(
      validRequest({
        message: "  Make it shorter  ",
        currentTab: "cover",
        currentDraft: { ...payload, status: "review" },
        history: [
          { role: "user", text: "  earlier user  " },
          { role: "assistant", text: "earlier assistant" },
          { role: "system", text: "should be skipped" },
          { role: "user", text: 42 },
          null,
        ],
      }),
    );

    expect(parsed).not.toBeNull();
    expect(parsed?.message).toBe("Make it shorter");
    expect(parsed?.currentTab).toBe("cover");
    expect(parsed?.currentDraft?.status).toBe("review");
    expect(parsed?.history).toEqual([
      { role: "user", text: "earlier user" },
      { role: "assistant", text: "earlier assistant" },
    ]);
  });

  it("rejects invalid chat requests", () => {
    expect(parseLiveChatRequest(null)).toBeNull();
    expect(parseLiveChatRequest(validRequest({ message: "   " }))).toBeNull();
    expect(parseLiveChatRequest(validRequest({ message: "x".repeat(4001) }))).toBeNull();
    expect(parseLiveChatRequest(validRequest({ currentTab: "settings" }))).toBeNull();
    expect(
      parseLiveChatRequest(
        validRequest({
          persona: { ...createPersona(), facts: [{ id: "f", label: "x", text: 2, tags: [] }] },
        }),
      ),
    ).toBeNull();
    expect(
      parseLiveChatRequest(
        validRequest({ currentDraft: { ...payload, status: "draft" } }),
      ),
    ).toBeNull();
  });

  it("parses success and error API responses defensively", () => {
    expect(
      parseLiveChatApiResponse({ ok: true, action: "chat", reply: "  Hi  " }),
    ).toEqual({ ok: true, action: "chat", reply: "Hi" });

    expect(
      parseLiveChatApiResponse({
        ok: true,
        action: "draft",
        reply: "Here is a draft.",
        draft: payload,
      }),
    ).toEqual({
      ok: true,
      action: "draft",
      reply: "Here is a draft.",
      draft: payload,
    });

    expect(
      parseLiveChatApiResponse({
        ok: true,
        action: "draft",
        reply: "Here is a draft.",
        draft: { ...payload, pillar: "unknown" },
      }),
    ).toBeNull();
    expect(parseLiveChatApiResponse({ ok: true, action: "chat", reply: "" })).toBeNull();
    expect(
      parseLiveChatApiResponse({ ok: false, code: "rate_limited", error: " Busy " }),
    ).toEqual({ ok: false, code: "rate_limited", error: "Busy" });
    expect(
      parseLiveChatApiResponse({ ok: false, code: "weird", error: "Retry" }),
    ).toEqual({ ok: false, code: "upstream_error", error: "Retry" });
    expect(parseLiveChatApiResponse({ ok: false, error: "" })).toBeNull();
    expect(parseLiveChatApiResponse("<html>")).toBeNull();
  });
});

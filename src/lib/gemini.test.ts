import { describe, expect, it } from "vitest";
import { createPersona } from "./demo-data";
import {
  DEFAULT_GEMINI_MODEL,
  FALLBACK_GEMINI_MODEL,
  parseLiveChatRequest,
  resolveGeminiFallbackModel,
  resolveGeminiModel,
} from "./live";
import {
  LIVE_RESULT_SCHEMA,
  buildGeminiContents,
  buildGeminiRequest,
  buildGeminiSystemPrompt,
  extractGeminiContent,
  getGeminiErrorInfo,
  isGeminiApiKeyError,
  isGeminiResponseBlocked,
  parseModelJsonObject,
} from "./gemini";

function makeRequest(overrides: Record<string, unknown> = {}) {
  const request = parseLiveChatRequest({
    message: "Make the draft more practical.",
    history: [
      { role: "user", text: "Write about interview prep." },
      { role: "assistant", text: "Tell me what you want to change." },
    ],
    persona: createPersona(),
    currentDraft: {
      pillar: "interviews",
      format: "carousel",
      title: "面试前一周",
      body: "旧的正文内容",
      hashtags: ["#牛津面试"],
      cover: { kicker: "k", headline: "h", subline: "s" },
      factTag: "interview",
      coverTemplate: "note",
      status: "review",
    },
    currentTab: "cover",
    ...overrides,
  });
  if (!request) throw new Error("fixture should parse");
  return request;
}

describe("Gemini request building", () => {
  it("builds a structured request with persona context and history", () => {
    const request = makeRequest();
    const built = buildGeminiRequest(request);

    expect(built.generationConfig).toEqual({
      responseMimeType: "application/json",
      responseJsonSchema: LIVE_RESULT_SCHEMA,
      maxOutputTokens: 4096,
      thinkingConfig: { thinkingLevel: "LOW" },
    });

    const system = built.systemInstruction.parts[0].text;
    expect(system).toContain("小林");
    expect(system).toContain("旧的正文内容");
    expect(system).toContain("Current artifact tab: cover");
    expect(system).toContain('"interview"');
    expect(system).toContain("Never promise admissions");
    expect(system).toContain("Simplified Chinese");

    expect(built.contents).toEqual([
      { role: "user", parts: [{ text: "Write about interview prep." }] },
      { role: "model", parts: [{ text: "Tell me what you want to change." }] },
      { role: "user", parts: [{ text: "Make the draft more practical." }] },
    ]);
    expect(JSON.stringify(built)).not.toContain("gemini-test-secret");
  });

  it("resolves and trims the model overrides", () => {
    expect(resolveGeminiModel(undefined)).toBe(DEFAULT_GEMINI_MODEL);
    expect(resolveGeminiModel("   ")).toBe(DEFAULT_GEMINI_MODEL);
    expect(resolveGeminiModel("  gemini-2.5-flash  ")).toBe(
      "gemini-2.5-flash",
    );
    expect(resolveGeminiFallbackModel(undefined)).toBe(FALLBACK_GEMINI_MODEL);
    expect(resolveGeminiFallbackModel("  ")).toBe(FALLBACK_GEMINI_MODEL);
    expect(resolveGeminiFallbackModel(" gemini-3.5-flash-lite ")).toBe(
      "gemini-3.5-flash-lite",
    );
  });

  it("caps history to ten turns and drops leading model turns", () => {
    const longHistory = Array.from({ length: 14 }, (_, index) => ({
      role: index % 2 === 0 ? "user" : "assistant",
      text: `turn ${index + 1}`,
    }));
    const longRequest = makeRequest({ history: longHistory });
    const contents = buildGeminiContents(longRequest);
    expect(contents).toHaveLength(11);
    expect(contents[0]).toEqual({ role: "user", parts: [{ text: "turn 5" }] });
    expect(contents[9]).toEqual({
      role: "model",
      parts: [{ text: "turn 14" }],
    });
    expect(contents[10]).toEqual({
      role: "user",
      parts: [{ text: "Make the draft more practical." }],
    });

    const leadingModel = makeRequest({
      history: [{ role: "assistant", text: "stale assistant greeting" }],
    });
    expect(buildGeminiContents(leadingModel)).toEqual([
      { role: "user", parts: [{ text: "Make the draft more practical." }] },
    ]);
  });

  it("merges consecutive turns with the same role", () => {
    const request = makeRequest({
      history: [
        { role: "user", text: "first note" },
        { role: "user", text: "second note" },
      ],
    });
    expect(buildGeminiContents(request)).toEqual([
      {
        role: "user",
        parts: [{ text: "first note\n\nsecond note\n\nMake the draft more practical." }],
      },
    ]);
  });

  it("keeps studio context and boundaries in the system prompt", () => {
    const request = makeRequest({ currentDraft: null, currentTab: "draft" });
    const prompt = buildGeminiSystemPrompt(request);

    expect(prompt).toContain("null (no draft yet)");
    expect(prompt).toContain("Never include contact details");
    expect(prompt).toContain("Never invent credentials");
    expect(prompt).toContain("factTag");
  });
});

describe("Gemini response parsing", () => {
  it("extracts non-thought text parts", () => {
    expect(
      extractGeminiContent({
        candidates: [
          {
            content: {
              parts: [
                { text: "hidden reasoning", thought: true },
                { text: '{"action":' },
                { text: '"chat"}' },
              ],
            },
          },
        ],
      }),
    ).toBe('{"action":"chat"}');
    expect(extractGeminiContent({ candidates: [] })).toBeNull();
    expect(
      extractGeminiContent({ candidates: [{ content: {} }] }),
    ).toBeNull();
    expect(
      extractGeminiContent({ candidates: [{ content: { parts: [] } }] }),
    ).toBeNull();
    expect(extractGeminiContent(null)).toBeNull();
    expect(extractGeminiContent({ error: { message: "bad" } })).toBeNull();
  });

  it("detects blocked responses and finish reasons", () => {
    expect(
      isGeminiResponseBlocked({
        promptFeedback: { blockReason: "SAFETY" },
      }),
    ).toBe(true);
    expect(
      isGeminiResponseBlocked({
        candidates: [{ finishReason: "PROHIBITED_CONTENT" }],
      }),
    ).toBe(true);
    expect(
      isGeminiResponseBlocked({
        candidates: [{ finishReason: "MAX_TOKENS" }],
      }),
    ).toBe(false);
    expect(isGeminiResponseBlocked({ candidates: [] })).toBe(false);
    expect(isGeminiResponseBlocked(null)).toBe(false);
  });

  it("extracts Gemini error information and detects invalid keys", () => {
    const invalidKey = {
      error: {
        code: 400,
        message: "API key not valid. Please pass a valid API key.",
        status: "INVALID_ARGUMENT",
        details: [{ reason: "API_KEY_INVALID" }],
      },
    };
    expect(getGeminiErrorInfo(invalidKey)).toEqual({
      status: "INVALID_ARGUMENT",
      message: "API key not valid. Please pass a valid API key.",
      reason: "API_KEY_INVALID",
    });
    expect(isGeminiApiKeyError(invalidKey)).toBe(true);
    expect(
      isGeminiApiKeyError({
        error: { status: "RESOURCE_EXHAUSTED", message: "Quota exceeded" },
      }),
    ).toBe(false);
    expect(getGeminiErrorInfo(null)).toEqual({
      status: null,
      message: null,
      reason: null,
    });
  });

  it("parses plain, fenced, and prose-wrapped JSON objects", () => {
    expect(parseModelJsonObject('{"action":"chat","reply":"hi"}')).toEqual({
      action: "chat",
      reply: "hi",
    });
    expect(
      parseModelJsonObject('```json\n{"action":"chat","reply":"hi"}\n```'),
    ).toEqual({ action: "chat", reply: "hi" });
    expect(
      parseModelJsonObject('Here is the result:\n{"action":"chat","reply":"hi"}\nThanks'),
    ).toEqual({ action: "chat", reply: "hi" });
    expect(parseModelJsonObject("[1,2,3]")).toBeNull();
    expect(parseModelJsonObject("not json")).toBeNull();
    expect(parseModelJsonObject("")).toBeNull();
  });
});

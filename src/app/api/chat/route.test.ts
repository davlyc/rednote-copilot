import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./route";
import { createPersona } from "@/lib/demo-data";
import { DEFAULT_GEMINI_MODEL, geminiGenerateContentUrl } from "@/lib/live";

const draft = {
  pillar: "interviews",
  format: "carousel",
  title: "面试前一周，我只做三件事",
  body: "面试前一周，我不再刷新题。\n\n我只做了三件更有用的事。",
  hashtags: ["#牛津面试", "#英国留学"],
  cover: {
    kicker: "牛津面试 · 准备笔记",
    headline: "面试前一周\n我只做 3 件事",
    subline: "把焦虑变成练习",
  },
  factTag: "interview",
  coverTemplate: "note",
};

function requestBody(overrides: Record<string, unknown> = {}) {
  return {
    message: "Write a post about interview anxiety.",
    history: [],
    persona: createPersona(),
    currentDraft: null,
    currentTab: "draft",
    ...overrides,
  };
}

function postRequest(body: unknown = requestBody()) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function upstreamPayload(content: string) {
  return {
    candidates: [
      {
        content: {
          role: "model",
          parts: [{ text: content }],
        },
      },
    ],
  };
}

function upstreamResult(content: string, status = 200) {
  return new Response(JSON.stringify(upstreamPayload(content)), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function mockGemini(content: string, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(upstreamResult(content, status));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubEnv("GEMINI_API_KEY", "gemini-test-secret");
  vi.stubEnv("GEMINI_MODEL", "");
  vi.stubEnv("GEMINI_FALLBACK_MODEL", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("POST /api/chat", () => {
  it("returns a clear 503 when the API key is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(postRequest());

    expect(response.status).toBe(503);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      ok: false,
      code: "not_configured",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid request before calling Gemini", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      postRequest(requestBody({ currentTab: "unknown" })),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      ok: false,
      code: "invalid_request",
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("calls Gemini generateContent and returns a live draft", async () => {
    const fetchMock = mockGemini(
      JSON.stringify({
        action: "draft",
        reply: "Here is a live draft for your review.",
        draft,
      }),
    );

    const response = await POST(postRequest());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(json).toEqual({
      ok: true,
      action: "draft",
      reply: "Here is a live draft for your review.",
      draft,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(geminiGenerateContentUrl(DEFAULT_GEMINI_MODEL));
    expect(url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
    );
    expect(url).not.toContain("gemini-test-secret");
    expect(init.method).toBe("POST");
    expect(init.cache).toBe("no-store");
    const headers = init.headers as Record<string, string>;
    expect(headers["x-goog-api-key"]).toBe("gemini-test-secret");
    expect(headers["Content-Type"]).toBe("application/json");
    expect(headers.Authorization).toBeUndefined();

    const sentBody = String(init.body);
    expect(sentBody).not.toContain("gemini-test-secret");
    const sent = JSON.parse(sentBody);
    expect(sent).not.toHaveProperty("model");
    expect(sent.systemInstruction.parts[0].text).toContain("小林");
    expect(sent.contents).toEqual([
      { role: "user", parts: [{ text: "Write a post about interview anxiety." }] },
    ]);
    expect(sent.generationConfig.responseMimeType).toBe("application/json");
    expect(sent.generationConfig.responseJsonSchema.type).toBe("object");
    expect(sent.generationConfig.maxOutputTokens).toBe(4096);
    expect(sent.generationConfig.thinkingConfig).toEqual({
      thinkingLevel: "LOW",
    });
  });

  it("falls back to the backup model when the primary returns 503", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              status: "UNAVAILABLE",
              message: "This model is currently experiencing high demand.",
            },
          }),
          {
            status: 503,
            headers: { "Content-Type": "application/json" },
          },
        ),
      )
      .mockResolvedValueOnce(
        upstreamResult(
          JSON.stringify({
            action: "draft",
            reply: "Draft ready.",
            draft,
          }),
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(postRequest());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toMatchObject({ ok: true, action: "draft", reply: "Draft ready." });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const firstUrl = fetchMock.mock.calls[0][0] as string;
    const secondUrl = fetchMock.mock.calls[1][0] as string;
    expect(firstUrl).toBe(geminiGenerateContentUrl(DEFAULT_GEMINI_MODEL));
    expect(secondUrl).toBe(
      geminiGenerateContentUrl("gemini-3.1-flash-lite"),
    );
  });

  it("falls back to the backup model when the primary hits its quota", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              status: "RESOURCE_EXHAUSTED",
              message: "Quota exceeded for the primary model.",
            },
          }),
          {
            status: 429,
            headers: { "Content-Type": "application/json" },
          },
        ),
      )
      .mockResolvedValueOnce(
        upstreamResult(
          JSON.stringify({
            action: "chat",
            reply: "Quota fallback reply.",
            draft: null,
          }),
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(postRequest());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({
      ok: true,
      action: "chat",
      reply: "Quota fallback reply.",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondUrl = fetchMock.mock.calls[1][0] as string;
    expect(secondUrl).toBe(
      geminiGenerateContentUrl("gemini-3.1-flash-lite"),
    );
  });

  it("falls back to the backup model when the primary times out", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(
        new DOMException("The operation was aborted.", "TimeoutError"),
      )
      .mockResolvedValueOnce(
        upstreamResult(
          JSON.stringify({
            action: "chat",
            reply: "Fallback reply.",
            draft: null,
          }),
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(postRequest());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({ ok: true, action: "chat", reply: "Fallback reply." });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondUrl = fetchMock.mock.calls[1][0] as string;
    expect(secondUrl).toBe(
      geminiGenerateContentUrl("gemini-3.1-flash-lite"),
    );
  });

  it("returns a chat reply and respects an explicit model override", async () => {
    vi.stubEnv("GEMINI_MODEL", "  gemini-2.5-flash  ");
    const fetchMock = mockGemini(
      JSON.stringify({
        action: "chat",
        reply: "Make the opening more specific and keep the title under 20 characters.",
        draft: null,
      }),
    );

    const response = await POST(postRequest());
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json).toEqual({
      ok: true,
      action: "chat",
      reply: "Make the opening more specific and keep the title under 20 characters.",
    });
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(geminiGenerateContentUrl("gemini-2.5-flash"));
  });

  it.each([
    [429, 429, "rate_limited"],
    [401, 502, "auth_failed"],
    [403, 502, "auth_failed"],
    [404, 502, "upstream_error"],
    [500, 502, "upstream_error"],
    [503, 429, "rate_limited"],
  ])(
    "maps upstream %s to status %s and code %s",
    async (upstreamStatus, status, code) => {
      const fetchMock = vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ error: { message: "upstream failure" } }),
          {
            status: upstreamStatus,
            headers: { "Content-Type": "application/json" },
          },
        ),
      );
      vi.stubGlobal("fetch", fetchMock);

      const response = await POST(postRequest());
      const json = await response.json();

      expect(response.status).toBe(status);
      expect(json).toMatchObject({ ok: false, code });
      expect(json.error.length).toBeGreaterThan(10);
    },
  );

  it("maps an invalid API key 400 response to auth_failed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: {
              code: 400,
              message: "API key not valid. Please pass a valid API key.",
              status: "INVALID_ARGUMENT",
              details: [{ reason: "API_KEY_INVALID" }],
            },
          }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        ),
      ),
    );

    const response = await POST(postRequest());
    const json = await response.json();

    expect(response.status).toBe(502);
    expect(json).toMatchObject({ ok: false, code: "auth_failed" });
    expect(json.error).toContain("GEMINI_API_KEY");
  });

  it("returns a safe fallback when the network request fails", async () => {
    const fetchMock = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(postRequest());
    const json = await response.json();

    expect(response.status).toBe(502);
    expect(json).toMatchObject({ ok: false, code: "upstream_unreachable" });
    expect(json.error).toContain("try again");
  });

  it("rejects malformed or incomplete model output", async () => {
    mockGemini("not json at all");
    let response = await POST(postRequest());
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({
      ok: false,
      code: "bad_output",
    });

    mockGemini(
      JSON.stringify({ action: "draft", reply: "Done.", draft: null }),
    );
    response = await POST(postRequest());
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({
      ok: false,
      code: "bad_output",
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ candidates: [{ content: { parts: [] } }] }),
          { status: 200 },
        ),
      ),
    );
    response = await POST(postRequest());
    expect(response.status).toBe(502);
    expect(await response.json()).toMatchObject({
      ok: false,
      code: "bad_output",
    });
  });

  it("reports blocked Gemini responses distinctly", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({ promptFeedback: { blockReason: "SAFETY" } }),
          { status: 200 },
        ),
      ),
    );

    const response = await POST(postRequest());
    const json = await response.json();

    expect(response.status).toBe(502);
    expect(json).toMatchObject({ ok: false, code: "blocked" });
    expect(json.error).toContain("blocked");
  });
});

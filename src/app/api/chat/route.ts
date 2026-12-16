import {
  LIVE_AUTH_FAILED_REPLY,
  LIVE_BAD_OUTPUT_REPLY,
  LIVE_BLOCKED_REPLY,
  LIVE_FALLBACK_REPLY,
  LIVE_FALLBACK_TIMEOUT_MS,
  LIVE_MODEL_UNAVAILABLE_REPLY,
  LIVE_NOT_CONFIGURED_REPLY,
  LIVE_RATE_LIMIT_REPLY,
  LIVE_REQUEST_TIMEOUT_MS,
  geminiGenerateContentUrl,
  parseLiveChatRequest,
  parseLiveDraftPayload,
  resolveGeminiFallbackModel,
  resolveGeminiModel,
  type LiveChatApiResponse,
  type LiveErrorCode,
} from "@/lib/live";
import {
  buildGeminiRequest,
  extractGeminiContent,
  getGeminiErrorInfo,
  isGeminiApiKeyError,
  isGeminiResponseBlocked,
  parseModelJsonObject,
} from "@/lib/gemini";

export const maxDuration = 60;

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

function errorResponse(
  status: number,
  code: LiveErrorCode,
  error: string,
): Response {
  const body: LiveChatApiResponse = { ok: false, code, error };
  return Response.json(body, { status, headers: NO_STORE_HEADERS });
}

function successResponse(body: LiveChatApiResponse): Response {
  return Response.json(body, { headers: NO_STORE_HEADERS });
}

export async function POST(request: Request): Promise<Response> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(503, "not_configured", LIVE_NOT_CONFIGURED_REPLY);
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(400, "invalid_request", "Invalid request body.");
  }

  const liveRequest = parseLiveChatRequest(rawBody);
  if (!liveRequest) {
    return errorResponse(
      400,
      "invalid_request",
      "That chat request could not be read. Refresh and try again.",
    );
  }

  const primaryModel = resolveGeminiModel(process.env.GEMINI_MODEL);
  const fallbackModel = resolveGeminiFallbackModel(
    process.env.GEMINI_FALLBACK_MODEL,
  );
  const models =
    fallbackModel === primaryModel
      ? [primaryModel]
      : [primaryModel, fallbackModel];
  const requestBody = JSON.stringify(buildGeminiRequest(liveRequest));

  let upstream: Response | null = null;
  let model = primaryModel;
  for (let index = 0; index < models.length; index += 1) {
    model = models[index];
    const timeoutMs =
      index === models.length - 1
        ? LIVE_FALLBACK_TIMEOUT_MS
        : LIVE_REQUEST_TIMEOUT_MS;
    try {
      upstream = await fetch(geminiGenerateContentUrl(model), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: requestBody,
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      const name = error instanceof Error ? error.name : "unknown";
      if (index < models.length - 1) {
        console.error(
          "[api/chat] Gemini request failed, trying fallback",
          name,
        );
        continue;
      }
      console.error("[api/chat] Gemini request failed", name);
      return errorResponse(502, "upstream_unreachable", LIVE_FALLBACK_REPLY);
    }
    if (
      (upstream.status === 503 || upstream.status === 429) &&
      index < models.length - 1
    ) {
      await upstream.text().catch(() => undefined);
      continue;
    }
    break;
  }
  if (!upstream) {
    return errorResponse(502, "upstream_error", LIVE_FALLBACK_REPLY);
  }

  if (!upstream.ok) {
    let errorPayload: unknown = null;
    try {
      errorPayload = await upstream.json();
    } catch {
      errorPayload = null;
    }
    const info = getGeminiErrorInfo(errorPayload);
    console.error(
      "[api/chat] Gemini returned",
      upstream.status,
      info.status ?? "unknown",
      model,
    );

    if (
      upstream.status === 429 ||
      upstream.status === 503 ||
      info.status === "RESOURCE_EXHAUSTED" ||
      info.status === "UNAVAILABLE"
    ) {
      return errorResponse(429, "rate_limited", LIVE_RATE_LIMIT_REPLY);
    }
    if (
      upstream.status === 401 ||
      upstream.status === 403 ||
      info.status === "UNAUTHENTICATED" ||
      info.status === "PERMISSION_DENIED" ||
      isGeminiApiKeyError(errorPayload)
    ) {
      return errorResponse(502, "auth_failed", LIVE_AUTH_FAILED_REPLY);
    }
    if (upstream.status === 404 || info.status === "NOT_FOUND") {
      return errorResponse(502, "upstream_error", LIVE_MODEL_UNAVAILABLE_REPLY);
    }
    return errorResponse(502, "upstream_error", LIVE_FALLBACK_REPLY);
  }

  let payload: unknown;
  try {
    payload = await upstream.json();
  } catch {
    return errorResponse(502, "bad_output", LIVE_BAD_OUTPUT_REPLY);
  }

  const content = extractGeminiContent(payload);
  if (!content) {
    if (isGeminiResponseBlocked(payload)) {
      return errorResponse(502, "blocked", LIVE_BLOCKED_REPLY);
    }
    return errorResponse(502, "bad_output", LIVE_BAD_OUTPUT_REPLY);
  }

  const result = parseModelJsonObject(content);
  if (
    !result ||
    (result.action !== "chat" && result.action !== "draft") ||
    typeof result.reply !== "string" ||
    !result.reply.trim()
  ) {
    return errorResponse(502, "bad_output", LIVE_BAD_OUTPUT_REPLY);
  }

  const reply = result.reply.trim();
  if (result.action === "chat") {
    return successResponse({ ok: true, action: "chat", reply });
  }

  const draft = parseLiveDraftPayload(result.draft);
  if (!draft) {
    return errorResponse(502, "bad_output", LIVE_BAD_OUTPUT_REPLY);
  }

  return successResponse({
    ok: true,
    action: "draft",
    reply,
    draft,
  });
}

import { COVER_TEMPLATE_ORDER, FORMATS, PILLARS } from "./catalog";
import type {
  ArtifactTab,
  CoverTemplateId,
  Draft,
  DraftStatus,
  FormatId,
  Persona,
  PersonaFact,
  PillarId,
} from "./types";

export const LIVE_FALLBACK_REPLY =
  "I couldn't reach live AI just now. Please wait a moment and try again.";
export const LIVE_NOT_CONFIGURED_REPLY =
  "Live AI isn't configured on this deployment. Add GEMINI_API_KEY and redeploy.";
export const LIVE_RATE_LIMIT_REPLY =
  "Live AI hit its free-tier limit or is busy. Wait a moment, then try again.";
export const LIVE_AUTH_FAILED_REPLY =
  "Live AI rejected the API key. Check GEMINI_API_KEY and redeploy.";
export const LIVE_BAD_OUTPUT_REPLY =
  "Live AI returned an incomplete response. Please try again.";
export const LIVE_BLOCKED_REPLY =
  "Live AI blocked that response. Try rephrasing the request or editing the draft yourself.";
export const LIVE_MODEL_UNAVAILABLE_REPLY =
  "The configured live AI model is unavailable. Check GEMINI_MODEL and redeploy.";

export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_GEMINI_MODEL = "gemini-3.1-flash-lite";
export const GEMINI_API_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta";
export const LIVE_REQUEST_TIMEOUT_MS = 25_000;
export const LIVE_FALLBACK_TIMEOUT_MS = 30_000;

export function resolveGeminiModel(value: string | undefined): string {
  return value?.trim() || DEFAULT_GEMINI_MODEL;
}

export function resolveGeminiFallbackModel(value: string | undefined): string {
  return value?.trim() || FALLBACK_GEMINI_MODEL;
}

export function geminiGenerateContentUrl(model: string): string {
  return `${GEMINI_API_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`;
}

export interface LiveDraftPayload {
  pillar: PillarId;
  format: FormatId;
  title: string;
  body: string;
  hashtags: string[];
  cover: {
    kicker: string;
    headline: string;
    subline: string;
  };
  factTag: string;
  coverTemplate: CoverTemplateId;
}

export interface LiveDraftContext extends LiveDraftPayload {
  status: DraftStatus;
}

export interface LiveChatTurn {
  role: "user" | "assistant";
  text: string;
}

export interface LiveChatRequest {
  message: string;
  history: LiveChatTurn[];
  persona: Persona;
  currentDraft: LiveDraftContext | null;
  currentTab: ArtifactTab;
}

export type LiveErrorCode =
  | "not_configured"
  | "invalid_request"
  | "upstream_unreachable"
  | "rate_limited"
  | "auth_failed"
  | "blocked"
  | "upstream_error"
  | "bad_output";

export type LiveChatApiResponse =
  | { ok: true; action: "chat"; reply: string }
  | { ok: true; action: "draft"; reply: string; draft: LiveDraftPayload }
  | { ok: false; code: LiveErrorCode; error: string };

const PILLAR_IDS = new Set<string>(PILLARS.map((pillar) => pillar.id));
const FORMAT_IDS = new Set<string>(Object.keys(FORMATS));
const TEMPLATE_IDS = new Set<string>(COVER_TEMPLATE_ORDER);
const ARTIFACT_TABS: ArtifactTab[] = [
  "draft",
  "cover",
  "calendar",
  "analytics",
  "persona",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isPillarId(value: unknown): value is PillarId {
  return typeof value === "string" && PILLAR_IDS.has(value);
}

function isFormatId(value: unknown): value is FormatId {
  return typeof value === "string" && FORMAT_IDS.has(value);
}

function isCoverTemplateId(value: unknown): value is CoverTemplateId {
  return typeof value === "string" && TEMPLATE_IDS.has(value);
}

function boundedString(value: unknown, maxLength: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length > maxLength) return null;
  return trimmed;
}

function parseFacts(raw: unknown): PersonaFact[] | null {
  if (!Array.isArray(raw)) return null;
  const facts: PersonaFact[] = [];
  for (const item of raw.slice(0, 50)) {
    if (!isRecord(item)) return null;
    const id = boundedString(item.id, 80);
    const label = boundedString(item.label, 120);
    const text = boundedString(item.text, 1200);
    if (id === null || label === null || text === null) return null;
    if (
      !Array.isArray(item.tags) ||
      !item.tags.every((tag) => typeof tag === "string")
    ) {
      return null;
    }
    const tags = (item.tags as string[])
      .map((tag) => tag.trim())
      .filter(Boolean)
      .slice(0, 20);
    facts.push({ id, label, text, tags });
  }
  return facts;
}

function parsePersona(raw: unknown): Persona | null {
  if (!isRecord(raw)) return null;
  const name = boundedString(raw.name, 100);
  const role = boundedString(raw.role, 120);
  const audience = boundedString(raw.audience, 240);
  const tone = boundedString(raw.tone, 400);
  const boundaries = boundedString(raw.boundaries, 600);
  if (
    name === null ||
    role === null ||
    audience === null ||
    tone === null ||
    boundaries === null ||
    typeof raw.isOxfordStudent !== "boolean"
  ) {
    return null;
  }
  const facts = parseFacts(raw.facts);
  if (!facts) return null;
  return {
    name,
    role,
    audience,
    tone,
    boundaries,
    isOxfordStudent: raw.isOxfordStudent,
    facts,
  };
}

const ERROR_CODES = new Set<string>([
  "not_configured",
  "invalid_request",
  "upstream_unreachable",
  "rate_limited",
  "auth_failed",
  "blocked",
  "upstream_error",
  "bad_output",
]);

export function parseLiveChatApiResponse(
  raw: unknown,
): LiveChatApiResponse | null {
  if (!isRecord(raw)) return null;
  if (raw.ok === false) {
    if (typeof raw.error !== "string" || !raw.error.trim()) return null;
    const code =
      typeof raw.code === "string" && ERROR_CODES.has(raw.code)
        ? (raw.code as LiveErrorCode)
        : "upstream_error";
    return { ok: false, code, error: raw.error.trim() };
  }
  if (raw.ok !== true) return null;
  if (typeof raw.reply !== "string" || !raw.reply.trim()) return null;
  const reply = raw.reply.trim();
  if (raw.action === "chat") {
    return { ok: true, action: "chat", reply };
  }
  if (raw.action === "draft") {
    const draft = parseLiveDraftPayload(raw.draft);
    if (!draft) return null;
    return { ok: true, action: "draft", reply, draft };
  }
  return null;
}

export function parseLiveDraftPayload(raw: unknown): LiveDraftPayload | null {
  if (!isRecord(raw)) return null;
  if (!isPillarId(raw.pillar) || !isFormatId(raw.format)) return null;
  if (!isCoverTemplateId(raw.coverTemplate)) return null;
  if (!isRecord(raw.cover)) return null;

  const title = boundedString(raw.title, 160);
  const body = boundedString(raw.body, 8000);
  if (!title || !body) return null;
  if (
    !Array.isArray(raw.hashtags) ||
    !raw.hashtags.every((tag) => typeof tag === "string")
  ) {
    return null;
  }
  const hashtags = (raw.hashtags as string[])
    .map((tag) => tag.trim())
    .filter(Boolean)
    .slice(0, 20)
    .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`));
  if (!hashtags.every((tag) => tag.length <= 48)) return null;

  const kicker = boundedString(raw.cover.kicker, 160);
  const headline = boundedString(raw.cover.headline, 240);
  const subline = boundedString(raw.cover.subline, 240);
  if (kicker === null || headline === null || subline === null) return null;

  const factTag = boundedString(raw.factTag, 100);
  if (factTag === null) return null;

  return {
    pillar: raw.pillar,
    format: raw.format,
    title,
    body,
    hashtags,
    cover: { kicker, headline, subline },
    factTag,
    coverTemplate: raw.coverTemplate,
  };
}

function parseLiveDraftContext(raw: unknown): LiveDraftContext | null {
  if (!isRecord(raw)) return null;
  const payload = parseLiveDraftPayload(raw);
  if (!payload) return null;
  if (raw.status !== "review" && raw.status !== "approved") return null;
  return { ...payload, status: raw.status };
}

export function parseLiveChatRequest(raw: unknown): LiveChatRequest | null {
  if (!isRecord(raw)) return null;
  const message = boundedString(raw.message, 4000);
  if (!message) return null;

  const persona = parsePersona(raw.persona);
  if (!persona) return null;

  if (!ARTIFACT_TABS.includes(raw.currentTab as ArtifactTab)) return null;
  const currentTab = raw.currentTab as ArtifactTab;

  let currentDraft: LiveDraftContext | null = null;
  if (raw.currentDraft !== null && raw.currentDraft !== undefined) {
    currentDraft = parseLiveDraftContext(raw.currentDraft);
    if (!currentDraft) return null;
  }

  const history: LiveChatTurn[] = [];
  if (Array.isArray(raw.history)) {
    for (const item of raw.history.slice(-12)) {
      if (!isRecord(item)) continue;
      if (item.role !== "user" && item.role !== "assistant") continue;
      if (typeof item.text !== "string") continue;
      const text = item.text.trim().slice(0, 1200);
      if (!text) continue;
      history.push({ role: item.role, text });
    }
  }

  return { message, history, persona, currentDraft, currentTab };
}

export function buildLiveDraft(
  payload: LiveDraftPayload,
  id: string,
): Draft {
  return {
    id,
    scenarioId: "custom",
    pillar: payload.pillar,
    format: payload.format,
    title: payload.title,
    body: payload.body,
    hashtags: [...payload.hashtags],
    cover: { ...payload.cover },
    factTag: payload.factTag,
    status: "review",
  };
}

export function toLiveDraftContext(
  draft: Draft,
  coverTemplate: CoverTemplateId,
): LiveDraftContext {
  return {
    status: draft.status,
    pillar: draft.pillar,
    format: draft.format,
    title: draft.title,
    body: draft.body,
    hashtags: [...draft.hashtags],
    cover: { ...draft.cover },
    factTag: draft.factTag,
    coverTemplate,
  };
}

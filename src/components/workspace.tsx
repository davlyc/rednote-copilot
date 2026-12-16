"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Check, CircleAlert, CircleHelp, RotateCcw } from "lucide-react";
import { ArtifactPanel } from "@/components/artifact-panel";
import { ChatPanel } from "@/components/chat-panel";
import { HowItWorksDialog } from "@/components/how-it-works-dialog";
import {
  CALENDAR_REPLY,
  NO_DRAFT_COVER_REPLY,
  SAME_DRAFT_REPLY,
  UNKNOWN_REPLY,
  analyticsReply,
  classifyPrompt,
  coverReply,
} from "@/lib/chat";
import { COVER_TEMPLATES } from "@/lib/catalog";
import {
  INTRO_MESSAGE,
  LIVE_INTRO_MESSAGE,
  SCENARIOS,
  SEED_POSTS,
} from "@/lib/demo-data";
import {
  LIVE_FALLBACK_REPLY,
  buildLiveDraft,
  parseLiveChatApiResponse,
  toLiveDraftContext,
} from "@/lib/live";
import {
  GUIDE_STORAGE_KEY,
  STORAGE_KEY,
  createInitialState,
  parseWorkspace,
  serializeWorkspace,
  workspaceReducer,
} from "@/lib/workspace";
import type {
  PromptIntent,
  Suggestion,
  WorkspaceMode,
  WorkspaceState,
} from "@/lib/types";

type ToastTone = "default" | "error";

interface ToastState {
  id: number;
  text: string;
  tone: ToastTone;
}

interface WorkspaceProps {
  mode?: WorkspaceMode;
}

export function Workspace({ mode = "demo" }: WorkspaceProps) {
  const [state, dispatch] = useReducer(
    workspaceReducer,
    mode,
    createInitialState,
  );
  const [hydrated, setHydrated] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [chatKey, setChatKey] = useState(0);

  const stateRef = useRef(state);
  const timersRef = useRef<number[]>([]);
  const liveAbortRef = useRef<AbortController | null>(null);
  const idRef = useRef(0);
  const toastCounter = useRef(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let guideTimer: number | undefined;
    const intro = mode === "live" ? LIVE_INTRO_MESSAGE : INTRO_MESSAGE;
    try {
      const stored = parseWorkspace(window.localStorage.getItem(STORAGE_KEY));
      if (stored) {
        const hydratedState: WorkspaceState =
          stored.messages.length === 1 &&
          stored.messages[0].id === "m-intro" &&
          stored.messages[0].text !== intro
            ? {
                ...stored,
                messages: [{ ...stored.messages[0], text: intro }],
              }
            : stored;
        dispatch({ type: "HYDRATE", state: hydratedState });
      }
      if (!window.localStorage.getItem(GUIDE_STORAGE_KEY)) {
        guideTimer = window.setTimeout(() => setGuideOpen(true), 0);
      }
    } catch {
      // Local storage can be unavailable in private modes; keep in-memory state.
    } finally {
      setHydrated(true);
    }
    return () => {
      if (guideTimer !== undefined) window.clearTimeout(guideTimer);
    };
  }, [mode]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, serializeWorkspace(state));
    } catch {
      // Ignore storage quota or permission errors in the local demo.
    }
  }, [state, hydrated]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      liveAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const currentId = toast.id;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === currentId ? null : current));
    }, 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!confirmReset) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConfirmReset(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [confirmReset]);

  const showToast = useCallback(
    (text: string, tone: ToastTone = "default") => {
      toastCounter.current += 1;
      setToast({ id: toastCounter.current, text, tone });
    },
    [],
  );

  const dismissGuide = useCallback(() => {
    setGuideOpen(false);
    try {
      window.localStorage.setItem(GUIDE_STORAGE_KEY, "dismissed");
    } catch {
      // Ignore storage errors; the guide can still be reopened from the header.
    }
  }, []);

  useEffect(() => {
    if (!guideOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismissGuide();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [guideOpen, dismissGuide]);

  const nextLocalId = useCallback((prefix: "u" | "a" | "draft") => {
    idRef.current += 1;
    return `${prefix}-${Date.now()}-${idRef.current}`;
  }, []);

  const nextMessageId = useCallback(
    (prefix: "u" | "a") => nextLocalId(prefix),
    [nextLocalId],
  );

  const runLiveChat = useCallback(
    async (text: string, snapshot: WorkspaceState) => {
      const controller = new AbortController();
      liveAbortRef.current = controller;
      let reply = LIVE_FALLBACK_REPLY;
      let draftReady = false;

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: text,
            history: snapshot.messages.slice(-12).map((message) => ({
              role: message.role,
              text: message.text,
            })),
            persona: snapshot.persona,
            currentDraft: snapshot.draft
              ? toLiveDraftContext(snapshot.draft, snapshot.coverTemplate)
              : null,
            currentTab: snapshot.activeTab,
          }),
          signal: controller.signal,
        });
        let raw: unknown = null;
        try {
          raw = await response.json();
        } catch {
          raw = null;
        }
        const parsed = parseLiveChatApiResponse(raw);
        if (response.ok && parsed?.ok) {
          reply = parsed.reply;
          if (parsed.action === "draft") {
            dispatch({
              type: "OPEN_LIVE_DRAFT",
              draft: buildLiveDraft(parsed.draft, nextLocalId("draft")),
              coverTemplate: parsed.draft.coverTemplate,
            });
            draftReady = true;
          }
        } else if (parsed && !parsed.ok) {
          reply = parsed.error;
        }
      } catch {
        if (controller.signal.aborted) return;
        reply = LIVE_FALLBACK_REPLY;
      } finally {
        if (liveAbortRef.current === controller) liveAbortRef.current = null;
      }

      if (controller.signal.aborted) return;
      dispatch({
        type: "ADD_MESSAGE",
        message: { id: nextMessageId("a"), role: "assistant", text: reply },
      });
      setIsThinking(false);
      if (draftReady) showToast("Live draft ready in the studio.");
    },
    [nextLocalId, nextMessageId, showToast],
  );

  const handleSend = (raw: string, intentOverride?: PromptIntent) => {
    const text = raw.trim();
    if (!text || isThinking) return;

    const snapshot = stateRef.current;
    const intent =
      intentOverride ?? (mode === "demo" ? classifyPrompt(text) : null);
    const localOnly =
      intent?.type === "tab" ||
      (intent?.type === "scenario" && intent.scenarioId === "risk-test");
    const useLive = mode === "live" && !localOnly;

    dispatch({
      type: "ADD_MESSAGE",
      message: { id: nextMessageId("u"), role: "user", text },
    });
    setIsThinking(true);

    if (useLive) {
      void runLiveChat(text, snapshot);
      return;
    }

    const timer = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((id) => id !== timer);
      const current = stateRef.current;
      let reply = UNKNOWN_REPLY;

      if (intent?.type === "scenario") {
        const sameDraft = current.draft?.scenarioId === intent.scenarioId;
        reply = sameDraft
          ? SAME_DRAFT_REPLY
          : SCENARIOS[intent.scenarioId].assistantMessage;
        dispatch({ type: "OPEN_SCENARIO", scenarioId: intent.scenarioId });
      } else if (intent?.type === "tab") {
        if (intent.tab === "analytics") {
          reply = analyticsReply(SEED_POSTS);
          dispatch({ type: "SET_TAB", tab: "analytics" });
        } else if (intent.tab === "calendar") {
          reply = CALENDAR_REPLY;
          dispatch({ type: "SET_TAB", tab: "calendar" });
        } else if (intent.tab === "cover") {
          if (current.draft) {
            reply = coverReply(COVER_TEMPLATES[current.coverTemplate].label);
            dispatch({ type: "SET_TAB", tab: "cover" });
          } else {
            reply = NO_DRAFT_COVER_REPLY;
          }
        }
      }

      dispatch({
        type: "ADD_MESSAGE",
        message: { id: nextMessageId("a"), role: "assistant", text: reply },
      });
      setIsThinking(false);
    }, 720);

    timersRef.current.push(timer);
  };

  const handleSuggestion = (suggestion: Suggestion) => {
    handleSend(suggestion.prompt, suggestion.intent);
  };

  const handleReset = () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
    liveAbortRef.current?.abort();
    liveAbortRef.current = null;
    setIsThinking(false);
    dispatch({ type: "RESET", mode });
    setChatKey((key) => key + 1);
    setConfirmReset(false);
    showToast("Workspace reset to the starting sandbox state.");
  };

  const isLive = mode === "live";
  const modeBadgeClass = isLive
    ? "border-sage/25 bg-sage-soft text-sage hover:border-sage/45"
    : "border-amber/25 bg-amber-soft text-amber hover:border-amber/45";

  return (
    <div className="flex h-dvh min-h-0 flex-col overflow-hidden bg-paper text-ink">
      <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-ink font-display text-lg font-bold text-surface shadow-sm">
            R
            <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-brick ring-2 ring-surface" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-display text-[18px] font-semibold tracking-[-0.015em] text-ink sm:text-[22px]">
                RedNote Co-Pilot
              </h1>
              <span className="hidden rounded-full border border-line bg-paper px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted md:inline-flex">
                Sandbox
              </span>
            </div>
            <p className="hidden text-[11px] text-muted sm:block">
              {isLive
                ? "Live AI drafts · synthetic analytics"
                : "Study-abroad content studio · seeded data only"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label={
              isLive ? "About Live AI mode" : "About Cached Demo mode"
            }
            title={
              isLive
                ? "Live AI drafts via Google Gemini. Analytics remain synthetic. Click to review how it works."
                : "Cached fixtures and prepared prompts, not live AI. Click to review how it works."
            }
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1.5 text-[10.5px] font-semibold transition sm:px-3 sm:text-[11px] ${modeBadgeClass}`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-sage" : "bg-amber"}`}
            />
            <span className="sm:hidden">{isLive ? "Live" : "Demo"}</span>
            <span className="hidden sm:inline">
              {isLive ? "Live AI" : "Cached Demo"}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label="How it works"
            title="How it works"
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-line bg-surface text-ink-soft transition hover:border-line-strong hover:bg-surface-muted hover:text-ink"
          >
            <CircleHelp size={15} />
          </button>
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            aria-label="Reset workspace"
            title="Reset workspace"
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 text-xs font-medium text-ink-soft transition hover:border-line-strong hover:bg-surface-muted hover:text-ink sm:px-3"
          >
            <RotateCcw size={13} />
            <span className="hidden sm:inline">Reset</span>
          </button>
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <ChatPanel
          key={chatKey}
          mode={mode}
          messages={state.messages}
          isThinking={isThinking}
          onSend={handleSend}
          onSuggestion={handleSuggestion}
        />
        <ArtifactPanel
          state={state}
          dispatch={dispatch}
          onToast={showToast}
        />
      </main>

      {guideOpen ? (
        <HowItWorksDialog
          mode={mode}
          disabled={isThinking}
          onClose={dismissGuide}
          onTryExample={() => {
            dismissGuide();
            handleSend(SCENARIOS["interview-prep"].prompt);
          }}
        />
      ) : null}

      {confirmReset ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4 backdrop-blur-[2px]"
          onClick={() => setConfirmReset(false)}
        >
          <div
            className="animate-rise w-full max-w-sm rounded-2xl border border-line bg-surface p-6 shadow-lift"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brick-soft text-brick">
              <RotateCcw size={18} />
            </div>
            <h2
              id="reset-dialog-title"
              className="mt-4 font-display text-xl font-semibold tracking-[-0.01em] text-ink"
            >
              Reset the sandbox?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              This clears your persona edits, draft, chat, calendar
              experiments, and cover template. It returns the workspace to the
              seeded starting point.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmReset(false)}
                className="rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink-soft transition hover:bg-surface-muted"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-xl bg-brick px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brick-dark"
              >
                Reset workspace
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {toast ? (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`animate-rise fixed bottom-5 left-1/2 z-[60] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-full border px-4 py-2.5 text-xs font-medium shadow-lift ${
            toast.tone === "error"
              ? "border-brick/30 bg-brick-soft text-brick-dark"
              : "border-line bg-surface text-ink-soft"
          }`}
        >
          {toast.tone === "error" ? (
            <CircleAlert size={14} className="shrink-0 text-brick-dark" />
          ) : (
            <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-sage text-white">
              <Check size={10} strokeWidth={3} />
            </span>
          )}
          <span>{toast.text}</span>
        </div>
      ) : null}
    </div>
  );
}

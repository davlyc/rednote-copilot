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
import { SCENARIOS, SEED_POSTS } from "@/lib/demo-data";
import {
  GUIDE_STORAGE_KEY,
  STORAGE_KEY,
  createInitialState,
  parseWorkspace,
  serializeWorkspace,
  workspaceReducer,
} from "@/lib/workspace";

type ToastTone = "default" | "error";

interface ToastState {
  id: number;
  text: string;
  tone: ToastTone;
}

export function Workspace() {
  const [state, dispatch] = useReducer(
    workspaceReducer,
    undefined,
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
  const idRef = useRef(0);
  const toastCounter = useRef(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    let guideTimer: number | undefined;
    try {
      const stored = parseWorkspace(window.localStorage.getItem(STORAGE_KEY));
      if (stored) dispatch({ type: "HYDRATE", state: stored });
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
  }, []);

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

  const nextMessageId = useCallback((prefix: "u" | "a") => {
    idRef.current += 1;
    return `${prefix}-${Date.now()}-${idRef.current}`;
  }, []);

  const handleSend = (raw: string) => {
    const text = raw.trim();
    if (!text || isThinking) return;

    const intent = classifyPrompt(text);
    dispatch({
      type: "ADD_MESSAGE",
      message: { id: nextMessageId("u"), role: "user", text },
    });
    setIsThinking(true);

    const timer = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((id) => id !== timer);
      const current = stateRef.current;
      let reply = UNKNOWN_REPLY;

      if (intent.type === "scenario") {
        const sameDraft = current.draft?.scenarioId === intent.scenarioId;
        reply = sameDraft
          ? SAME_DRAFT_REPLY
          : SCENARIOS[intent.scenarioId].assistantMessage;
        dispatch({ type: "OPEN_SCENARIO", scenarioId: intent.scenarioId });
      } else if (intent.type === "tab") {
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

  const handleReset = () => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
    setIsThinking(false);
    dispatch({ type: "RESET" });
    setChatKey((key) => key + 1);
    setConfirmReset(false);
    showToast("Workspace reset to the starting sandbox state.");
  };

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
              Study-abroad content studio · seeded data only
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            aria-label="About Cached Demo mode"
            title="Cached fixtures and prepared prompts, not live AI. Click to review how it works."
            className="inline-flex items-center gap-1.5 rounded-full border border-amber/25 bg-amber-soft px-2 py-1.5 text-[10.5px] font-semibold text-amber transition hover:border-amber/45 sm:px-3 sm:text-[11px]"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber" />
            <span className="sm:hidden">Demo</span>
            <span className="hidden sm:inline">Cached Demo</span>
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
          messages={state.messages}
          isThinking={isThinking}
          onSend={handleSend}
        />
        <ArtifactPanel
          state={state}
          dispatch={dispatch}
          onToast={showToast}
        />
      </main>

      {guideOpen ? (
        <HowItWorksDialog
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

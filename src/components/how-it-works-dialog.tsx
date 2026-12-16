"use client";

import {
  CircleHelp,
  Download,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { WorkspaceMode } from "@/lib/types";

interface HowItWorksDialogProps {
  mode: WorkspaceMode;
  onClose: () => void;
  onTryExample: () => void;
  disabled?: boolean;
}

const GUIDE_STEPS = [
  {
    number: "01",
    title: "Pick a prompt",
    copy: {
      demo: "Choose a prepared scenario in chat. The co-pilot opens a Chinese draft in the Draft tab.",
      live: "Describe what you want to post, or click a sample prompt. Live AI opens a Simplified Chinese draft in the Draft tab.",
    },
    Icon: MessageCircle,
  },
  {
    number: "02",
    title: "Make it true",
    copy: {
      demo: "Replace bracketed placeholders with a persona fact and clear every red trust block. Human approval is required.",
      live: "Replace any bracketed placeholders with your own details, clear every red trust block, and review the live draft. Human approval is required.",
    },
    Icon: ShieldCheck,
  },
  {
    number: "03",
    title: "Approve, cover, and post",
    copy: {
      demo: "Approve the draft to fill Monday's slot, export a 1080×1440 cover, then copy the text and publish on RedNote yourself.",
      live: "Approve the draft to fill Monday's slot, export a 1080×1440 cover, then copy the text and publish on RedNote yourself.",
    },
    Icon: Download,
  },
] as const;

export function HowItWorksDialog({
  mode,
  onClose,
  onTryExample,
  disabled = false,
}: HowItWorksDialogProps) {
  const isLive = mode === "live";
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-it-works-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="animate-rise thin-scrollbar max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-surface p-5 shadow-lift sm:p-6"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brick-soft text-brick">
              <CircleHelp size={18} />
            </span>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brick">
                How it works
              </p>
              <h2
                id="how-it-works-title"
                className="mt-1 font-display text-[24px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[27px]"
              >
                From blank page to a post you publish yourself.
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close how it works"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-muted transition hover:bg-surface-muted hover:text-ink"
          >
            <X size={15} />
          </button>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          {isLive
            ? "This sandbox helps you draft with live AI, check it against your persona, plan, and design a post. It never connects to RedNote or publishes for you. Analytics stay synthetic."
            : "This sandbox helps you draft, check, plan, and design a post. It never connects to RedNote or publishes for you."}
        </p>

        <ol className="mt-5 space-y-2.5">
          {GUIDE_STEPS.map(({ number, title, copy, Icon }) => (
            <li
              key={number}
              className="flex gap-3 rounded-xl border border-line bg-surface-muted/60 p-3.5"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface font-mono text-[11px] font-semibold text-brick shadow-sm">
                {number}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                  <Icon size={14} className="shrink-0 text-brick" />
                  {title}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                  {copy[mode]}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-4 rounded-2xl border border-amber/25 bg-amber-soft/55 p-3.5 text-xs leading-relaxed text-amber">
          <span className="font-semibold">Sandbox boundary: </span>
          {isLive
            ? "Live AI drafts with Google Gemini. Analytics remain synthetic; there is no RedNote connection, auto-posting, or DMs."
            : "Cached Demo mode uses prepared prompts and synthetic analytics. No AI key, live account, auto-posting, or DMs."}
          {isLive ? (
            <p className="mt-2 text-[11px] leading-relaxed text-amber/85">
              Free models can be busy or take a little longer. If a request
              fails, the chat gives you a retry message and your current draft
              stays put.
            </p>
          ) : null}
        </div>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-semibold text-ink-soft transition hover:bg-surface-muted hover:text-ink"
          >
            Explore on my own
          </button>
          <button
            type="button"
            autoFocus
            disabled={disabled}
            onClick={onTryExample}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-brick px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-brick-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Sparkles size={14} />
            {disabled
              ? "Co-pilot is replying..."
              : isLive
                ? "Try a live example"
                : "Try interview example"}
          </button>
        </div>
      </div>
    </div>
  );
}

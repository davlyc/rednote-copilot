"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { LoaderCircle, MessageCircle, Send, Sparkles } from "lucide-react";
import { SUGGESTIONS } from "@/lib/chat";
import type {
  ChatMessage,
  Suggestion,
  WorkspaceMode,
} from "@/lib/types";

interface ChatPanelProps {
  mode: WorkspaceMode;
  messages: ChatMessage[];
  isThinking: boolean;
  onSend: (text: string) => void;
  onSuggestion?: (suggestion: Suggestion) => void;
}

export function ChatPanel({
  mode,
  messages,
  isThinking,
  onSend,
  onSuggestion,
}: ChatPanelProps) {
  const isLive = mode === "live";
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const previousCount = useRef(messages.length);
  const isInitialScroll = useRef(true);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    if (isInitialScroll.current) {
      isInitialScroll.current = false;
      container.scrollTop = container.scrollHeight;
      previousCount.current = messages.length;
      return;
    }

    if (messages.length > previousCount.current || isThinking) {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      container.scrollTo({
        top: container.scrollHeight,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    }
    previousCount.current = messages.length;
  }, [messages.length, isThinking]);

  const submit = () => {
    const text = input.trim();
    if (!text || isThinking) return;
    onSend(text);
    setInput("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  };

  return (
    <section
      aria-label="Co-pilot chat"
      className="flex h-[45dvh] min-h-0 shrink-0 flex-col border-b border-line bg-surface lg:h-full lg:w-[350px] lg:border-b-0 lg:border-r xl:w-[380px]"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line/80 px-4 py-3.5 sm:px-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brick-soft text-brick">
            <MessageCircle size={16} />
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">Co-pilot</p>
            <p className="text-[11px] text-muted">
              {isLive
                ? "Live AI drafts · you stay editor-in-chief"
                : "Prepared scenarios · you stay editor-in-chief"}
            </p>
          </div>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="thin-scrollbar min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:px-5 sm:py-5"
      >
        {messages.map((message) =>
          message.role === "assistant" ? (
            <div
              key={message.id}
              className="animate-rise flex items-start gap-2.5"
            >
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-surface">
                R
              </span>
              <p className="max-w-[87%] rounded-2xl rounded-tl-md border border-line bg-surface-muted px-3.5 py-2.5 text-[13.5px] leading-[1.75] text-ink-soft">
                {message.text}
              </p>
            </div>
          ) : (
            <div key={message.id} className="animate-rise flex justify-end">
              <p className="max-w-[85%] rounded-2xl rounded-tr-md bg-brick px-3.5 py-2.5 text-[13.5px] leading-[1.7] text-white shadow-sm">
                {message.text}
              </p>
            </div>
          ),
        )}

        {isThinking ? (
          <div
            role="status"
            aria-live="polite"
            className="animate-rise flex items-start gap-2.5"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[10px] font-semibold text-surface">
              R
            </span>
            <div className="flex items-center gap-2 rounded-2xl rounded-tl-md border border-line bg-surface-muted px-3.5 py-3">
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="thinking-dot h-1.5 w-1.5 rounded-full bg-muted" />
                <span
                  className="thinking-dot h-1.5 w-1.5 rounded-full bg-muted"
                  style={{ animationDelay: "150ms" }}
                />
                <span
                  className="thinking-dot h-1.5 w-1.5 rounded-full bg-muted"
                  style={{ animationDelay: "300ms" }}
                />
              </span>
              <span className="text-xs text-muted">
                {isLive
                  ? "Drafting with live AI..."
                  : "Planning the next step..."}
              </span>
            </div>
          </div>
        ) : null}

        <div className="pt-1">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            <Sparkles size={12} className="text-brick" />
            {isLive ? "Try a sample prompt" : "Try a prepared prompt"}
          </p>
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((suggestion) => (
              <button
                key={suggestion.id}
                type="button"
                title={suggestion.prompt}
                disabled={isThinking}
                onClick={() =>
                  onSuggestion
                    ? onSuggestion(suggestion)
                    : onSend(suggestion.prompt)
                }
                className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-soft shadow-[0_1px_0_rgba(29,38,43,0.04)] transition hover:border-brick/35 hover:bg-brick-soft/45 hover:text-ink disabled:cursor-not-allowed disabled:opacity-45"
              >
                {suggestion.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="shrink-0 border-t border-line bg-surface px-4 py-3 sm:px-5"
      >
        <div className="rounded-2xl border border-line bg-surface-muted p-2 transition focus-within:border-brick/40 focus-within:bg-surface focus-within:ring-2 focus-within:ring-brick/10">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            maxLength={isLive ? 1000 : 320}
            aria-label="Message your co-pilot"
            placeholder={
              isLive
                ? "What do you want to post about?"
                : "Describe the post you need..."
            }
            className="thin-scrollbar w-full resize-none bg-transparent px-2 py-1.5 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-muted/75"
          />
          <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
            <span className="text-[10.5px] text-muted">
              Enter to send · Shift+Enter for a new line
            </span>
            <button
              type="submit"
              disabled={!input.trim() || isThinking}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3 py-1.5 text-xs font-semibold text-surface transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isThinking ? (
                <LoaderCircle size={13} className="animate-spin" />
              ) : (
                <Send size={13} />
              )}
              Send
            </button>
          </div>
        </div>
        <p className="mt-2 px-1 text-[10.5px] leading-relaxed text-muted">
          {isLive
            ? "Sandbox only: live AI drafts, no RedNote account, publishing, DMs, or lead capture."
            : "Sandbox only: no live account, publishing, DMs, or lead capture."}
        </p>
      </form>
    </section>
  );
}

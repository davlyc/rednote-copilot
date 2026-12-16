"use client";

import { useEffect, useRef, useState, type Dispatch } from "react";
import {
  CalendarDays,
  Check,
  CircleCheck,
  CircleX,
  ClipboardCheck,
  Copy,
  FileText,
  Image as ImageIcon,
  ListChecks,
  Lock,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  WandSparkles,
} from "lucide-react";
import { DAY_SHORT, FORMATS, PILLAR_MAP } from "@/lib/catalog";
import { getOpenStudioSlot } from "@/lib/calendar";
import { evaluateDraft, hasPlaceholder } from "@/lib/guardrails";
import { getDraftNextStep } from "@/lib/guide";
import { formatDraftForClipboard } from "@/lib/post";
import type { GuardrailCheck, WorkspaceState } from "@/lib/types";
import type { WorkspaceAction } from "@/lib/workspace";

interface DraftTabProps {
  state: WorkspaceState;
  dispatch: Dispatch<WorkspaceAction>;
  onToast: (text: string, tone?: "default" | "error") => void;
}

function CheckRow({ check }: { check: GuardrailCheck }) {
  const isPass = check.status === "pass";
  const isWarn = check.status === "warn";

  return (
    <li className="flex gap-2.5">
      <span className="mt-0.5 shrink-0">
        {isPass ? (
          <CircleCheck size={14} className="text-sage" />
        ) : isWarn ? (
          <TriangleAlert size={14} className="text-amber" />
        ) : (
          <CircleX size={14} className="text-brick-dark" />
        )}
      </span>
      <div className="min-w-0">
        <p
          className={`text-xs font-semibold leading-snug ${
            isPass ? "text-ink-soft" : isWarn ? "text-amber" : "text-brick-dark"
          }`}
        >
          {check.label}
        </p>
        <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
          {check.detail}
        </p>
        {check.fix && !isPass ? (
          <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
            {check.fix}
          </p>
        ) : null}
      </div>
    </li>
  );
}

export function DraftTab({ state, dispatch, onToast }: DraftTabProps) {
  const draft = state.draft;
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">(
    "idle",
  );
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!draft) {
    return (
      <div>
        <div className="mb-5 max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brick">
            Content studio
          </p>
          <h2 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            Make the draft true before it goes out.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            You are editor-in-chief. Tighten the post, replace placeholders
            with real persona facts, and clear the trust check before
            scheduling.
          </p>
        </div>

        <div className="grid min-h-[400px] place-items-center rounded-2xl border border-dashed border-line-strong bg-surface/70 p-6 sm:p-10">
          <div className="max-w-xl">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paper text-brick">
              <FileText size={21} />
            </div>
            <h3 className="mt-4 font-display text-2xl font-semibold tracking-[-0.01em] text-ink">
              Your canvas is a clean page.
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">
              Pick a prepared prompt in the chat. I’ll turn it into a Chinese
              draft, choose a cover direction, and run the trust checks. After
              approval, copy the text and cover to publish on RedNote yourself.
            </p>
            <ol className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                {
                  step: "01",
                  title: "Specific angle",
                  copy: "A real student pain point, not a generic tip.",
                },
                {
                  step: "02",
                  title: "Editable draft",
                  copy: "Title, body and hashtags, with real facts inserted.",
                },
                {
                  step: "03",
                  title: "Trust check",
                  copy: "Placeholders, guarantees and contact requests blocked.",
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="rounded-xl border border-line bg-surface p-3.5"
                >
                  <span className="font-mono text-[10px] font-semibold tracking-[0.16em] text-brick">
                    {item.step}
                  </span>
                  <p className="mt-1.5 text-sm font-semibold text-ink">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {item.copy}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    );
  }

  const pillar = PILLAR_MAP[draft.pillar];
  const report = evaluateDraft(draft, state.persona);
  const locked = draft.status === "approved";
  const openStudioSlot = getOpenStudioSlot(state.calendar);
  const openSlotLabel = openStudioSlot
    ? `${DAY_SHORT[openStudioSlot.day]} ${openStudioSlot.time}`
    : null;
  const scheduledStudioSlot = state.calendar.find(
    (slot) => slot.source === "studio" && slot.status === "scheduled",
  );
  const titleLength = Array.from(draft.title).length;
  const bodyLength = Array.from(draft.body).length;
  const placeholderPresent = hasPlaceholder(draft.body);
  const canApprove =
    !locked && report.blocks.length === 0 && Boolean(openStudioSlot);
  const nextStep = getDraftNextStep(draft, report, openSlotLabel);
  const progressSteps = [
    { label: "Draft opened", state: "done" as const },
    {
      label: "Trust check",
      state: report.status === "clear" ? ("done" as const) : ("current" as const),
    },
    {
      label: "Approved & scheduled",
      state: report.status === "clear" ? ("current" as const) : ("upcoming" as const),
    },
    { label: "Copy & post", state: "upcoming" as const },
  ];

  const resetCopyStateLater = () => {
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopyState("idle");
      copyTimerRef.current = null;
    }, 2500);
  };

  const handleCopy = async () => {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard API unavailable");
      }
      await navigator.clipboard.writeText(formatDraftForClipboard(draft));
      setCopyState("copied");
      onToast("Post text copied. Paste it into RedNote yourself.");
      resetCopyStateLater();
    } catch (error) {
      console.error(error);
      setCopyState("error");
      onToast(
        "Couldn't copy automatically. Select the draft text and copy it manually.",
        "error",
      );
      resetCopyStateLater();
    }
  };

  const copyButtonLabel =
    copyState === "copied"
      ? "Copied"
      : copyState === "error"
        ? "Copy failed"
        : "Copy post";

  const statusPill = locked
    ? {
        label: "Approved · scheduled",
        className: "border-sage/25 bg-sage-soft text-sage",
        Icon: CircleCheck,
      }
    : report.status === "blocked"
      ? {
          label: "Blocked by trust check",
          className: "border-brick/25 bg-brick-soft text-brick-dark",
          Icon: ShieldAlert,
        }
      : report.status === "needs-review"
        ? {
            label: "Needs review",
            className: "border-amber/25 bg-amber-soft text-amber",
            Icon: TriangleAlert,
          }
        : {
            label: "Clear for review",
            className: "border-sage/25 bg-sage-soft text-sage",
            Icon: CircleCheck,
          };
  const StatusIcon = statusPill.Icon;

  const handleApprove = () => {
    if (locked) {
      dispatch({ type: "SET_TAB", tab: "calendar" });
      return;
    }
    if (!canApprove || !openStudioSlot) return;
    dispatch({ type: "APPROVE_DRAFT" });
    onToast(
      `Approved and scheduled for ${openStudioSlot.day === "mon" ? "Monday" : DAY_SHORT[openStudioSlot.day]} at ${openStudioSlot.time}.`,
    );
  };

  const approvalLabel = locked
    ? "View on calendar"
    : !openStudioSlot
      ? "Studio slot already filled"
      : report.blocks.length > 0
        ? "Clear blocks to approve"
        : `Approve & schedule ${openStudioSlot ? `${DAY_SHORT[openStudioSlot.day]} ${openStudioSlot.time}` : ""}`;

  const approvalHelper = locked
    ? "Locked for this week's schedule. The Monday slot is filled, so editing is paused to keep the calendar entry stable."
    : !openStudioSlot
      ? "This week's studio slot is already filled. Reset the workspace to run another approval."
      : report.blocks.length > 0
        ? "Clear every red block before scheduling. Human review is always required."
        : "Human approval required. Your draft will be scheduled for Monday at 20:00.";

  return (
    <div>
      <div className="mb-5 max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brick">
          Content studio
        </p>
        <h2 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
          Make the draft true before it goes out.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          You are editor-in-chief. Tighten the post, replace placeholders with
          real persona facts, and clear the trust check before scheduling.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
        <div className="min-w-0 space-y-4">
          {locked ? (
            <section
              aria-label="Manual posting checklist"
              className="rounded-2xl border border-sage/30 bg-sage-soft/65 p-4 sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sage text-white shadow-sm">
                  <CircleCheck size={17} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sage">
                    Manual handoff · approved
                  </p>
                  <h3 className="mt-0.5 font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-ink">
                    Ready for you to post on RedNote
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    Approved and scheduled for{" "}
                    {scheduledStudioSlot
                      ? `${DAY_SHORT[scheduledStudioSlot.day]} ${scheduledStudioSlot.time}`
                      : "the studio slot"}
                    . Editing is paused. This sandbox never publishes for you.
                  </p>
                </div>
              </div>

              <ol className="mt-4 grid gap-2 sm:grid-cols-3">
                {[
                  {
                    number: "1",
                    title: "Copy the caption",
                    copy: "Title, body, and hashtags are combined for you.",
                  },
                  {
                    number: "2",
                    title: "Export your cover",
                    copy: "Open the Cover tab and export a 1080×1440 PNG.",
                  },
                  {
                    number: "3",
                    title: "Post it yourself",
                    copy: "Paste both into RedNote and publish from your account.",
                  },
                ].map((item) => (
                  <li
                    key={item.number}
                    className="rounded-xl border border-sage/20 bg-surface/75 p-3"
                  >
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-sage-soft font-mono text-[10px] font-semibold text-sage">
                      {item.number}
                    </span>
                    <p className="mt-2 text-xs font-semibold text-ink">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-ink-soft">
                      {item.copy}
                    </p>
                  </li>
                ))}
              </ol>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-surface shadow-sm transition hover:bg-ink/90"
                >
                  {copyState === "copied" ? (
                    <ClipboardCheck size={14} />
                  ) : (
                    <Copy size={14} />
                  )}
                  {copyButtonLabel}
                </button>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "SET_TAB", tab: "cover" })}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink-soft transition hover:border-brick/35 hover:bg-brick-soft/40 hover:text-ink"
                >
                  <ImageIcon size={14} />
                  Open cover studio
                </button>
              </div>
            </section>
          ) : (
            <section
              aria-label="Next step"
              className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brick-soft text-brick">
                  <ListChecks size={15} />
                </span>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brick">
                    Next step
                  </p>
                  <p className="mt-0.5 text-sm font-semibold leading-snug text-ink">
                    {nextStep.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    {nextStep.detail}
                  </p>
                </div>
              </div>

              <ol
                aria-label="Workflow progress"
                className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
              >
                {progressSteps.map((step, index) => {
                  const done = step.state === "done";
                  const current = step.state === "current";
                  return (
                    <li
                      key={step.label}
                      aria-current={current ? "step" : undefined}
                      className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-[11px] font-medium ${
                        done
                          ? "border-sage/25 bg-sage-soft/55 text-sage"
                          : current
                            ? "border-brick/30 bg-brick-soft/45 text-brick-dark"
                            : "border-line bg-surface-muted/45 text-muted"
                      }`}
                    >
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full font-mono text-[9px] font-semibold ${
                          done
                            ? "bg-sage text-white"
                            : current
                              ? "bg-brick text-white"
                              : "border border-line-strong bg-surface text-muted"
                        }`}
                      >
                        {done ? <Check size={9} strokeWidth={3} /> : index + 1}
                      </span>
                      {step.label}
                    </li>
                  );
                })}
              </ol>
            </section>
          )}

          {!locked && draft.safeRewrite && report.blocks.length > 0 ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-brick/25 bg-brick-soft/75 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex gap-3">
                <ShieldAlert
                  size={18}
                  className="mt-0.5 shrink-0 text-brick-dark"
                />
                <div>
                  <p className="text-sm font-semibold text-brick-dark">
                    This is the risky test sample.
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    The trust check caught {report.blocks.length} blocking{" "}
                    {report.blocks.length === 1 ? "issue" : "issues"}. The safe
                    rewrite turns it into a calm, practical interview post with
                    one resolvable personal detail.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  dispatch({ type: "APPLY_SAFE_REWRITE" });
                  onToast(
                    "Safe rewrite applied. Insert your persona fact, then approve.",
                  );
                }}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl bg-brick px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-brick-dark sm:self-center"
              >
                <WandSparkles size={14} />
                Apply safe rewrite
              </button>
            </div>
          ) : null}

          <article className="rounded-2xl border border-line bg-surface shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: pillar.softColor,
                    color: pillar.color,
                  }}
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: pillar.color }}
                  />
                  {pillar.name} · {pillar.englishName}
                </span>
                <span className="rounded-full border border-line bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-ink-soft">
                  {FORMATS[draft.format].label}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${statusPill.className}`}
                >
                  <StatusIcon size={12} />
                  {statusPill.label}
                </span>
                {!locked ? (
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-ink-soft transition hover:border-brick/35 hover:bg-brick-soft/40 hover:text-ink"
                  >
                    {copyState === "copied" ? (
                      <ClipboardCheck size={13} />
                    ) : (
                      <Copy size={13} />
                    )}
                    {copyButtonLabel}
                  </button>
                ) : null}
              </div>
            </div>

            <div className="space-y-5 p-5 sm:p-6">
              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <label
                    htmlFor="draft-title"
                    className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                  >
                    Title
                  </label>
                  <span
                    className={`text-[11px] font-medium tabular-nums ${
                      titleLength === 0 || titleLength > 20
                        ? "text-brick-dark"
                        : "text-muted"
                    }`}
                  >
                    {titleLength}/20 characters
                  </span>
                </div>
                <input
                  id="draft-title"
                  value={draft.title}
                  disabled={locked}
                  onChange={(event) =>
                    dispatch({
                      type: "EDIT_DRAFT",
                      field: "title",
                      value: event.target.value,
                    })
                  }
                  maxLength={60}
                  className={`w-full rounded-xl border bg-surface-muted px-4 py-3 font-display text-xl font-semibold leading-snug tracking-[-0.01em] text-ink outline-none transition focus:bg-surface focus:ring-2 disabled:cursor-default disabled:opacity-80 sm:text-2xl ${
                    titleLength === 0 || titleLength > 20
                      ? "border-brick/50 focus:border-brick/60 focus:ring-brick/10"
                      : "border-line focus:border-brick/50 focus:ring-brick/10"
                  }`}
                />
              </div>

              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="draft-body"
                    className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                  >
                    Body
                  </label>
                  <div className="flex items-center gap-2">
                    {placeholderPresent && !locked ? (
                      <button
                        type="button"
                        onClick={() => {
                          dispatch({ type: "USE_PERSONA_FACT" });
                          onToast(
                            "Persona fact inserted from your fact sheet.",
                          );
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-brick/25 bg-brick-soft/60 px-2.5 py-1 text-[11px] font-semibold text-brick-dark transition hover:bg-brick-soft"
                      >
                        <WandSparkles size={12} />
                        Insert persona fact
                      </button>
                    ) : null}
                    <span
                      className={`text-[11px] font-medium tabular-nums ${
                        bodyLength === 0 || bodyLength > 1000
                          ? "text-brick-dark"
                          : bodyLength < 80
                            ? "text-amber"
                            : "text-muted"
                      }`}
                    >
                      {bodyLength}/1000 characters
                    </span>
                  </div>
                </div>
                <textarea
                  id="draft-body"
                  value={draft.body}
                  disabled={locked}
                  onChange={(event) =>
                    dispatch({
                      type: "EDIT_DRAFT",
                      field: "body",
                      value: event.target.value,
                    })
                  }
                  rows={14}
                  className={`min-h-[320px] w-full resize-y rounded-xl border bg-surface-muted px-4 py-3.5 text-[14px] leading-[1.9] text-ink outline-none transition focus:bg-surface focus:ring-2 disabled:cursor-default disabled:opacity-80 ${
                    placeholderPresent || bodyLength > 1000 || bodyLength === 0
                      ? "border-brick/40 focus:border-brick/50 focus:ring-brick/10"
                      : "border-line focus:border-brick/50 focus:ring-brick/10"
                  }`}
                />
                {placeholderPresent && !locked ? (
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    Bracketed placeholders are blocked until you replace them
                    with a real detail from your fact sheet or your own words.
                  </p>
                ) : null}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    Hashtags
                  </span>
                  <span className="text-[11px] text-muted">
                    {draft.hashtags.length} tags · 5–8 recommended
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {draft.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-line bg-surface-muted px-2.5 py-1 text-xs text-ink-soft"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>

        <aside className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
              Trust check
            </p>
            <p className="mt-1 flex items-center gap-2 font-display text-xl font-semibold tracking-[-0.01em] text-ink">
              <ShieldCheck size={18} className="text-sage" />
              {report.passed} of {report.total} passed
            </p>
          </div>

          <div className="mt-4 flex gap-1.5" aria-hidden="true">
            {report.checks.map((check) => (
              <span
                key={check.id}
                className={`h-1.5 flex-1 rounded-full ${
                  check.status === "pass"
                    ? "bg-sage/75"
                    : check.status === "warn"
                      ? "bg-amber"
                      : "bg-brick"
                }`}
              />
            ))}
          </div>

          <ul className="mt-4 space-y-3.5">
            {report.checks.map((check) => (
              <CheckRow key={check.id} check={check} />
            ))}
          </ul>

          <div className="mt-5 border-t border-line pt-4">
            <button
              type="button"
              onClick={handleApprove}
              disabled={!locked && !canApprove}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                locked
                  ? "border border-sage/30 bg-sage-soft text-sage hover:bg-sage/15"
                  : canApprove
                    ? "bg-brick text-white shadow-sm hover:bg-brick-dark"
                    : "cursor-not-allowed border border-line bg-surface-muted text-muted"
              }`}
            >
              {locked ? (
                <CalendarDays size={15} />
              ) : !openStudioSlot ? (
                <Lock size={15} />
              ) : report.blocks.length > 0 ? (
                <ShieldAlert size={15} />
              ) : (
                <Check size={16} />
              )}
              {approvalLabel}
            </button>
            <p className="mt-2 text-[11px] leading-relaxed text-muted">
              {approvalHelper}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

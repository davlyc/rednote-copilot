"use client";

import type { Dispatch } from "react";
import {
  CalendarDays,
  ChevronRight,
  Clock,
  FlaskConical,
} from "lucide-react";
import { sortCalendar } from "@/lib/calendar";
import {
  DAY_SHORT,
  FORMATS,
  PILLAR_MAP,
  TIME_WINDOWS,
} from "@/lib/catalog";
import type { CalendarSlot, DayId, WorkspaceState } from "@/lib/types";
import type { WorkspaceAction } from "@/lib/workspace";

interface CalendarTabProps {
  state: WorkspaceState;
  dispatch: Dispatch<WorkspaceAction>;
}

const ALL_DAYS: DayId[] = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

const STATUS_META: Record<
  CalendarSlot["status"],
  { label: string; className: string }
> = {
  scheduled: {
    label: "Scheduled",
    className: "border-sage/25 bg-sage-soft text-sage",
  },
  planned: {
    label: "Planned test",
    className: "border-amber/25 bg-amber-soft text-amber",
  },
  open: {
    label: "Open",
    className: "border-line-strong bg-paper text-muted",
  },
};

function PillarChip({ slot }: { slot: CalendarSlot }) {
  if (!slot.pillar) return null;
  const pillar = PILLAR_MAP[slot.pillar];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
      style={{ backgroundColor: pillar.softColor, color: pillar.color }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: pillar.color }}
      />
      {pillar.name}
    </span>
  );
}

export function CalendarTab({ state, dispatch }: CalendarTabProps) {
  const sortedSlots = sortCalendar(state.calendar);
  const scheduledCount = sortedSlots.filter(
    (slot) => slot.status === "scheduled",
  ).length;
  const plannedCount = sortedSlots.filter(
    (slot) => slot.status === "planned",
  ).length;
  const openCount = sortedSlots.filter((slot) => slot.status === "open").length;
  const restDays = ALL_DAYS.filter(
    (day) => !sortedSlots.some((slot) => slot.day === day),
  ).length;

  const daySummary = (day: DayId) => {
    const slots = sortedSlots.filter((slot) => slot.day === day);
    if (!slots.length) {
      return {
        text: "Rest",
        className: "border-dashed border-line-strong/80 bg-surface-muted/40",
        dotClass: "border border-line-strong bg-transparent",
        title: "Rest day — no post scheduled",
      };
    }
    const hasScheduled = slots.some((slot) => slot.status === "scheduled");
    const hasPlanned = slots.some((slot) => slot.status === "planned");
    const hasOpen = slots.some((slot) => slot.status === "open");

    if (hasScheduled && !hasPlanned && !hasOpen) {
      return {
        text: slots.length > 1 ? `${slots.length} posts` : "Scheduled",
        className: "border-line bg-surface shadow-[0_1px_0_rgba(29,38,43,0.04)]",
        dotClass: "bg-brick",
        title: slots.map((slot) => `${slot.time} ${slot.title}`).join(" · "),
      };
    }
    if (hasScheduled || hasPlanned) {
      return {
        text: hasScheduled ? "Post + test" : "Test planned",
        className: "border-amber/25 bg-amber-soft/45",
        dotClass: "bg-amber",
        title: slots.map((slot) => `${slot.time} ${slot.title}`).join(" · "),
      };
    }
    return {
      text: "Open",
      className: "border-line-strong bg-surface-muted/55",
      dotClass: "bg-sage/60",
      title: slots.map((slot) => `${slot.time} ${slot.title}`).join(" · "),
    };
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brick">
            Weekly calendar
          </p>
          <h2 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            A pace you can keep.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            Five slots, {restDays} rest{" "}
            {restDays === 1 ? "day" : "days"}. Approve at most one studio draft
            this week; test slots are reserved for analyst experiments.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
          <span className="rounded-full border border-sage/25 bg-sage-soft px-2.5 py-1 text-sage">
            {scheduledCount} scheduled
          </span>
          <span className="rounded-full border border-amber/25 bg-amber-soft px-2.5 py-1 text-amber">
            {plannedCount} tests
          </span>
          <span className="rounded-full border border-line bg-surface px-2.5 py-1 text-muted">
            {openCount} open
          </span>
        </div>
      </div>

      <section
        aria-label="Next week at a glance"
        className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Next week at a glance
          </p>
          <span className="hidden items-center gap-1.5 text-[11px] text-muted sm:inline-flex">
            <Clock size={12} />
            Local sandbox schedule
          </span>
        </div>
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {ALL_DAYS.map((day) => {
            const summary = daySummary(day);
            return (
              <div
                key={day}
                title={summary.title}
                className={`flex min-w-0 flex-col items-center gap-1.5 rounded-xl border px-1 py-2.5 text-center ${
                  summary.className
                }`}
              >
                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-soft sm:text-[11px]">
                  {DAY_SHORT[day]}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${summary.dotClass}`}
                />
                <span className="max-w-full truncate text-[9.5px] leading-none text-muted sm:text-[10.5px]">
                  {summary.text}
                </span>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[10.5px] text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-brick" />
            Scheduled
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-amber" />
            Planned test
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-sage/60" />
            Open slot
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full border border-line-strong" />
            Rest day
          </span>
        </div>
      </section>

      <div className="mt-5 grid gap-3 sm:gap-4 xl:grid-cols-2">
        {sortedSlots.map((slot) => {
          const meta = STATUS_META[slot.status];
          const isOpen = slot.status === "open";
          const isPlanned = slot.status === "planned";
          const formatInfo = slot.format ? FORMATS[slot.format] : null;
          const isStudioSlot =
            slot.source === "studio" || slot.reservation === "studio";

          return (
            <article
              key={slot.id}
              className={`rounded-2xl border p-4 sm:p-5 ${
                isOpen
                  ? "border-dashed border-line-strong bg-surface/55"
                  : isPlanned
                    ? "border-amber/30 bg-surface shadow-card"
                    : "border-line bg-surface shadow-card"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-semibold ${
                      isOpen
                        ? "bg-paper text-ink-soft"
                        : "bg-ink text-surface"
                    }`}
                  >
                    <CalendarDays size={12} />
                    {DAY_SHORT[slot.day]} {slot.time}
                  </span>
                  <span className="text-[11px] text-muted">
                    {TIME_WINDOWS[slot.timeWindow].label}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold ${meta.className}`}
                >
                  {meta.label}
                </span>
              </div>

              <h3
                className={`mt-3 font-display text-[19px] font-semibold leading-snug tracking-[-0.01em] ${
                  isOpen ? "text-ink-soft" : "text-ink"
                }`}
              >
                {slot.title}
              </h3>

              {isOpen ? (
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  {isStudioSlot
                    ? "Reserved for an approved draft from the content studio. Approve one draft to fill this slot."
                    : "Reserved for a test from the analyst brief. Apply an experiment to plan this slot."}
                </p>
              ) : (
                <>
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <PillarChip slot={slot} />
                    {formatInfo ? (
                      <span className="rounded-full border border-line bg-surface-muted px-2.5 py-1 text-[11px] font-medium text-ink-soft">
                        {formatInfo.label}
                      </span>
                    ) : null}
                    {slot.source === "studio" ? (
                      <span className="rounded-full border border-sage/25 bg-sage-soft px-2.5 py-1 text-[11px] font-semibold text-sage">
                        Your draft
                      </span>
                    ) : null}
                    {slot.source === "seed" ? (
                      <span className="rounded-full border border-line bg-paper px-2.5 py-1 text-[11px] font-medium text-muted">
                        Seed post
                      </span>
                    ) : null}
                  </div>
                  {slot.experimentReason ? (
                    <div className="mt-3 flex gap-2 rounded-xl bg-amber-soft/55 p-3 text-[11.5px] leading-relaxed text-ink-soft">
                      <FlaskConical
                        size={14}
                        className="mt-0.5 shrink-0 text-amber"
                      />
                      <p>
                        <span className="font-semibold text-amber">
                          Why this test:{" "}
                        </span>
                        {slot.experimentReason}
                      </p>
                    </div>
                  ) : null}
                </>
              )}
            </article>
          );
        })}
      </div>

      <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line bg-surface/75 p-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-muted">
          The week is intentionally sparse: fewer, better posts beat a daily
          grind. Approvals and experiments stay in this browser’s demo state.
        </p>
        <button
          type="button"
          onClick={() => dispatch({ type: "SET_TAB", tab: "analytics" })}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-semibold text-ink-soft transition hover:border-brick/35 hover:bg-brick-soft/40 hover:text-ink sm:self-center"
        >
          Open analyst brief
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}

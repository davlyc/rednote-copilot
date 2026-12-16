"use client";

import type { Dispatch } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarDays,
  CalendarPlus,
  Check,
  FlaskConical,
  Lightbulb,
  Sparkles,
} from "lucide-react";
import {
  buildAnalystBrief,
  computeByPillar,
  computeOverview,
  computeTopPosts,
  computeWeekly,
  formatCount,
  getSegment,
  pct,
  saveRate,
} from "@/lib/analytics";
import { getAppliedExperimentIds } from "@/lib/calendar";
import {
  DAY_LABELS,
  DAY_SHORT,
  FORMATS,
  PILLAR_MAP,
  PILLARS,
} from "@/lib/catalog";
import { SEED_POSTS } from "@/lib/demo-data";
import type { Experiment, WorkspaceState } from "@/lib/types";
import type { WorkspaceAction } from "@/lib/workspace";

interface AnalyticsTabProps {
  state: WorkspaceState;
  dispatch: Dispatch<WorkspaceAction>;
  onToast: (text: string, tone?: "default" | "error") => void;
}

interface WeeklyTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{
    payload?: {
      label: string;
      views: number;
      saves: number;
      saveRate: number;
    };
  }>;
}

function WeeklyTooltip({ active, payload }: WeeklyTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 shadow-lift">
      <p className="text-[11px] font-semibold text-ink">{row.label}</p>
      <p className="mt-1 text-[11px] text-ink-soft">
        {formatCount(row.views)} views
      </p>
      <p className="text-[11px] text-muted">
        {formatCount(row.saves)} saves · {pct(row.saveRate)} save rate
      </p>
    </div>
  );
}

interface PillarTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{
    payload?: {
      label: string;
      saveRate: number;
      saves: number;
      views: number;
      posts: number;
    };
  }>;
}

function PillarTooltip({ active, payload }: PillarTooltipProps) {
  const row = payload?.[0]?.payload;
  if (!active || !row) return null;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 shadow-lift">
      <p className="text-[11px] font-semibold text-ink">{row.label}</p>
      <p className="mt-1 text-[11px] text-ink-soft">
        {row.saveRate.toFixed(2)}% save rate
      </p>
      <p className="text-[11px] text-muted">
        {formatCount(row.saves)} saves from {formatCount(row.views)} views ·{" "}
        {row.posts} posts
      </p>
    </div>
  );
}

function compactNumber(value: number): string {
  if (value >= 1000) return `${Math.round(value / 1000)}k`;
  return String(value);
}

export function AnalyticsTab({
  state,
  dispatch,
  onToast,
}: AnalyticsTabProps) {
  const overview = computeOverview(SEED_POSTS);
  const pillarSegments = computeByPillar(SEED_POSTS);
  const weekly = computeWeekly(SEED_POSTS);
  const topPosts = computeTopPosts(SEED_POSTS, 3);
  const brief = buildAnalystBrief(SEED_POSTS);
  const appliedExperimentIds = new Set(getAppliedExperimentIds(state.calendar));

  const pillarData = PILLARS.map((pillar) => {
    const segment = getSegment(pillarSegments, pillar.id);
    return {
      label: pillar.englishName,
      saveRate: Number((segment.saveRate * 100).toFixed(2)),
      saves: segment.saves,
      views: segment.views,
      posts: segment.posts,
      color: pillar.color,
    };
  });

  const kpis = [
    {
      label: "Views",
      value: formatCount(overview.views),
      hint: `${overview.postCount} posts · ${formatCount(overview.avgViews)} avg views`,
    },
    {
      label: "Saves",
      value: formatCount(overview.saves),
      hint: `${pct(overview.saveRate)} of views`,
    },
    {
      label: "Follows",
      value: formatCount(overview.follows),
      hint: `${pct(overview.followRate)} of views`,
    },
    {
      label: "Profile visits",
      value: formatCount(overview.profileVisits),
      hint: `${pct(overview.profileVisitRate)} of views`,
    },
  ];

  const handleApplyExperiment = (experiment: Experiment) => {
    dispatch({ type: "APPLY_EXPERIMENT", experiment });
    onToast(
      `Added "${experiment.shortTitle}" to ${DAY_LABELS[experiment.slotPatch.day]} at ${experiment.slotPatch.time}.`,
    );
  };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brick">
            Analytics · 8-week window
          </p>
          <h2 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
            Your analyst brief.
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-soft">
            A plain-language read of what worked, what didn’t, and two tests for
            next week. Treat it as a signal for a live pilot, not proof.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-medium text-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-amber" />
          Synthetic data
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-line bg-surface p-4 shadow-card"
          >
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
              {kpi.label}
            </p>
            <p className="mt-1.5 font-display text-2xl font-semibold tracking-[-0.02em] text-ink sm:text-[28px]">
              {kpi.value}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              {kpi.hint}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-5 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="border-b border-line bg-[linear-gradient(120deg,rgba(247,226,220,0.8),rgba(255,253,248,0.35))] p-5 sm:p-6">
          <div className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brick text-white shadow-sm">
              <Sparkles size={17} />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brick-dark">
                Analyst note
              </p>
              <h3 className="mt-1 font-display text-[21px] font-semibold leading-snug tracking-[-0.01em] text-ink sm:text-[23px]">
                {brief.headline}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {brief.summary}
              </p>
            </div>
          </div>
        </div>
        <div className="p-5 sm:p-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            What the data suggests
          </p>
          <ul className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {brief.worked.map((item) => (
              <li
                key={item}
                className="flex gap-2 text-xs leading-relaxed text-ink-soft"
              >
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-sage-soft text-sage">
                  <Check size={10} strokeWidth={3} />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-4 grid gap-4 xl:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                Weekly rhythm
              </p>
              <h3 className="mt-0.5 font-display text-lg font-semibold tracking-[-0.01em] text-ink">
                Views per week
              </h3>
            </div>
            <span className="rounded-full bg-paper px-2.5 py-1 text-[10.5px] font-medium text-muted">
              {weekly.length} weeks
            </span>
          </div>
          <div className="mt-4 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={weekly}
                margin={{ top: 6, right: 4, left: -14, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E6DED1"
                />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10.5, fill: "#857C6E" }}
                  tickMargin={8}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={42}
                  tick={{ fontSize: 10.5, fill: "#857C6E" }}
                  tickFormatter={(value) => compactNumber(Number(value))}
                />
                <Tooltip
                  cursor={{ fill: "rgba(193,74,57,0.06)" }}
                  content={<WeeklyTooltip />}
                />
                <Bar
                  dataKey="views"
                  fill="#C14A39"
                  radius={[5, 5, 2, 2]}
                  maxBarSize={26}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Weekly views across the last 8 synthetic weeks. Content mix changes
            week to week, so treat swings as directional.
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                Content pillars
              </p>
              <h3 className="mt-0.5 font-display text-lg font-semibold tracking-[-0.01em] text-ink">
                Save rate by pillar
              </h3>
            </div>
            <span className="rounded-full bg-paper px-2.5 py-1 text-[10.5px] font-medium text-muted">
              saves ÷ views
            </span>
          </div>
          <div className="mt-4 h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={pillarData}
                layout="vertical"
                margin={{ top: 4, right: 18, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  horizontal={false}
                  stroke="#E6DED1"
                />
                <XAxis
                  type="number"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10.5, fill: "#857C6E" }}
                  tickFormatter={(value) => `${Number(value).toFixed(1)}%`}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={82}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 10.5, fill: "#505953" }}
                />
                <Tooltip
                  cursor={{ fill: "rgba(193,74,57,0.05)" }}
                  content={<PillarTooltip />}
                />
                <Bar dataKey="saveRate" radius={[0, 6, 6, 0]} barSize={18}>
                  {pillarData.map((entry) => (
                    <Cell key={entry.label} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            Segment sizes are small (4–6 posts per pillar). Use this as a cue
            for the next test, not a verdict.
          </p>
        </div>
      </section>

      <div className="mb-3 mt-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-brick">
            Next week&apos;s tests
          </p>
          <h3 className="mt-0.5 font-display text-xl font-semibold tracking-[-0.01em] text-ink">
            Turn insights into small experiments.
          </h3>
        </div>
        <p className="text-[11px] text-muted">
          One test per open calendar slot.
        </p>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {brief.experiments.map((experiment) => {
          const applied =
            appliedExperimentIds.has(experiment.id) ||
            state.calendar.some(
              (slot) => slot.experimentId === experiment.id,
            );
          const targetSlot = state.calendar.find(
            (slot) => slot.id === experiment.slotId,
          );
          const slotUnavailable =
            !targetSlot ||
            targetSlot.status === "scheduled" ||
            (Boolean(targetSlot.experimentId) &&
              targetSlot.experimentId !== experiment.id);

          return (
            <article
              key={experiment.id}
              className="flex flex-col rounded-2xl border border-line bg-surface p-5 shadow-card"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold ${
                    experiment.confidence === "medium"
                      ? "border-amber/25 bg-amber-soft text-amber"
                      : "border-line bg-paper text-muted"
                  }`}
                >
                  <FlaskConical size={11} />
                  {experiment.confidence === "medium"
                    ? "Medium confidence"
                    : "Low confidence"}
                </span>
                {applied ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sage">
                    <Check size={12} strokeWidth={3} />
                    Applied to calendar
                  </span>
                ) : null}
              </div>

              <h4 className="mt-3 font-display text-lg font-semibold leading-snug tracking-[-0.01em] text-ink">
                {experiment.title}
              </h4>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {experiment.description}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-muted">
                <span className="font-semibold text-ink-soft">Why: </span>
                {experiment.rationale}
              </p>
              {experiment.caveat ? (
                <p className="mt-3 rounded-xl bg-amber-soft/55 px-3 py-2.5 text-[11.5px] leading-relaxed text-amber">
                  <span className="font-semibold">Caveat: </span>
                  {experiment.caveat}
                </p>
              ) : null}

              <div className="mt-4 flex flex-1 flex-col justify-end">
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
                  <span className="text-[11px] text-muted">
                    Target:{" "}
                    <span className="font-medium text-ink-soft">
                      {experiment.targetMetric}
                    </span>
                  </span>
                  {applied ? (
                    <button
                      type="button"
                      onClick={() =>
                        dispatch({ type: "SET_TAB", tab: "calendar" })
                      }
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-sage/30 bg-sage-soft px-3.5 py-2 text-xs font-semibold text-sage transition hover:bg-sage/15"
                    >
                      <CalendarDays size={14} />
                      View on calendar
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={slotUnavailable}
                      onClick={() => handleApplyExperiment(experiment)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                        slotUnavailable
                          ? "cursor-not-allowed border border-line bg-surface-muted text-muted"
                          : "bg-ink text-surface shadow-sm hover:bg-ink/90"
                      }`}
                    >
                      <CalendarPlus size={14} />
                      {slotUnavailable
                        ? "Slot unavailable"
                        : `Apply to ${DAY_SHORT[experiment.slotPatch.day]} ${experiment.slotPatch.time}`}
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            Top posts
          </p>
          <h3 className="mt-0.5 font-display text-lg font-semibold tracking-[-0.01em] text-ink">
            Highest save rates
          </h3>
          <ol className="mt-3 divide-y divide-line">
            {topPosts.map((post, index) => {
              const pillar = PILLAR_MAP[post.pillar];
              return (
                <li
                  key={post.id}
                  className="flex items-start gap-3 py-3 first:pt-2 last:pb-0"
                >
                  <span className="mt-0.5 font-mono text-[11px] font-semibold text-brick">
                    0{index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium leading-snug text-ink">
                      {post.title}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: pillar.color }}
                        />
                        {pillar.englishName}
                      </span>
                      <span>·</span>
                      <span>{FORMATS[post.format].label}</span>
                      <span>·</span>
                      <span>W{post.week}</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-sm font-semibold tabular-nums text-ink">
                      {pct(saveRate(post))}
                    </p>
                    <p className="text-[10.5px] text-muted">save rate</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <aside className="rounded-2xl border border-line bg-paper/65 p-5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface text-amber shadow-sm">
            <Lightbulb size={15} />
          </span>
          <h3 className="mt-3 font-display text-lg font-semibold tracking-[-0.01em] text-ink">
            How to read this
          </h3>
          <p className="mt-2 text-xs leading-relaxed text-ink-soft">
            {brief.caveat}
          </p>
          <ul className="mt-4 space-y-2.5 text-xs leading-relaxed text-ink-soft">
            <li className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brick" />
              No live RedNote account is connected.
            </li>
            <li className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brick" />
              Applying a test moves a demo calendar slot in this browser.
            </li>
            <li className="flex gap-2">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brick" />
              Saves and follows are useful proxies, not guaranteed outcomes.
            </li>
          </ul>
        </aside>
      </div>
    </div>
  );
}

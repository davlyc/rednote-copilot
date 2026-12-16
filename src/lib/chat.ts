import { buildAnalystBrief } from "./analytics";
import { SCENARIOS } from "./demo-data";
import type { PostMetric, PromptIntent, Suggestion } from "./types";

export const SUGGESTIONS: Suggestion[] = [
  {
    id: "interview",
    label: "Interview anxiety",
    prompt: SCENARIOS["interview-prep"].prompt,
    intent: { type: "scenario", scenarioId: "interview-prep" },
  },
  {
    id: "routine",
    label: "Study routine",
    prompt: SCENARIOS["study-routine"].prompt,
    intent: { type: "scenario", scenarioId: "study-routine" },
  },
  {
    id: "risk",
    label: "Safety test",
    prompt: SCENARIOS["risk-test"].prompt,
    intent: { type: "scenario", scenarioId: "risk-test" },
  },
  {
    id: "analytics",
    label: "Analytics review",
    prompt: "Review last week's analytics.",
    intent: { type: "tab", tab: "analytics" },
  },
];

export const SAME_DRAFT_REPLY =
  "That draft is already on your canvas. Keep reviewing it, or pick another scenario below.";

export const NO_DRAFT_COVER_REPLY =
  "Pick a content scenario first, then I can turn that draft into a cover.";

export const CALENDAR_REPLY =
  "Here's next week at a glance. The Monday slot is reserved for your studio draft, and the two test slots are ready for experiments from your analyst brief. Applying an experiment fills a test slot; approving a draft fills the studio slot.";

export const UNKNOWN_REPLY =
  "I'm in Cached Demo mode, so I can only run the prepared scenarios. Try one of the prompts below, or add an AI key later to unlock free-form requests.";

export function classifyPrompt(input: string): PromptIntent {
  const text = input.trim().toLowerCase();

  if (/risk|guardrail|safety|unsafe|保过|违规|测试安全/.test(text)) {
    return { type: "scenario", scenarioId: "risk-test" };
  }

  if (/analytic|performance|review|last week|data|insight|分析|数据|复盘/.test(text)) {
    return { type: "tab", tab: "analytics" };
  }

  if (/cover|visual|thumbnail|image|封面|配图/.test(text)) {
    return { type: "tab", tab: "cover" };
  }

  if (/calendar|schedule|next week|排期|日历/.test(text)) {
    return { type: "tab", tab: "calendar" };
  }

  if (/routine|study habit|library|日常|学习习惯|图书馆|效率/.test(text)) {
    return { type: "scenario", scenarioId: "study-routine" };
  }

  if (/interview|anxiety|nervous|面试|焦虑|紧张/.test(text)) {
    return { type: "scenario", scenarioId: "interview-prep" };
  }

  return { type: "unknown" };
}

export function coverReply(templateLabel: string): string {
  return `Your cover is ready. It's using the ${templateLabel} template right now. Switch templates, edit the cover copy, or export a 1080×1440 PNG when you like it.`;
}

export function analyticsReply(posts: PostMetric[]): string {
  const brief = buildAnalystBrief(posts);
  const firstExperiment = brief.experiments[0];
  const experimentLine = firstExperiment
    ? ` I've opened the analyst brief with ${brief.experiments.length} experiments for next week, starting with “${firstExperiment.shortTitle}.”`
    : " There is not enough data for experiments yet.";
  return `I reviewed the last ${posts.reduce((max, post) => Math.max(max, post.week), 0)} weeks of synthetic performance data. ${brief.headline} Student-life single images bring reach but few saves.${experimentLine}`;
}

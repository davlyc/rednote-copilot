export type PillarId =
  | "applications"
  | "interviews"
  | "student-life"
  | "ai-study";

export type FormatId = "single" | "carousel";

export type TimeWindowId = "evening" | "weekend-morning" | "weekday-lunch";

export type CoverTemplateId = "note" | "night" | "poster";

export type ArtifactTab =
  | "draft"
  | "cover"
  | "calendar"
  | "analytics"
  | "persona";

export type DayId = "mon" | "tue" | "wed" | "thu" | "fri" | "sat" | "sun";

export type ScenarioId = "interview-prep" | "study-routine" | "risk-test";

export type DraftScenarioId = ScenarioId | "custom";

export type WorkspaceMode = "demo" | "live";

export type DraftStatus = "review" | "approved";

export type SlotStatus = "open" | "planned" | "scheduled";

export type SlotReservation = "studio" | "experiment";

export type SlotSource = "seed" | "experiment" | "studio";

export interface Pillar {
  id: PillarId;
  name: string;
  englishName: string;
  shortLabel: string;
  color: string;
  softColor: string;
  description: string;
}

export interface PersonaFact {
  id: string;
  label: string;
  text: string;
  tags: string[];
}

export interface Persona {
  name: string;
  role: string;
  audience: string;
  tone: string;
  boundaries: string;
  isOxfordStudent: boolean;
  facts: PersonaFact[];
}

export interface CoverCopy {
  kicker: string;
  headline: string;
  subline: string;
}

export interface SafeRewrite {
  title: string;
  body: string;
  hashtags: string[];
  cover: CoverCopy;
  factTag: string;
  coverTemplate: CoverTemplateId;
}

export interface Draft {
  id: string;
  scenarioId: DraftScenarioId;
  pillar: PillarId;
  format: FormatId;
  title: string;
  body: string;
  hashtags: string[];
  cover: CoverCopy;
  factTag: string;
  status: DraftStatus;
  safeRewrite?: SafeRewrite;
}

export interface ChatMessage {
  id: string;
  role: "assistant" | "user";
  text: string;
}

export interface CalendarSlot {
  id: string;
  day: DayId;
  time: string;
  timeWindow: TimeWindowId;
  status: SlotStatus;
  title: string;
  pillar?: PillarId;
  format?: FormatId;
  source?: SlotSource;
  experimentId?: string;
  experimentReason?: string;
  reservation?: SlotReservation;
}

export interface PostMetric {
  id: string;
  week: number;
  title: string;
  pillar: PillarId;
  format: FormatId;
  timeWindow: TimeWindowId;
  views: number;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  follows: number;
  profileVisits: number;
}

export interface SlotPatch {
  title: string;
  pillar: PillarId;
  format: FormatId;
  timeWindow: TimeWindowId;
  day: DayId;
  time: string;
}

export interface Experiment {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  targetMetric: string;
  rationale: string;
  confidence: "low" | "medium";
  caveat?: string;
  slotId: string;
  slotPatch: SlotPatch;
  calendarReason: string;
}

export interface AnalystBrief {
  headline: string;
  summary: string;
  worked: string[];
  experiments: Experiment[];
  caveat: string;
}

export interface GuardrailCheck {
  id: string;
  label: string;
  status: "pass" | "warn" | "block";
  detail: string;
  fix?: string;
}

export interface GuardrailReport {
  checks: GuardrailCheck[];
  passed: number;
  total: number;
  blocks: GuardrailCheck[];
  warnings: GuardrailCheck[];
  status: "clear" | "needs-review" | "blocked";
}

export interface WorkspaceState {
  version: number;
  persona: Persona;
  draft: Draft | null;
  coverTemplate: CoverTemplateId;
  messages: ChatMessage[];
  activeTab: ArtifactTab;
  calendar: CalendarSlot[];
}

export type PromptIntent =
  | { type: "scenario"; scenarioId: ScenarioId }
  | { type: "tab"; tab: "cover" | "calendar" | "analytics" }
  | { type: "unknown" };

export interface Suggestion {
  id: string;
  label: string;
  prompt: string;
  intent: PromptIntent;
}

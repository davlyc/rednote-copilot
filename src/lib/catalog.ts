import type {
  CoverTemplateId,
  DayId,
  FormatId,
  Pillar,
  PillarId,
  TimeWindowId,
} from "./types";

export const PILLARS: Pillar[] = [
  {
    id: "applications",
    name: "申请攻略",
    englishName: "Applications",
    shortLabel: "Application",
    color: "#9A6518",
    softColor: "#F8EEDB",
    description: "Timelines, school lists, essays and reference letters.",
  },
  {
    id: "interviews",
    name: "面试准备",
    englishName: "Interviews",
    shortLabel: "Interview",
    color: "#BE3B2C",
    softColor: "#F9E3DE",
    description: "Practice routines, question breakdowns and recovery moves.",
  },
  {
    id: "student-life",
    name: "留学日常",
    englishName: "Student life",
    shortLabel: "Student-life",
    color: "#3F6B56",
    softColor: "#E4EFE7",
    description: "Library rhythms, transitions and everyday campus life.",
  },
  {
    id: "ai-study",
    name: "AI 学习法",
    englishName: "AI study",
    shortLabel: "AI-study",
    color: "#3D5F8F",
    softColor: "#E5ECF7",
    description: "Practical AI workflows for study and application prep.",
  },
];

export const PILLAR_MAP = Object.fromEntries(
  PILLARS.map((pillar) => [pillar.id, pillar]),
) as Record<PillarId, Pillar>;

export const FORMATS: Record<
  FormatId,
  { label: string; chineseLabel: string; detail: string }
> = {
  single: {
    label: "Single image",
    chineseLabel: "单图",
    detail: "One cover, one clear idea.",
  },
  carousel: {
    label: "Carousel",
    chineseLabel: "多图",
    detail: "A swipeable guide built for saves.",
  },
};

export const TIME_WINDOWS: Record<TimeWindowId, { label: string }> = {
  evening: { label: "Evening" },
  "weekend-morning": { label: "Weekend morning" },
  "weekday-lunch": { label: "Weekday lunch" },
};

export const COVER_TEMPLATES: Record<
  CoverTemplateId,
  { label: string; description: string }
> = {
  note: {
    label: "Study note",
    description: "Warm paper, editorial type, highlighter accents.",
  },
  night: {
    label: "Night library",
    description: "Deep ink, warm serif, quiet desk-lamp glow.",
  },
  poster: {
    label: "Bold poster",
    description: "Persimmon field, oversized type, gallery energy.",
  },
};

export const COVER_TEMPLATE_ORDER: CoverTemplateId[] = [
  "note",
  "night",
  "poster",
];

export const DAY_ORDER: Record<DayId, number> = {
  mon: 0,
  tue: 1,
  wed: 2,
  thu: 3,
  fri: 4,
  sat: 5,
  sun: 6,
};

export const DAY_LABELS: Record<DayId, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export const DAY_SHORT: Record<DayId, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

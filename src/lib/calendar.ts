import { DAY_ORDER } from "./catalog";
import type { CalendarSlot, Draft, Experiment } from "./types";

export function sortCalendar(slots: CalendarSlot[]): CalendarSlot[] {
  return [...slots].sort((a, b) => {
    const dayDiff = DAY_ORDER[a.day] - DAY_ORDER[b.day];
    if (dayDiff !== 0) return dayDiff;
    return a.time.localeCompare(b.time);
  });
}

export function getOpenStudioSlot(
  slots: CalendarSlot[],
): CalendarSlot | undefined {
  return slots.find(
    (slot) => slot.reservation === "studio" && slot.status === "open",
  );
}

export function getAppliedExperimentIds(slots: CalendarSlot[]): string[] {
  return slots
    .map((slot) => slot.experimentId)
    .filter((id): id is string => Boolean(id));
}

export function approveDraftInCalendar(
  slots: CalendarSlot[],
  draft: Draft,
): { calendar: CalendarSlot[]; slotId: string } | null {
  const open = getOpenStudioSlot(slots);
  if (!open) return null;

  const calendar = slots.map((slot) =>
    slot.id === open.id
      ? {
          ...slot,
          status: "scheduled" as const,
          title: draft.title,
          pillar: draft.pillar,
          format: draft.format,
          source: "studio" as const,
          experimentId: undefined,
          experimentReason: undefined,
        }
      : slot,
  );

  return { calendar, slotId: open.id };
}

export function applyExperiment(
  slots: CalendarSlot[],
  experiment: Experiment,
): CalendarSlot[] {
  if (slots.some((slot) => slot.experimentId === experiment.id)) return slots;

  const target = slots.find((slot) => slot.id === experiment.slotId);
  if (
    !target ||
    target.reservation !== "experiment" ||
    target.status === "scheduled" ||
    (target.status === "planned" && target.source === "experiment")
  ) {
    return slots;
  }

  return slots.map((slot) =>
    slot.id === experiment.slotId
      ? {
          ...slot,
          ...experiment.slotPatch,
          status: "planned" as const,
          source: "experiment" as const,
          experimentId: experiment.id,
          experimentReason: experiment.calendarReason,
        }
      : slot,
  );
}

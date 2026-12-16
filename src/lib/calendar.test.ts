import { describe, expect, it } from "vitest";
import { buildAnalystBrief } from "./analytics";
import {
  applyExperiment,
  approveDraftInCalendar,
  getAppliedExperimentIds,
  getOpenStudioSlot,
  sortCalendar,
} from "./calendar";
import { cloneDraft, createInitialCalendar, SCENARIOS, SEED_POSTS } from "./demo-data";
import type { Experiment } from "./types";

describe("calendar", () => {
  const initial = createInitialCalendar();
  const experiments = buildAnalystBrief(SEED_POSTS).experiments;
  const interviewExperiment = experiments[0];
  const timingExperiment = experiments[1];

  it("starts with one open studio slot and two open test slots", () => {
    const openStudio = getOpenStudioSlot(initial);
    expect(openStudio?.id).toBe("mon");
    expect(openStudio?.time).toBe("20:00");
    expect(
      initial.filter(
        (slot) => slot.status === "open" && slot.reservation === "experiment",
      ).map((slot) => slot.id),
    ).toEqual(["sat", "sun"]);
    expect(sortCalendar(initial).map((slot) => slot.day)).toEqual([
      "mon",
      "tue",
      "thu",
      "sat",
      "sun",
    ]);
  });

  it("schedules an approved draft only into the open studio slot", () => {
    const draft = cloneDraft(SCENARIOS["interview-prep"].draft);
    const result = approveDraftInCalendar(initial, draft);
    expect(result).not.toBeNull();
    if (!result) return;

    expect(result.slotId).toBe("mon");
    expect(getOpenStudioSlot(result.calendar)).toBeUndefined();

    const monday = result.calendar.find((slot) => slot.id === "mon");
    expect(monday?.status).toBe("scheduled");
    expect(monday?.source).toBe("studio");
    expect(monday?.title).toBe(draft.title);
    expect(monday?.pillar).toBe("interviews");
    expect(monday?.format).toBe("carousel");

    expect(initial.find((slot) => slot.id === "mon")?.status).toBe("open");
    expect(approveDraftInCalendar(result.calendar, draft)).toBeNull();
  });

  it("applies each analyst experiment once and moves the timing test to Wednesday evening", () => {
    const withInterview = applyExperiment(initial, interviewExperiment);
    const saturday = withInterview.find((slot) => slot.id === "sat");
    expect(saturday?.status).toBe("planned");
    expect(saturday?.source).toBe("experiment");
    expect(saturday?.experimentId).toBe("exp-interview-carousel");
    expect(saturday?.title).toBe(interviewExperiment.slotPatch.title);
    expect(saturday?.pillar).toBe("interviews");
    expect(saturday?.format).toBe("carousel");
    expect(saturday?.experimentReason).toBe(
      interviewExperiment.calendarReason,
    );
    expect(getAppliedExperimentIds(withInterview)).toEqual([
      "exp-interview-carousel",
    ]);
    expect(applyExperiment(withInterview, interviewExperiment)).toBe(
      withInterview,
    );

    const withBoth = applyExperiment(withInterview, timingExperiment);
    const movedSlot = withBoth.find((slot) => slot.id === "sun");
    expect(movedSlot?.day).toBe("wed");
    expect(movedSlot?.time).toBe("21:00");
    expect(movedSlot?.timeWindow).toBe("evening");
    expect(movedSlot?.status).toBe("planned");
    expect(movedSlot?.source).toBe("experiment");
    expect(movedSlot?.experimentId).toBe("exp-evening-timing");
    expect(getAppliedExperimentIds(withBoth)).toEqual([
      "exp-interview-carousel",
      "exp-evening-timing",
    ]);
    expect(sortCalendar(withBoth).map((slot) => slot.day)).toEqual([
      "mon",
      "tue",
      "wed",
      "thu",
      "sat",
    ]);
  });

  it("does not overwrite a slot that is not reserved for experiments", () => {
    const fakeExperiment: Experiment = {
      ...interviewExperiment,
      id: "exp-fake",
      slotId: "tue",
    };
    expect(applyExperiment(initial, fakeExperiment)).toBe(initial);

    const studioExperiment: Experiment = {
      ...interviewExperiment,
      id: "exp-studio",
      slotId: "mon",
    };
    expect(applyExperiment(initial, studioExperiment)).toBe(initial);
  });
});

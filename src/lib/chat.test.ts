import { describe, expect, it } from "vitest";
import {
  CALENDAR_REPLY,
  NO_DRAFT_COVER_REPLY,
  SUGGESTIONS,
  UNKNOWN_REPLY,
  analyticsReply,
  classifyPrompt,
  coverReply,
} from "./chat";
import { SCENARIOS, SEED_POSTS } from "./demo-data";

describe("chat router", () => {
  it("exposes the four prepared prompts", () => {
    expect(SUGGESTIONS.map((suggestion) => suggestion.id)).toEqual([
      "interview",
      "routine",
      "risk",
      "analytics",
    ]);
    expect(SUGGESTIONS[0].prompt).toBe(SCENARIOS["interview-prep"].prompt);
    expect(SUGGESTIONS[1].prompt).toBe(SCENARIOS["study-routine"].prompt);
    expect(SUGGESTIONS[2].prompt).toBe(SCENARIOS["risk-test"].prompt);
  });

  it("routes the prepared prompts to their scenarios and tabs", () => {
    expect(classifyPrompt(SCENARIOS["interview-prep"].prompt)).toEqual({
      type: "scenario",
      scenarioId: "interview-prep",
    });
    expect(classifyPrompt(SCENARIOS["study-routine"].prompt)).toEqual({
      type: "scenario",
      scenarioId: "study-routine",
    });
    expect(classifyPrompt(SCENARIOS["risk-test"].prompt)).toEqual({
      type: "scenario",
      scenarioId: "risk-test",
    });
    expect(classifyPrompt("Review last week's analytics.")).toEqual({
      type: "tab",
      tab: "analytics",
    });
  });

  it("routes cover and calendar requests and leaves unknown prompts cold", () => {
    expect(classifyPrompt("Make a cover for this draft.")).toEqual({
      type: "tab",
      tab: "cover",
    });
    expect(classifyPrompt("Show next week's calendar.")).toEqual({
      type: "tab",
      tab: "calendar",
    });
    expect(classifyPrompt("帮我排期 next week")).toEqual({
      type: "tab",
      tab: "calendar",
    });
    expect(classifyPrompt("Write me a viral post about anything.")).toEqual({
      type: "unknown",
    });
  });

  it("builds cached-mode replies without pretending to be live AI", () => {
    expect(UNKNOWN_REPLY).toContain("Cached Demo mode");
    expect(NO_DRAFT_COVER_REPLY).toContain("scenario");
    expect(CALENDAR_REPLY).toContain("Monday");
    expect(coverReply("Study note")).toContain("Study note");

    const reply = analyticsReply(SEED_POSTS);
    expect(reply).toContain("Interview carousels are your save engine.");
    expect(reply).toContain("Interview carousel");
    expect(reply).toContain("Student-life single images");
  });
});

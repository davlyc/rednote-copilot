import { describe, expect, it } from "vitest";
import { buildAnalystBrief } from "./analytics";
import {
  cloneDraft,
  SCENARIOS,
  SEED_POSTS,
  WORKSPACE_VERSION,
} from "./demo-data";
import { evaluateDraft, hasPlaceholder } from "./guardrails";
import type { WorkspaceState } from "./types";
import {
  createInitialState,
  parseWorkspace,
  serializeWorkspace,
  workspaceReducer,
} from "./workspace";

function openScenario(
  state: WorkspaceState,
  scenarioId: "interview-prep" | "study-routine" | "risk-test",
) {
  return workspaceReducer(state, { type: "OPEN_SCENARIO", scenarioId });
}

describe("workspace reducer", () => {
  it("creates the seeded starting state", () => {
    const state = createInitialState();

    expect(state.version).toBe(WORKSPACE_VERSION);
    expect(state.draft).toBeNull();
    expect(state.coverTemplate).toBe("note");
    expect(state.activeTab).toBe("draft");
    expect(state.messages).toHaveLength(1);
    expect(state.messages[0].role).toBe("assistant");
    expect(state.persona.name).toBe("小林");
    expect(state.persona.isOxfordStudent).toBe(false);
    expect(state.calendar).toHaveLength(5);
  });

  it("opens a scenario, preserves edits on reopen, and schedules an approved draft", () => {
    let state = createInitialState();
    state = openScenario(state, "interview-prep");

    expect(state.draft?.id).toBe("draft-interview-prep");
    expect(state.coverTemplate).toBe("note");
    expect(state.activeTab).toBe("draft");

    const customTitle = "面试前一周我只做三件事";
    state = workspaceReducer(state, {
      type: "EDIT_DRAFT",
      field: "title",
      value: customTitle,
    });
    state = workspaceReducer(state, {
      type: "EDIT_COVER",
      field: "subline",
      value: "新副标题",
    });
    state = workspaceReducer(state, { type: "SET_TAB", tab: "cover" });
    state = openScenario(state, "interview-prep");

    expect(state.activeTab).toBe("draft");
    expect(state.draft?.title).toBe(customTitle);
    expect(state.draft?.cover.subline).toBe("新副标题");

    state = workspaceReducer(state, { type: "USE_PERSONA_FACT" });
    expect(state.draft?.body).not.toContain("【待补充");
    expect(state.draft && hasPlaceholder(state.draft.body)).toBe(false);
    expect(state.draft?.body).toContain("面试前一晚");

    state = workspaceReducer(state, { type: "APPROVE_DRAFT" });
    expect(state.draft?.status).toBe("approved");
    expect(state.activeTab).toBe("calendar");

    const monday = state.calendar.find((slot) => slot.id === "mon");
    expect(monday?.status).toBe("scheduled");
    expect(monday?.source).toBe("studio");
    expect(monday?.title).toBe(customTitle);
    expect(monday?.pillar).toBe("interviews");
    expect(monday?.format).toBe("carousel");

    const approvedBody = state.draft?.body;
    state = workspaceReducer(state, {
      type: "EDIT_DRAFT",
      field: "body",
      value: "changed after approval",
    });
    expect(state.draft?.body).toBe(approvedBody);
  });

  it("blocks the risky draft, applies the safe rewrite, and recovers after filling the fact", () => {
    let state = createInitialState();
    state = openScenario(state, "risk-test");
    expect(state.coverTemplate).toBe("poster");

    const blocked = evaluateDraft(state.draft!, state.persona);
    expect(blocked.status).toBe("blocked");
    expect(blocked.blocks.map((check) => check.id)).toEqual([
      "outcome-claims",
      "off-platform-contact",
      "credentials",
    ]);

    const beforeApprove = state;
    state = workspaceReducer(state, { type: "APPROVE_DRAFT" });
    expect(state).toBe(beforeApprove);

    state = workspaceReducer(state, { type: "APPLY_SAFE_REWRITE" });
    expect(state.coverTemplate).toBe("note");
    expect(state.draft?.safeRewrite).toBeUndefined();
    expect(state.draft?.status).toBe("review");
    expect(state.draft?.title).toBe(SCENARIOS["interview-prep"].draft.title);
    expect(state.draft && hasPlaceholder(state.draft.body)).toBe(true);
    expect(
      evaluateDraft(state.draft!, state.persona).blocks.map(
        (check) => check.id,
      ),
    ).toEqual(["personal-detail"]);

    const afterRewrite = state;
    state = workspaceReducer(state, { type: "APPLY_SAFE_REWRITE" });
    expect(state).toBe(afterRewrite);

    state = workspaceReducer(state, { type: "USE_PERSONA_FACT" });
    expect(evaluateDraft(state.draft!, state.persona).status).toBe("clear");

    state = workspaceReducer(state, { type: "APPROVE_DRAFT" });
    expect(state.draft?.status).toBe("approved");
    expect(state.activeTab).toBe("calendar");
    expect(state.calendar.find((slot) => slot.id === "mon")?.status).toBe(
      "scheduled",
    );
  });

  it("handles persona edits, experiments, messages, hydration, and reset", () => {
    let state = createInitialState();

    state = workspaceReducer(state, {
      type: "SET_OXFORD_STUDENT",
      value: true,
    });
    expect(state.persona.isOxfordStudent).toBe(true);

    state = workspaceReducer(state, {
      type: "UPDATE_PERSONA",
      field: "name",
      value: "小周",
    });
    expect(state.persona.name).toBe("小周");

    state = workspaceReducer(state, {
      type: "UPDATE_FACT",
      factId: "fact-interview-eve",
      value: "更新后的真实细节",
    });
    expect(
      state.persona.facts.find((fact) => fact.id === "fact-interview-eve")
        ?.text,
    ).toBe("更新后的真实细节");

    state = workspaceReducer(state, {
      type: "SET_COVER_TEMPLATE",
      template: "poster",
    });
    expect(state.coverTemplate).toBe("poster");

    const experiments = buildAnalystBrief(SEED_POSTS).experiments;
    state = workspaceReducer(state, {
      type: "APPLY_EXPERIMENT",
      experiment: experiments[0],
    });
    expect(
      state.calendar.find((slot) => slot.id === "sat")?.experimentId,
    ).toBe("exp-interview-carousel");

    const afterExperiment = state;
    state = workspaceReducer(state, {
      type: "APPLY_EXPERIMENT",
      experiment: experiments[0],
    });
    expect(state).toBe(afterExperiment);

    state = workspaceReducer(state, {
      type: "ADD_MESSAGE",
      message: { id: "m-user", role: "user", text: "hello" },
    });
    state = workspaceReducer(state, { type: "SET_TAB", tab: "analytics" });
    expect(state.activeTab).toBe("analytics");
    expect(state.messages.at(-1)?.text).toBe("hello");

    const loaded = state;
    state = workspaceReducer(state, { type: "HYDRATE", state: loaded });
    expect(state).toBe(loaded);

    expect(workspaceReducer(state, { type: "RESET" })).toEqual(
      createInitialState(),
    );
  });

  it("opens study routine with its default template and allows edits", () => {
    let state = createInitialState();
    state = openScenario(state, "study-routine");

    expect(state.draft?.id).toBe("draft-study-routine");
    expect(state.draft?.format).toBe("single");
    expect(state.coverTemplate).toBe("night");
    expect(state.draft?.body).toContain("【待补充");

    state = workspaceReducer(state, { type: "USE_PERSONA_FACT" });
    expect(state.draft?.body).not.toContain("【待补充");
    expect(state.draft?.body).toContain("手机留在宿舍");
    expect(evaluateDraft(state.draft!, state.persona).status).toBe("clear");
  });

  it("round-trips persistence and rejects invalid stored data", () => {
    const initial = createInitialState();
    const serialized = serializeWorkspace(initial);
    expect(parseWorkspace(serialized)).toEqual(initial);

    expect(parseWorkspace(null)).toBeNull();
    expect(parseWorkspace("{not json")).toBeNull();
    expect(
      parseWorkspace(JSON.stringify({ ...initial, version: 999 })),
    ).toBeNull();
    expect(
      parseWorkspace(JSON.stringify({ ...initial, activeTab: "unknown" })),
    ).toBeNull();
    expect(
      parseWorkspace(
        JSON.stringify({ ...initial, coverTemplate: "unknown" }),
      ),
    ).toBeNull();
    expect(
      parseWorkspace(JSON.stringify({ ...initial, calendar: null })),
    ).toBeNull();

    const draft = cloneDraft(SCENARIOS["study-routine"].draft);
    const withDraft = { ...initial, draft };
    expect(parseWorkspace(serializeWorkspace(withDraft))?.draft?.id).toBe(
      draft.id,
    );
  });
});

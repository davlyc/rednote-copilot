import { approveDraftInCalendar, applyExperiment } from "./calendar";
import {
  cloneDraft,
  createInitialCalendar,
  createPersona,
  INTRO_MESSAGE,
  LIVE_INTRO_MESSAGE,
  SCENARIOS,
  WORKSPACE_VERSION,
} from "./demo-data";
import { evaluateDraft, replacePlaceholder } from "./guardrails";
import type {
  ArtifactTab,
  ChatMessage,
  CoverCopy,
  CoverTemplateId,
  Draft,
  Experiment,
  ScenarioId,
  WorkspaceMode,
  WorkspaceState,
} from "./types";

export const STORAGE_KEY = "rednote-copilot-workspace-v1";
export const GUIDE_STORAGE_KEY = "rednote-copilot-guide-v1";

export type WorkspaceAction =
  | { type: "HYDRATE"; state: WorkspaceState }
  | { type: "RESET"; mode?: WorkspaceMode }
  | { type: "SET_TAB"; tab: ArtifactTab }
  | { type: "ADD_MESSAGE"; message: ChatMessage }
  | { type: "OPEN_SCENARIO"; scenarioId: ScenarioId }
  | {
      type: "OPEN_LIVE_DRAFT";
      draft: Draft;
      coverTemplate: CoverTemplateId;
    }
  | { type: "EDIT_DRAFT"; field: "title" | "body"; value: string }
  | { type: "USE_PERSONA_FACT" }
  | { type: "APPLY_SAFE_REWRITE" }
  | { type: "APPROVE_DRAFT" }
  | { type: "SET_COVER_TEMPLATE"; template: CoverTemplateId }
  | { type: "EDIT_COVER"; field: keyof CoverCopy; value: string }
  | { type: "APPLY_EXPERIMENT"; experiment: Experiment }
  | {
      type: "UPDATE_PERSONA";
      field: "name" | "role" | "audience" | "tone" | "boundaries";
      value: string;
    }
  | { type: "SET_OXFORD_STUDENT"; value: boolean }
  | { type: "UPDATE_FACT"; factId: string; value: string };

export function createInitialState(mode: WorkspaceMode = "demo"): WorkspaceState {
  return {
    version: WORKSPACE_VERSION,
    persona: createPersona(),
    draft: null,
    coverTemplate: "note",
    messages: [
      {
        id: "m-intro",
        role: "assistant",
        text: mode === "live" ? LIVE_INTRO_MESSAGE : INTRO_MESSAGE,
      },
    ],
    activeTab: "draft",
    calendar: createInitialCalendar(),
  };
}

function updateDraft(
  state: WorkspaceState,
  updater: (draft: Draft) => Draft,
): WorkspaceState {
  if (!state.draft) return state;
  return { ...state, draft: updater(state.draft) };
}

export function workspaceReducer(
  state: WorkspaceState,
  action: WorkspaceAction,
): WorkspaceState {
  switch (action.type) {
    case "HYDRATE":
      return action.state;

    case "RESET":
      return createInitialState(action.mode);

    case "SET_TAB":
      return { ...state, activeTab: action.tab };

    case "ADD_MESSAGE":
      return { ...state, messages: [...state.messages, action.message] };

    case "OPEN_SCENARIO": {
      if (state.draft?.scenarioId === action.scenarioId) {
        return { ...state, activeTab: "draft" };
      }
      const fixture = SCENARIOS[action.scenarioId];
      return {
        ...state,
        draft: cloneDraft(fixture.draft),
        coverTemplate: fixture.defaultTemplate,
        activeTab: "draft",
      };
    }

    case "OPEN_LIVE_DRAFT":
      return {
        ...state,
        draft: {
          ...action.draft,
          hashtags: [...action.draft.hashtags],
          cover: { ...action.draft.cover },
          status: "review",
        },
        coverTemplate: action.coverTemplate,
        activeTab: "draft",
      };

    case "EDIT_DRAFT":
      return updateDraft(state, (draft) => {
        if (draft.status === "approved") return draft;
        return { ...draft, [action.field]: action.value };
      });

    case "USE_PERSONA_FACT":
      return updateDraft(state, (draft) => {
        if (draft.status === "approved") return draft;
        const fact =
          state.persona.facts.find((item) =>
            item.tags.includes(draft.factTag),
          ) ?? state.persona.facts[0];
        if (!fact || !fact.text.trim()) return draft;
        const nextBody = replacePlaceholder(draft.body, fact.text);
        if (nextBody === draft.body) return draft;
        return { ...draft, body: nextBody };
      });

    case "APPLY_SAFE_REWRITE": {
      const draft = state.draft;
      if (!draft || !draft.safeRewrite || draft.status === "approved") {
        return state;
      }
      const safe = draft.safeRewrite;
      return {
        ...state,
        coverTemplate: safe.coverTemplate,
        draft: {
          ...draft,
          title: safe.title,
          body: safe.body,
          hashtags: [...safe.hashtags],
          cover: { ...safe.cover },
          factTag: safe.factTag,
          status: "review",
          safeRewrite: undefined,
        },
      };
    }

    case "APPROVE_DRAFT": {
      if (!state.draft) return state;
      const report = evaluateDraft(state.draft, state.persona);
      if (report.blocks.length) return state;
      const approved = approveDraftInCalendar(state.calendar, state.draft);
      if (!approved) return state;
      return {
        ...state,
        draft: { ...state.draft, status: "approved" },
        calendar: approved.calendar,
        activeTab: "calendar",
      };
    }

    case "SET_COVER_TEMPLATE":
      return { ...state, coverTemplate: action.template };

    case "EDIT_COVER":
      return updateDraft(state, (draft) => ({
        ...draft,
        cover: { ...draft.cover, [action.field]: action.value },
      }));

    case "APPLY_EXPERIMENT": {
      const calendar = applyExperiment(state.calendar, action.experiment);
      if (calendar === state.calendar) return state;
      return { ...state, calendar };
    }

    case "UPDATE_PERSONA":
      return {
        ...state,
        persona: { ...state.persona, [action.field]: action.value },
      };

    case "SET_OXFORD_STUDENT":
      return {
        ...state,
        persona: { ...state.persona, isOxfordStudent: action.value },
      };

    case "UPDATE_FACT":
      return {
        ...state,
        persona: {
          ...state.persona,
          facts: state.persona.facts.map((fact) =>
            fact.id === action.factId ? { ...fact, text: action.value } : fact,
          ),
        },
      };

    default:
      return state;
  }
}

export function serializeWorkspace(state: WorkspaceState): string {
  return JSON.stringify(state);
}

export function parseWorkspace(raw: string | null): WorkspaceState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<WorkspaceState>;
    if (!data || data.version !== WORKSPACE_VERSION) return null;
    if (!data.persona || !data.persona.facts) return null;
    if (!Array.isArray(data.messages) || !Array.isArray(data.calendar)) {
      return null;
    }
    if (data.draft === undefined) return null;
    if (data.draft !== null && typeof data.draft !== "object") return null;
    const tabs: ArtifactTab[] = [
      "draft",
      "cover",
      "calendar",
      "analytics",
      "persona",
    ];
    const templates: CoverTemplateId[] = ["note", "night", "poster"];
    if (!tabs.includes(data.activeTab as ArtifactTab)) return null;
    if (!templates.includes(data.coverTemplate as CoverTemplateId)) return null;
    return data as WorkspaceState;
  } catch {
    return null;
  }
}

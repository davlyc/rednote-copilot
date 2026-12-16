"use client";

import { useEffect, useRef, type Dispatch } from "react";
import {
  CalendarDays,
  ChartColumn,
  CheckCheck,
  FileText,
  Image as ImageIcon,
  UserRound,
} from "lucide-react";
import { AnalyticsTab } from "@/components/analytics-tab";
import { CalendarTab } from "@/components/calendar-tab";
import { CoverTab } from "@/components/cover-tab";
import { DraftTab } from "@/components/draft-tab";
import { PersonaTab } from "@/components/persona-tab";
import { evaluateDraft } from "@/lib/guardrails";
import type { ArtifactTab, WorkspaceState } from "@/lib/types";
import type { WorkspaceAction } from "@/lib/workspace";

interface ArtifactPanelProps {
  state: WorkspaceState;
  dispatch: Dispatch<WorkspaceAction>;
  onToast: (text: string, tone?: "default" | "error") => void;
}

const ARTIFACT_TABS: {
  id: ArtifactTab;
  label: string;
  icon: typeof FileText;
}[] = [
  { id: "draft", label: "Draft", icon: FileText },
  { id: "cover", label: "Cover", icon: ImageIcon },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "analytics", label: "Analytics", icon: ChartColumn },
  { id: "persona", label: "Persona", icon: UserRound },
];

export function ArtifactPanel({
  state,
  dispatch,
  onToast,
}: ArtifactPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = panelRef.current;
    if (panel) panel.scrollTop = 0;
  }, [state.activeTab]);

  const draftGuard = state.draft
    ? evaluateDraft(state.draft, state.persona)
    : null;
  const draftDot = !state.draft
    ? null
    : state.draft.status === "approved" || draftGuard?.status === "clear"
      ? "bg-sage"
      : draftGuard?.status === "blocked"
        ? "bg-brick"
        : "bg-amber";

  return (
    <section
      aria-label="Artifact canvas"
      className="flex min-h-0 min-w-0 flex-1 flex-col bg-paper"
    >
      <div className="flex shrink-0 items-center border-b border-line bg-surface/70">
        <div
          role="tablist"
          aria-label="Artifact workspace"
          className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto px-3 sm:px-5"
        >
          {ARTIFACT_TABS.map(({ id, label, icon: Icon }) => {
            const active = state.activeTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                id={`artifact-tab-${id}`}
                aria-selected={active}
                aria-controls={active ? `artifact-panel-${id}` : undefined}
                tabIndex={active ? 0 : -1}
                onClick={() => dispatch({ type: "SET_TAB", tab: id })}
                onKeyDown={(event) => {
                  if (
                    event.key !== "ArrowRight" &&
                    event.key !== "ArrowLeft"
                  ) {
                    return;
                  }
                  event.preventDefault();
                  const currentIndex = ARTIFACT_TABS.findIndex(
                    (tab) => tab.id === state.activeTab,
                  );
                  const direction = event.key === "ArrowRight" ? 1 : -1;
                  const nextIndex =
                    (currentIndex + direction + ARTIFACT_TABS.length) %
                    ARTIFACT_TABS.length;
                  const nextTab = ARTIFACT_TABS[nextIndex];
                  dispatch({ type: "SET_TAB", tab: nextTab.id });
                  document
                    .getElementById(`artifact-tab-${nextTab.id}`)
                    ?.focus();
                }}
                className={`relative flex shrink-0 items-center gap-1.5 px-2.5 py-3.5 text-[13px] font-medium transition sm:px-3 ${
                  active ? "text-ink" : "text-muted hover:text-ink"
                }`}
              >
                <Icon
                  size={15}
                  className={`hidden sm:block ${
                    active ? "text-brick" : "text-muted"
                  }`}
                />
                {label}
                {id === "draft" && draftDot ? (
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${draftDot}`}
                  />
                ) : null}
                {active ? (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brick" />
                ) : null}
              </button>
            );
          })}
        </div>
        <div className="hidden shrink-0 items-center gap-1.5 pr-6 text-[11px] text-muted xl:flex">
          <CheckCheck size={13} className="text-sage" />
          Saved locally
        </div>
      </div>

      <div
        ref={panelRef}
        role="tabpanel"
        id={`artifact-panel-${state.activeTab}`}
        aria-labelledby={`artifact-tab-${state.activeTab}`}
        className="canvas-grid thin-scrollbar min-h-0 flex-1 overflow-y-auto"
      >
        <div className="mx-auto w-full max-w-[1120px] p-4 sm:p-6 lg:p-7 xl:p-8">
          {state.activeTab === "draft" ? (
            <DraftTab
              state={state}
              dispatch={dispatch}
              onToast={onToast}
            />
          ) : null}
          {state.activeTab === "cover" ? (
            <CoverTab
              state={state}
              dispatch={dispatch}
              onToast={onToast}
            />
          ) : null}
          {state.activeTab === "calendar" ? (
            <CalendarTab state={state} dispatch={dispatch} />
          ) : null}
          {state.activeTab === "analytics" ? (
            <AnalyticsTab
              state={state}
              dispatch={dispatch}
              onToast={onToast}
            />
          ) : null}
          {state.activeTab === "persona" ? (
            <PersonaTab
              state={state}
              dispatch={dispatch}
              onToast={onToast}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}

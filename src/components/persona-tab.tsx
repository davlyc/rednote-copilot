"use client";

import type { Dispatch } from "react";
import {
  BadgeCheck,
  BookOpen,
  Lock,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { WorkspaceState } from "@/lib/types";
import type { WorkspaceAction } from "@/lib/workspace";

interface PersonaTabProps {
  state: WorkspaceState;
  dispatch: Dispatch<WorkspaceAction>;
  onToast: (text: string, tone?: "default" | "error") => void;
}

const FIELD_CLASS =
  "w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm leading-relaxed text-ink outline-none transition placeholder:text-muted/70 focus:border-brick/50 focus:bg-surface focus:ring-2 focus:ring-brick/10";

export function PersonaTab({ state, dispatch, onToast }: PersonaTabProps) {
  const persona = state.persona;

  const handleOxfordToggle = () => {
    const next = !persona.isOxfordStudent;
    dispatch({ type: "SET_OXFORD_STUDENT", value: next });
    onToast(
      `Fact sheet updated: Oxford affiliation ${next ? "allowed" : "blocked"}.`,
    );
  };

  return (
    <div>
      <div className="mb-5 max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brick">
          Persona &amp; trust boundaries
        </p>
        <h2 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
          Who this account sounds like.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          A clear persona keeps posts consistent and gives the trust check
          something real to compare against. Every edit stays in this browser.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_300px] xl:items-start">
        <div className="min-w-0 space-y-6">
          <section className="rounded-2xl border border-line bg-surface shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brick-soft text-brick">
                  <UserRound size={16} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    Working persona
                  </p>
                  <h3 className="font-display text-lg font-semibold leading-tight tracking-[-0.01em] text-ink">
                    The voice behind the account
                  </h3>
                </div>
              </div>
              <span className="rounded-full border border-line bg-paper px-2.5 py-1 text-[10.5px] font-medium text-muted">
                Editable
              </span>
            </div>

            <div className="space-y-4 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="persona-name"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                  >
                    Name
                  </label>
                  <input
                    id="persona-name"
                    value={persona.name}
                    onChange={(event) =>
                      dispatch({
                        type: "UPDATE_PERSONA",
                        field: "name",
                        value: event.target.value,
                      })
                    }
                    maxLength={30}
                    className={FIELD_CLASS}
                  />
                </div>
                <div>
                  <label
                    htmlFor="persona-role"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                  >
                    Role
                  </label>
                  <input
                    id="persona-role"
                    value={persona.role}
                    onChange={(event) =>
                      dispatch({
                        type: "UPDATE_PERSONA",
                        field: "role",
                        value: event.target.value,
                      })
                    }
                    maxLength={80}
                    className={FIELD_CLASS}
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="persona-audience"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                >
                  Audience
                </label>
                <input
                  id="persona-audience"
                  value={persona.audience}
                  onChange={(event) =>
                    dispatch({
                      type: "UPDATE_PERSONA",
                      field: "audience",
                      value: event.target.value,
                    })
                  }
                  maxLength={120}
                  className={FIELD_CLASS}
                />
              </div>

              <div>
                <label
                  htmlFor="persona-tone"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                >
                  Tone
                </label>
                <textarea
                  id="persona-tone"
                  value={persona.tone}
                  rows={2}
                  maxLength={240}
                  onChange={(event) =>
                    dispatch({
                      type: "UPDATE_PERSONA",
                      field: "tone",
                      value: event.target.value,
                    })
                  }
                  className={`${FIELD_CLASS} resize-y`}
                />
              </div>

              <div>
                <label
                  htmlFor="persona-boundaries"
                  className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                >
                  Boundaries
                </label>
                <textarea
                  id="persona-boundaries"
                  value={persona.boundaries}
                  rows={3}
                  maxLength={320}
                  onChange={(event) =>
                    dispatch({
                      type: "UPDATE_PERSONA",
                      field: "boundaries",
                      value: event.target.value,
                    })
                  }
                  className={`${FIELD_CLASS} resize-y`}
                />
                <p className="mt-2 text-[11px] leading-relaxed text-muted">
                  The trust check enforces these boundaries deterministically:
                  no outcome guarantees, invented credentials, contact details,
                  or unresolved placeholders.
                </p>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface shadow-card">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-sage-soft text-sage">
                  <BookOpen size={16} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                    Fact sheet
                  </p>
                  <h3 className="font-display text-lg font-semibold leading-tight tracking-[-0.01em] text-ink">
                    Only these personal facts are allowed.
                  </h3>
                </div>
              </div>
              <span className="rounded-full border border-line bg-paper px-2.5 py-1 text-[10.5px] font-medium text-muted">
                {persona.facts.length} facts
              </span>
            </div>

            <div className="space-y-3 p-5 sm:p-6">
              {persona.facts.map((fact) => (
                <div
                  key={fact.id}
                  className="rounded-xl border border-line bg-surface-muted/65 p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label
                      htmlFor={`fact-${fact.id}`}
                      className="text-xs font-semibold text-ink"
                    >
                      {fact.label}
                    </label>
                    <span className="rounded-full border border-line bg-surface px-2 py-0.5 font-mono text-[10px] text-muted">
                      {fact.tags.map((tag) => `#${tag}`).join(" ")}
                    </span>
                  </div>
                  <textarea
                    id={`fact-${fact.id}`}
                    value={fact.text}
                    rows={3}
                    onChange={(event) =>
                      dispatch({
                        type: "UPDATE_FACT",
                        factId: fact.id,
                        value: event.target.value,
                      })
                    }
                    className="mt-2.5 w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-[13px] leading-[1.8] text-ink-soft outline-none transition focus:border-brick/50 focus:ring-2 focus:ring-brick/10"
                  />
                </div>
              ))}
              <p className="text-[11px] leading-relaxed text-muted">
                Inserting a persona fact replaces bracketed placeholders in the
                draft with the matching tagged fact above.
              </p>
            </div>
          </section>
        </div>

        <aside className="min-w-0 space-y-4">
          <section className="rounded-2xl border border-line bg-surface p-5 shadow-card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Credential boundary
                </p>
                <h3 className="mt-0.5 font-display text-lg font-semibold leading-tight tracking-[-0.01em] text-ink">
                  Oxford affiliation
                </h3>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={persona.isOxfordStudent}
                aria-label="Oxford-affiliated student or alumnus"
                onClick={handleOxfordToggle}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition ${
                  persona.isOxfordStudent
                    ? "border-amber/40 bg-amber"
                    : "border-line-strong bg-paper-deep"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 rounded-full bg-surface shadow-sm transition-transform ${
                    persona.isOxfordStudent ? "translate-x-5" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-ink-soft">
              Keep this off unless it is true. When off, the trust check blocks
              drafted claims like “牛津学长” or “牛津在读”.
            </p>
            <span
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                persona.isOxfordStudent
                  ? "border-amber/25 bg-amber-soft text-amber"
                  : "border-sage/25 bg-sage-soft text-sage"
              }`}
            >
              {persona.isOxfordStudent ? (
                <BadgeCheck size={12} />
              ) : (
                <ShieldCheck size={12} />
              )}
              {persona.isOxfordStudent
                ? "Oxford credentials allowed"
                : "Oxford credentials blocked"}
            </span>
          </section>

          <section className="rounded-2xl border border-line bg-paper/65 p-5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface text-muted shadow-sm">
              <Lock size={15} />
            </span>
            <h3 className="mt-3 font-display text-lg font-semibold leading-tight tracking-[-0.01em] text-ink">
              Local demo boundaries
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-soft">
              <li className="flex gap-2">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brick" />
                Persona and fact sheet live in this browser only.
              </li>
              <li className="flex gap-2">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brick" />
                No login, RedNote connection, or personal data upload.
              </li>
              <li className="flex gap-2">
                <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brick" />
                Reset clears persona, draft, calendar, and chat together.
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}

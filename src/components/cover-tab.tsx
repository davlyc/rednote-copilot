"use client";

import { useRef, useState, type CSSProperties, type Dispatch } from "react";
import {
  Check,
  Download,
  Image as ImageIcon,
  LoaderCircle,
} from "lucide-react";
import { CoverArt } from "@/components/cover-art";
import { ScaledCover } from "@/components/scaled-cover";
import { COVER_TEMPLATE_ORDER, COVER_TEMPLATES } from "@/lib/catalog";
import type { CoverTemplateId, WorkspaceState } from "@/lib/types";
import type { WorkspaceAction } from "@/lib/workspace";

interface CoverTabProps {
  state: WorkspaceState;
  dispatch: Dispatch<WorkspaceAction>;
  onToast: (text: string, tone?: "default" | "error") => void;
}

const SWATCH_STYLES: Record<
  CoverTemplateId,
  { background: string; primary: string; secondary: string }
> = {
  note: {
    background: "#F4EEE2",
    primary: "#BE3B2C",
    secondary: "#CFC3B0",
  },
  night: {
    background: "#101A21",
    primary: "#F0B468",
    secondary: "#586872",
  },
  poster: {
    background: "#C64A37",
    primary: "#FFF6E9",
    secondary: "#8F2F23",
  },
};

function TemplateSwatch({ template }: { template: CoverTemplateId }) {
  const palette = SWATCH_STYLES[template];
  const style: CSSProperties = { backgroundColor: palette.background };

  return (
    <span
      aria-hidden="true"
      className="relative block h-12 w-9 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/10"
      style={style}
    >
      <span
        className="absolute left-1.5 top-1.5 h-1 w-4 rounded-full"
        style={{ backgroundColor: palette.primary }}
      />
      <span
        className="absolute left-1.5 top-4 h-1.5 w-6 rounded-sm"
        style={{ backgroundColor: palette.primary }}
      />
      <span
        className="absolute left-1.5 top-7 h-1.5 w-5 rounded-sm"
        style={{ backgroundColor: palette.primary }}
      />
      <span
        className="absolute bottom-1.5 left-1.5 h-1 w-4 rounded-full"
        style={{ backgroundColor: palette.secondary }}
      />
    </span>
  );
}

export function CoverTab({ state, dispatch, onToast }: CoverTabProps) {
  const draft = state.draft;
  const exportRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    if (!draft || !exportRef.current || exporting) return;
    setExporting(true);

    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(exportRef.current, {
        width: 360,
        height: 480,
        pixelRatio: 3,
        style: {
          margin: "0",
          transform: "none",
          transformOrigin: "top left",
        },
      });
      const link = document.createElement("a");
      link.download = `rednote-cover-${draft.scenarioId}.png`;
      link.href = dataUrl;
      link.click();
      onToast("Cover exported as a 1080×1440 PNG.");
    } catch (error) {
      console.error(error);
      onToast("Export failed in this browser. Try again in Chrome.", "error");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="mb-5 max-w-2xl">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-brick">
          Cover studio
        </p>
        <h2 className="mt-1 font-display text-[28px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-[32px]">
          One draft, three cover directions.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          Pick the visual voice that fits the post, tweak the cover copy, and
          export a RedNote-ready image. No image-generation API involved.
        </p>
      </div>

      {!draft ? (
        <div className="grid min-h-[360px] place-items-center rounded-2xl border border-dashed border-line-strong bg-surface/70 p-8 text-center">
          <div className="max-w-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-paper text-muted">
              <ImageIcon size={21} />
            </div>
            <h3 className="mt-4 font-display text-xl font-semibold text-ink">
              No cover to style yet
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Pick a content scenario in the chat and I’ll draft the post and
              pick a cover direction for you. You can switch templates here.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)] xl:items-start">
            <div className="mx-auto w-full max-w-[360px] xl:mx-0">
              <ScaledCover
                template={state.coverTemplate}
                cover={draft.cover}
                pillar={draft.pillar}
                author={state.persona.name}
              />
              <div className="mt-3 flex items-center justify-between gap-3 px-1 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-sage" />
                  Live preview
                </span>
                <span>
                  {COVER_TEMPLATES[state.coverTemplate].label} · 360×480
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
              <fieldset className="m-0 min-w-0 border-0 p-0">
                <legend className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
                  Template
                </legend>
                <div
                  role="radiogroup"
                  aria-label="Cover template"
                  className="mt-3 grid gap-2"
                >
                  {COVER_TEMPLATE_ORDER.map((templateId) => {
                    const active = state.coverTemplate === templateId;
                    const template = COVER_TEMPLATES[templateId];
                    return (
                      <button
                        key={templateId}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() =>
                          dispatch({
                            type: "SET_COVER_TEMPLATE",
                            template: templateId,
                          })
                        }
                        className={`flex w-full items-center gap-3 rounded-xl border p-3 text-left transition ${
                          active
                            ? "border-brick/50 bg-brick-soft/45 shadow-[inset_0_0_0_1px_rgba(193,74,57,0.12)]"
                            : "border-line bg-surface-muted/60 hover:border-line-strong hover:bg-surface-muted"
                        }`}
                      >
                        <TemplateSwatch template={templateId} />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm font-semibold text-ink">
                            {template.label}
                          </span>
                          <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                            {template.description}
                          </span>
                        </span>
                        <span
                          aria-hidden="true"
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? "border-brick bg-brick text-white"
                              : "border-line-strong bg-surface text-transparent"
                          }`}
                        >
                          <Check size={12} strokeWidth={3} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div className="my-5 h-px bg-line" />

              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="cover-kicker"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                  >
                    Kicker
                  </label>
                  <input
                    id="cover-kicker"
                    value={draft.cover.kicker}
                    onChange={(event) =>
                      dispatch({
                        type: "EDIT_COVER",
                        field: "kicker",
                        value: event.target.value,
                      })
                    }
                    maxLength={48}
                    className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-brick/60 focus:bg-surface focus:ring-2 focus:ring-brick/10"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-3">
                    <label
                      htmlFor="cover-headline"
                      className="block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                    >
                      Headline
                    </label>
                    <span className="text-[11px] text-muted">
                      Line break for a two-line title
                    </span>
                  </div>
                  <textarea
                    id="cover-headline"
                    value={draft.cover.headline}
                    onChange={(event) =>
                      dispatch({
                        type: "EDIT_COVER",
                        field: "headline",
                        value: event.target.value,
                      })
                    }
                    rows={2}
                    maxLength={60}
                    className="w-full resize-none rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm leading-relaxed text-ink outline-none transition placeholder:text-muted/70 focus:border-brick/60 focus:bg-surface focus:ring-2 focus:ring-brick/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cover-subline"
                    className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.16em] text-muted"
                  >
                    Subline
                  </label>
                  <input
                    id="cover-subline"
                    value={draft.cover.subline}
                    onChange={(event) =>
                      dispatch({
                        type: "EDIT_COVER",
                        field: "subline",
                        value: event.target.value,
                      })
                    }
                    maxLength={72}
                    className="w-full rounded-xl border border-line bg-surface-muted px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/70 focus:border-brick/60 focus:bg-surface focus:ring-2 focus:ring-brick/10"
                  />
                </div>
              </div>

              <div className="mt-5 border-t border-line pt-5">
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={exporting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-brick px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brick-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {exporting ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}
                  {exporting ? "Rendering PNG..." : "Export PNG"}
                </button>
                <p className="mt-2.5 text-xs leading-relaxed text-muted">
                  1080×1440 PNG · Rendered in your browser from this template,
                  not from an image API.
                </p>
              </div>
            </div>
          </div>

          <div
            className="pointer-events-none fixed left-[-10000px] top-0"
            aria-hidden="true"
          >
            <div
              ref={exportRef}
              style={{ width: 360, height: 480, overflow: "hidden" }}
            >
              <CoverArt
                template={state.coverTemplate}
                cover={draft.cover}
                pillar={draft.pillar}
                author={state.persona.name}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

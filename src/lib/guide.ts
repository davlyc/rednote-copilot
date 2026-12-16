import type { GuardrailReport, Draft } from "./types";

export type DraftNextStepId =
  | "apply-safe-rewrite"
  | "insert-persona-fact"
  | "fix-blocks"
  | "review-warning"
  | "approve"
  | "slot-filled"
  | "post-manually";

export interface DraftNextStep {
  id: DraftNextStepId;
  title: string;
  detail: string;
}

export function getDraftNextStep(
  draft: Draft,
  report: GuardrailReport,
  openSlotLabel: string | null,
): DraftNextStep {
  if (draft.status === "approved") {
    return {
      id: "post-manually",
      title: "Copy the post and export your cover",
      detail:
        "Your draft is approved. Copy the text, export a cover, and publish on RedNote yourself.",
    };
  }

  const blockIds = new Set(report.blocks.map((block) => block.id));

  if (draft.safeRewrite && report.blocks.length > 0) {
    return {
      id: "apply-safe-rewrite",
      title: "Apply the safe rewrite first",
      detail:
        "This risky sample is blocked. Click Apply safe rewrite to turn it into a factual interview post with one resolvable detail.",
    };
  }

  if (blockIds.has("personal-detail")) {
    return {
      id: "insert-persona-fact",
      title: "Insert a persona fact",
      detail:
        "A bracketed placeholder is still in the draft. Click Insert persona fact to replace it with your real detail.",
    };
  }

  if (report.blocks.length > 0) {
    const labels = report.blocks.map((block) => block.label).join("; ");
    return {
      id: "fix-blocks",
      title: `Fix ${report.blocks.length === 1 ? "1 trust block" : `${report.blocks.length} trust blocks`} before approving`,
      detail: `The trust check is still blocking: ${labels}. Edit the draft until every red block clears.`,
    };
  }

  if (!openSlotLabel) {
    return {
      id: "slot-filled",
      title: "Studio slot already filled",
      detail:
        "This week's Monday studio slot is taken. Reset the workspace to run another approval.",
    };
  }

  if (report.warnings.length > 0) {
    const labels = report.warnings.map((warning) => warning.label).join("; ");
    return {
      id: "review-warning",
      title: "Review the amber warning, then approve",
      detail: `The trust check allows approval, but review: ${labels}. Approve when you're comfortable.`,
    };
  }

  return {
    id: "approve",
    title: `Approve & schedule ${openSlotLabel}`,
    detail:
      "The trust check is clear. Approve the draft to lock the slot; editing pauses after approval.",
  };
}

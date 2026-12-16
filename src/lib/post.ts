import type { Draft } from "./types";

export function formatDraftForClipboard(
  draft: Pick<Draft, "title" | "body" | "hashtags">,
): string {
  const title = draft.title.trim();
  const body = draft.body.trim();
  const hashtags = draft.hashtags
    .map((tag) => tag.trim())
    .filter(Boolean)
    .map((tag) => (tag.startsWith("#") ? tag : `#${tag}`))
    .join(" ");

  return [title, body, hashtags].filter(Boolean).join("\n\n");
}

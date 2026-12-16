# RedNote Co-Pilot

A chat-first content co-pilot that helps an everyday study-abroad creator keep a
trusted, consistent RedNote account without burning out.

It runs in two modes:

- **Live AI** when `GEMINI_API_KEY` is configured: free-form chat uses Google
  Gemini to draft Simplified Chinese posts and cover copy.
- **Cached Demo** when no key is set: prepared scenarios and synthetic analytics
  work without any AI credentials.

Both modes keep the same sandbox boundaries: analytics are synthetic, and the
app never connects to RedNote or publishes for you.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

```bash
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm test           # Vitest
npm run build      # production build
```

### Enable Live AI locally

Create `.env.local` (ignored by git) with a server-only Google AI Studio key:

```bash
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.1-flash-lite
```

`GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`.
`GEMINI_FALLBACK_MODEL` is optional and defaults to `gemini-3.1-flash-lite`; if
the primary model returns `503` for high demand, `429` for quota, or times out,
the route retries once with the fallback. The defaults favor free-tier
availability; override them if you prefer a stronger model. Requests use
Gemini's `LOW` thinking level to keep draft latency down. Use models that
support `generateContent` and structured JSON output. Restart `npm run dev`
after changing env vars. Without `GEMINI_API_KEY`, the app stays in Cached Demo
mode.

## Deploy on Vercel

1. Import `https://github.com/davlyc/rednote-copilot` in Vercel, or link and
   deploy from this directory with the Vercel CLI (`vercel link`, then
   `vercel --prod`).
2. Add `GEMINI_API_KEY` for Production and Preview. Optionally add
   `GEMINI_MODEL` and `GEMINI_FALLBACK_MODEL`.
3. Deploy, then open the public URL and verify the header badge shows **Live AI**.

The root page is dynamically rendered so the mode follows the runtime
environment. Functions run in Tokyo (`hnd1`) as configured in `vercel.json`. The
API key is read only in the server route and is never sent to the browser.
Because `/api/chat` is public, restrict or rate-limit it with Vercel Firewall if
you share the URL widely; the free Gemini API quota is shared by everyone using
the deployment.

## What it demonstrates

- **Chat-first workspace**: use live AI or a prepared prompt, get a Chinese
  draft, open the cover studio, schedule the post, review analytics, and update
  the persona.
- **Live drafting**: `/api/chat` calls Gemini `generateContent` with structured
  JSON output, persona facts, trust boundaries, current draft context, and
  recent chat history. The response is validated before replacing the draft.
- **Everyday persona**: 小林 is a non-Oxford study-abroad creator. Persona facts
  can be inserted into drafts so personal details stay grounded.
- **Deterministic trust check**: flags guarantee/outcome promises, off-platform
  contact or solicitation, Oxford credential claims that conflict with the
  persona, unresolved `[placeholders]`, empty titles, titles over 20 characters,
  bodies over 1000 characters, and recommends 5–8 hashtags.
- **Guided workflow**: a first-run **How it works** dialog (reopen it from the
  header or by clicking the mode badge), a dynamic **Next step** strip and
  workflow progress on the Draft tab, and an approved-state manual posting
  checklist.
- **Manual handoff**: after approval, **Copy post** combines title, body, and
  hashtags for RedNote, and **Open cover studio** takes you to the cover export.
- **Human approval required**: blocked drafts cannot be approved. Approving a
  clear draft fills the Monday 20:00 studio slot and locks the draft for that
  week.
- **Cover studio**: three templates (`note`, `night`, `poster`) with editable
  cover copy and PNG export at 1080×1440.
- **Analytics and experiments**: synthetic 8-week data shows interview
  carousels saving above average. The analyst brief suggests next-week
  experiments that fill the open Saturday and Sunday test slots.
- **Local persistence**: the workspace is saved in `localStorage` under
  `rednote-copilot-workspace-v1`. Use the reset control to start over.

## Mode behavior

| Area | Cached Demo | Live AI |
| --- | --- | --- |
| Free-form chat | Prepared scenarios only; unknown prompts get a Cached Demo explanation | Calls `/api/chat` and Google Gemini |
| Sample prompts | Prepared local scenarios | Interview/routine samples use live AI; **Safety test** loads a deterministic risky fixture to exercise guardrails |
| Draft and cover copy | Cached fixtures | Generated live, then checked by the same local guardrails |
| Analytics and calendar | Synthetic fixtures | Synthetic fixtures; analytics prompts stay local |
| Publishing | Manual copy/export only | Manual copy/export only |

If live AI is unavailable, rate-limited, or returns invalid output, the chat
shows a clear retry message and keeps the current draft. Error responses use
`no-store`; no API key or upstream credentials reach the client.

## Sandbox boundaries

- No live RedNote account connection, scraping, publishing, auto-DMs, or lead
  capture.
- No live post performance data; analytics are synthetic in both modes.
- Covers are template-rendered locally, not generated through an image API.
- Live AI uses Gemini's free tier; models can be busy, change, or take longer
  than expected, and free-tier limits apply.
- Resetting the workspace restores the starting state for the current mode.

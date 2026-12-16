# RedNote Co-Pilot

A chat-first content co-pilot that helps an everyday study-abroad creator keep a
trusted, consistent RedNote account without burning out.

This is a **local sandbox MVP**. It runs in **Cached Demo mode** with prepared
scenarios and synthetic analytics, so it works without an AI key.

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

## What it demonstrates

- **Chat-first workspace**: pick a prepared prompt, get a Chinese draft, open
  the cover studio, schedule the post, review analytics, and update the persona.
- **Everyday persona**: 小林 is a non-Oxford study-abroad creator. Persona facts
  can be inserted into drafts so personal details stay grounded.
- **Deterministic trust check**: flags guarantee/outcome promises, off-platform
  contact or solicitation, Oxford credential claims that conflict with the
  persona, unresolved `[placeholders]`, empty titles, titles over 20 characters,
  bodies over 1000 characters, and recommends 5–8 hashtags.
- **Guided workflow**: a first-run **How it works** dialog (reopen it from the header
  or by clicking the Cached Demo badge), a dynamic **Next step** strip and workflow
  progress on the Draft tab, and an approved-state manual posting checklist.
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

## Cached Demo boundaries

- No live RedNote account connection, scraping, publishing, auto-DMs, or lead
  capture.
- No live post performance data; analytics are synthetic.
- No LLM calls yet. Free-form prompts outside the prepared scenarios explain
  that a key is needed to unlock live mode.
- Covers are template-rendered locally, not generated through an image API.
- Resetting the workspace restores the seeded demo state.

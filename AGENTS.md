# Working in this repo

A small Next.js app that reads a Kindle `My Clippings.txt` in the browser and helps you reread what you kept. Keep it small.

## Read first

The engineering playbook for this project is [pstack](https://github.com/cursor/plugins/tree/main/pstack) by Lauren Tan (poteto). Use **poteto-mode** for architecture and build work, and the principle skills it routes to:

- `principle-prove-it-works` — verify against the running app, not against a passing build
- `principle-model-the-domain` — the parser and the review weighting are the domain; keep them pure and in `lib/`
- `principle-subtract-before-you-add` — no new dependency until the existing ones are exhausted
- `principle-boundary-discipline` — validate only at the file boundary (`lib/clippings.ts`), trust types inside
- `unslop` / `technical-writing` for prose, commits, and docs

## House rules

- TypeScript strict. No `any` in app code.
- Everything the app needs from a clippings file is parsed once, in `lib/clippings.ts`. Nothing else reads raw text.
- All state lives in the browser: IndexedDB through `lib/db.ts`. No API routes, no database, no analytics, and never send a user's notes anywhere.
- UI comes from shadcn/ui components (`npx shadcn@latest add <component>`). Style with Tailwind tokens, not one-off hex values.
- Motion is for the review card change only. Everything else is a CSS transition on `transform`/`opacity`, with a custom ease and under 300ms.
- Respect `prefers-reduced-motion`; it is already handled globally in `app/globals.css`.
- `npm test` before calling a change done. A parser change needs a case in `tests/clippings.test.ts`.
- Commits are authored by the repo owner. No agent co-author lines.

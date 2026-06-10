# Repository Guidelines

## Project Structure & Module Organization

Paygent is a Next.js App Router project using Bun. Application routes live in `app/`, with global styles in `app/globals.css`. Reusable client UI is in `components/`. Core business logic and integration adapters live in `lib/`: `review-engine.ts` owns review decisions, `paygent-pipeline.ts` sequences Anchor before Ralio, and `integrations/` contains live service clients. API request parsing and config helpers are under `lib/server/`. Tests are in `tests/`, scripts are in `scripts/`, static assets belong in `public/`, and local secrets are kept out of source in `.env.local` and `.secrets/`.

## Build, Test, and Development Commands

- `bun install`: install dependencies from `bun.lock`.
- `bun run dev`: start the local Next.js dev server.
- `bun run build`: compile a production build and run TypeScript checks.
- `bun run start`: serve the production build.
- `bun run lint`: run ESLint across the repo.
- `bun run test`: run the Vitest suite once.
- `bun run check:live-env`: verify required live integration environment variables.
- `bun run setup:ralio`: register a Ralio credential binding from `RALIO_REG_TICKET`.

## Coding Style & Naming Conventions

Use TypeScript for app, library, script, and test code. Follow the existing two-space indentation and named exports for shared functions/classes. Use kebab-case filenames for React components and modules, for example `review-workbench.tsx` and `paygent-pipeline.ts`. Keep integration-specific code behind small adapter classes, and keep payout decision logic in `lib/review-engine.ts` rather than UI components.

## Testing Guidelines

Vitest is the test runner. Test files use `*.test.ts` and live in `tests/`. Prefer behavior-focused tests around the review gate, request parsing, Anchor parsing, and Ralio message shape. Product code must not use mocks or fixtures; tests may use `vi.fn()` to avoid live payments or browser runs. Run `bun run test` before submitting changes.

## Commit & Pull Request Guidelines

The existing history uses Conventional Commit style, e.g. `feat: first commit`. Use concise imperative commits such as `fix: use internal ralio transfer`. Pull requests should include a short summary, verification commands run, screenshots for UI changes, and notes for any live Anchor/Ralio behavior changed.

## Security & Configuration Tips

Never commit real secrets, `.env.local`, or `.secrets/`. Keep `ANCHOR_API_KEY`, `RALIO_CLIENT_ID`, `RALIO_PRIVATE_KEY_PATH`, and optional `RALIO_AGENT_ID` local. Do not manually call `/api/review` in automation unless you intend to trigger the live Anchor review and possible Ralio transfer.

# My-app — modular application foundation

This repository contains the initial React application foundation and a tested deployment workflow. It is not yet the finished product; the final feature and backend requirements still need to be confirmed.

## Current stack

- React 19 + TypeScript
- Vite production build
- Feature-level React Error Boundaries
- Vitest + Testing Library
- GitHub Actions quality checks and production deployment
- Playwright browser checks with desktop/mobile screenshot artifacts
- Cloudflare Workers Static Assets
- A committed `package-lock.json` for reproducible app installs

## Local development

Requirements: Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

## Quality checks

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx --yes wrangler@4.136.3 deploy --dry-run
```

To run the browser screenshot checks locally, first build the app and install the pinned Playwright package and Chromium:

```sh
npm run build
npm install --no-save --package-lock=false playwright@1.66.1
npx playwright install chromium
node scripts/visual-check.mjs
```

The script checks that the real built page loads, the main heading and Overview button are visible, the Overview button responds, mobile layout has no horizontal overflow, and no page-level JavaScript exception occurs. It captures desktop and mobile screenshots in `artifacts/visual/`.

## Deployment design

The intended flow is:

1. GitHub Actions checks types, lint, unit tests, production build, and Wrangler configuration.
2. Playwright opens the built app in a real Chromium browser, checks the page, and captures desktop/mobile screenshots as workflow artifacts.
3. On pull requests, a Cloudflare Worker Preview is created when repository deployment secrets are configured; Playwright tests that actual Preview and uploads its screenshots.
4. Production deploy runs only after checks pass and only for a push to `main`.

The existing Cloudflare Worker shown in the dashboard is named `my-app` and uses the URL `https://my-app.skdluddhd.workers.dev`. Keep the Wrangler name aligned with `my-app`.

### Important migration safety gate

The Cloudflare dashboard currently shows a Git-connected Workers Builds setup. Do not merge this change while both Cloudflare Workers Builds and the GitHub Actions deployment job are allowed to deploy to production. After the GitHub Actions preview/screenshot checks pass and both repository secrets have been configured, disconnect the Cloudflare Workers Builds automation in the Worker settings before merging. Disconnecting the build automation is not the same as deleting the Worker; verify that the existing deployment remains listed before proceeding.

The GitHub Actions deployment requires these repository secrets:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`

Never write these values into this repository, a commit, an issue, a screenshot, or chat. Use a narrowly scoped deployment token where supported.

## Modular feature rules

1. Put each substantial feature in `src/features/<feature-name>/`.
2. Keep that feature's UI, state, validation, service code, and tests together.
3. Put only genuinely shared components and utilities in `src/shared/`.
4. Use an independent Error Boundary for independently recoverable feature UI.
5. Add regression tests for existing features whenever shared code changes.
6. Feature isolation reduces the impact of some rendering errors; it does not prevent every bug or asynchronous failure.
7. Do not add a backend, database, authentication, AI provider, or new package until a confirmed requirement needs it.
8. Every accepted change creates a new production build artifact, but the existing feature source code does not need to be rewritten. Tests, previews, and screenshots help catch regressions before production.

## Known gaps

- [MISSING] Confirmed final product feature requirements.
- [MISSING] Decision on whether a backend, authentication, database, or private API is required.
- [MISSING] GitHub repository secrets, first successful GitHub Actions Preview, and external production deployment.
- [MISSING] The final deployment migration from Cloudflare Workers Builds to GitHub Actions has not been completed.

## Safe rollout

- This migration is on `rebuild/cloudflare-static-deployment` for review.
- Keep the existing `Live` branch and backup branches untouched.
- Do not merge until browser screenshot checks and Cloudflare Preview checks have passed, secrets are configured, and the existing Cloudflare build automation has been disconnected to avoid competing production deploys.
- Do not claim that the new pipeline is live until the workflow reports a successful deployment and the published URL has been opened and checked.

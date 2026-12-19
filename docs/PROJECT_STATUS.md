# Universal Creation Studio — Project Status and Requirements Inventory

**Review date:** 2026-12-19  
**Status:** Working inventory, not the final product specification.

This document records what is known from the repository, source code, test artifacts, and deployment workflow. It does not replace the user's handoff requirements. Unknown or unverified behavior is marked `[MISSING]` rather than inferred.

## Repository and release state

- Repository: `skdluddhd-prog/My-app`
- Visibility: Public
- Default branch: `main`
- Review PR: [#2 — Add safe Cloudflare deployment and visual browser checks](https://github.com/skdluddhd-prog/My-app/pull/2)
- Feature branch: `rebuild/cloudflare-static-deployment`
- Source commit verified by the latest successful quality/browser job: `f67c7074c08efbf4af427ba6bac5663e374b4e98`. A later documentation-only update does not change the product source, but should still be included in a fresh final pre-merge run.
- PR #2 was open and unmerged at the time of review. Never infer that it is merged without checking GitHub again.
- Existing Worker URL supplied by the owner: https://my-app.skdluddhd.workers.dev
- The current live URL could not be fetched from the review environment because DNS resolution failed there. This is not proof that the Worker is down; live production behavior remains unverified.

## Feature inventory

| Feature | Current behavior evidenced in code | Status / missing work |
|---|---|---|
| Home Dashboard | Universal Creation Studio branding, Home and Projects navigation, quick actions, Recent Projects and empty state | First working version; requires ongoing visual and regression review |
| New Project | Opens a dialog, accepts a trimmed name up to 70 characters, selects Mobile app/Game/Website, creates a project entry | Works locally in the browser; does not create application source code |
| Projects persistence | Uses `localStorage` key `universal-creation-studio.projects.v1` | Browser-local only; no cloud database, account sync, or cross-device persistence |
| Delete Project | Asks for browser confirmation, then removes the item from local storage | Must be tested for both confirmation and cancellation |
| AI Builder | Displays a truthful notice that AI is not configured and no request is sent | [MISSING] provider/model decision, secure server-side credential handling, request pipeline, output validation, error handling, tests |
| Game Creator | Opens the project dialog with project type Game selected | [MISSING] real game editor, scene/canvas, gameplay logic, asset management, preview, and export |
| Open Project | Opens the Projects view | [MISSING] opening an existing project's files, editing source, and running/importing a project |
| Recent Projects | Shows the most recently updated local project entries | No server-side recent-project list or cross-device history |
| Legacy Quick Note | A prior commit `fc32fda505144f4b836f71c7c55529fcf1fb2bc4` was titled “Implement quick note feature in home module” | [MISSING] Owner decision on whether this is still required and must be ported into the current product |

The current app is a functional starting point, not a completed Universal Creation Studio. Do not describe AI generation, code editing, cloud sync, import, game editing, or export as working features until implemented and tested.

## Legacy branch risk

The old `Live` branch's `index.html` contains these declarations:

```js
const BRANCH = 'main';
const jsonText = await fetchFresh('modules/registry.json');
```

The repository API returned 404 for `modules/registry.json` on `main`. Therefore, the legacy HTML will fail to load its feature list if this path is still used. This does **not** prove which branch is currently serving the existing Cloudflare Worker. Keep `Live` and backup branches unchanged until the owner decides whether the legacy app or Quick Note must be preserved and a safe migration path is established.

## Test and visual-review rules

- Run type-check, lint, unit tests, production build, and Wrangler configuration validation.
- Run the Playwright browser flow against the built app at desktop and mobile viewport sizes.
- Verify the New Project dialog, Game Creator's default type, empty-name validation, trimmed project name, chosen type, project visibility after reload, delete confirmation, and deletion persistence.
- Inspect the screenshot files themselves; an uploaded artifact is not evidence that a person reviewed its visuals.
- The workflow is being extended to produce eight desktop/mobile screenshots: Home, Create Project dialog, empty-name validation state, and Projects after creation.
- [MISSING] Approved screenshot baseline and pixel-level visual-regression comparison.
- [MISSING] Successful browser verification against an actual Cloudflare Preview URL.
- Run [#41](https://github.com/skdluddhd-prog/My-app/actions/runs/50447699799) verified the hardening code at commit `f67c7074c08efbf4af427ba6bac5663e374b4e98`: type-check, lint, all unit tests, production build, Wrangler dry-run, browser interaction checks, and screenshot upload passed.
- The same run's Cloudflare Preview job failed before deployment because the repository credentials check did not find both required secrets. Production deployment was skipped, so the overall workflow remains failed.
- The refreshed [visual artifact](https://github.com/skdluddhd-prog/My-app/actions/runs/50447699799/artifacts/17293152852) contains eight screenshots, all opened and inspected on 2026-12-19. Pixel-level screenshot comparison is still missing.
- The updated Wrangler JSON URL parser has not yet been exercised against a real Preview because the Preview job stopped at the credentials check.
- Any subsequent product-code change still needs a fresh successful quality/browser run before it can be called verified.

## Deployment and release gates

1. Keep the public repository and existing Worker. Do not create a replacement Worker unless a later, verified need exists.
2. Never put tokens, account IDs intended as secrets, passwords, or API keys in source code, commits, issues, screenshots, or chat. Keep deployment credentials in GitHub Actions Secrets or the hosting platform's secret store.
3. [MISSING] Verify that repository secrets `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` are configured. The reviewed run failed at the credential-check step before Preview deployment; a rerun on 2026-12-19 did not get past that step.
4. [MISSING] Confirm which deployment owner is active: existing Cloudflare Git-connected Workers Builds or GitHub Actions. Do not allow two independent production deployment owners to publish the same Worker.
5. [MISSING] Verify GitHub branch protection or rules make the actual Cloudflare Preview check mandatory before merge. The audit could not confirm classic branch-protection settings.
6. Do not disconnect existing build automation until the new Preview workflow has succeeded and the existing Worker/deployment is understood.
7. Do not merge or production-deploy until source review, all automated checks, screenshot inspection, actual Preview browser testing, deployment-owner migration, and the required merge gate have been confirmed.

## Product decisions still missing

- [MISSING] Full owner-approved requirements and acceptance criteria for every feature.
- [MISSING] Whether Quick Note remains a required feature.
- [MISSING] AI provider/model, secure backend/API design, and cost/rate-limit policy.
- [MISSING] Whether cloud database and user accounts are desired. Do not add Gmail-only gating without an explicit requirement.
- [MISSING] Full project import/open/edit workflow and supported file types.
- [MISSING] Game editor scope, supported runtime, asset handling, preview, and export formats.
- [MISSING] Cloud sync and migration path from browser-local projects, if desired.
- [MISSING] Browser/OS baseline for reliable pixel-level screenshot comparisons.

## Continuation rule

Make changes on a review branch, preserve existing behavior unless a requirement authorizes a change, add tests for new and shared behavior, run the checks, inspect the resulting screenshots, and verify the latest Preview. Keep production changes separate until every gate has been proved. After any action that changes branch or deployment state, re-read GitHub rather than treating this document's prior status as current.

# My-app — modular application foundation

This repository contains the initial React application foundation and its first Cloudflare Workers Static Assets deployment pipeline. It is not yet the finished product; final feature and backend requirements still need to be confirmed.

## Current stack

- React 19 + TypeScript
- Vite production build
- Feature-level React Error Boundaries
- Vitest + Testing Library
- ESLint and GitHub Actions quality checks
- Cloudflare Workers Static Assets with Wrangler
- A committed `package-lock.json` for reproducible npm installs

## Local development

Requirements: Node.js 22 or newer and npm.

```sh
npm ci
npm run dev
```

## Quality checks

Run all local checks before proposing a change:

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx --yes wrangler@4.136.3 deploy --dry-run
```

## Deployment flow

The `.github/workflows/ci.yml` workflow runs type checking, linting, tests, a production build, and a Wrangler configuration dry run.

- Pull requests run validation but do not deploy to production.
- Pushes to `rebuild/**` run validation but do not deploy to production.
- A push to `main` runs the same validation and then deploys the built `dist/` directory to Cloudflare Workers Static Assets.
- The Worker name configured for this project is `my-app-skdluddhd-prog`. After the first successful deployment, Cloudflare will provide the exact `workers.dev` URL for the account. The final URL is not confirmed until deployment succeeds.

### One-time account setup required before merging this change

1. Sign in to Cloudflare and ensure the account has a `workers.dev` subdomain enabled.
2. Create a Cloudflare API token with the minimum permissions needed to deploy this Worker. Do not use a global API key.
3. In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.
4. Add `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` using the values from Cloudflare.
5. Keep both values private. Never commit them to source code, put them in a public issue, or send them in chat.
6. Review the pull request and confirm its checks pass. Merge it only after both repository secrets are configured; otherwise the first production deployment will fail at the deployment step.

## Modular feature rules

1. Put each substantial feature in `src/features/<feature-name>/`.
2. Keep that feature's UI, state, validation, service code, and tests together.
3. Put only genuinely shared components and utilities in `src/shared/`.
4. Use an independent Error Boundary for independently recoverable feature UI.
5. Add regression tests for existing features whenever shared code changes.
6. Feature isolation reduces the impact of some rendering errors; it does not prevent every bug or asynchronous failure.
7. Do not add a backend, database, authentication, AI provider, or new package until a confirmed requirement needs it.
8. Each accepted change will create a new production build artifact. This does not mean developers have to rewrite the previous feature source code. The production site is deployed only after validation succeeds.

## Known gaps

- [MISSING] Confirmed final product feature requirements.
- [MISSING] Decision on whether a backend, authentication, database, or private API is required.
- [MISSING] Cloudflare account setup, deployment secrets, and first successful production deployment.
- [MISSING] The actual published `workers.dev` URL; it must be copied from the first successful Cloudflare deployment rather than guessed.

## Safe rollout

- This infrastructure change is isolated on `rebuild/cloudflare-static-deployment` for review.
- Keep the existing `Live` branch and backup branches untouched.
- Production deployment is limited to pushes to `main`.
- Do not merge until the pull-request checks pass and the required Cloudflare repository secrets have been configured.
- Do not claim the website is live until the deployment reports success and the published URL has been opened and checked.

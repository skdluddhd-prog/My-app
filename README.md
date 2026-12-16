# My-app — clean foundation

This branch is a clean application foundation, not a completed product. The final product features and backend requirements have not yet been specified.

## Stack

- React + TypeScript
- Vite
- Feature-level React Error Boundaries
- Vitest + Testing Library
- ESLint and GitHub Actions quality checks
- Responsive custom design

## Local development

Requirements: Node.js 22 or newer and npm.

```sh
npm install
npm run dev
```

## Validation

```sh
npm run typecheck
npm run lint
npm test
npm run build
```

## Feature rules

1. Put each substantial feature under `src/features/<feature-name>/`.
2. Keep feature UI, state, validation, services, and tests close to that feature.
3. Put only genuinely shared components and utilities in `src/shared/`.
4. Wrap independently recoverable feature UI in its own Error Boundary.
5. Handle rejected promises, API errors, permissions, and user events inside the feature. React Error Boundaries do not catch every asynchronous error.
6. Add regression tests for existing features whenever shared code changes.
7. Do not add packages, services, databases, AI providers, or secrets until a confirmed requirement needs them.
8. Do not merge or publish until all quality checks pass.

## Known gaps

- [MISSING] Confirmed final product feature requirements.
- [MISSING] Decision on whether a backend, authentication, database, or private API is required.
- [MISSING] A committed npm lockfile. Generate it with `npm install`, review and commit `package-lock.json`, then change CI installation to `npm ci`.
- [MISSING] GitHub Pages deployment workflow and Pages source configuration. Vite is configured with a relative base for static hosting, but this branch is not published yet.

## Safe rollout

The original `main` and `Live` branches must remain untouched until this branch passes checks and the hosting path is verified. Do not delete backup branches during routine cleanup.

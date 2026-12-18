name: Quality checks and visual previews

on:
  pull_request:
  push:
    branches:
      - main
      - "rebuild/**"

permissions:
  contents: read

concurrency:
  group: my-app-ci-${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true

jobs:
  quality:
    name: Type, lint, unit, build, and browser checks
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Check out source
        uses: actions/checkout@v6

      - name: Set up Node.js
        uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm

      - name: Install locked dependencies
        run: npm ci --no-audit --no-fund

      - name: Type-check
        run: npm run typecheck

      - name: Lint
        run: npm run lint

      - name: Unit tests
        run: npm test

      - name: Production build
        run: npm run build

      - name: Validate Cloudflare Workers configuration
        run: npx --yes wrangler@4.136.3 deploy --dry-run

      - name: Install pinned Playwright browser automation package
        run: npm install --no-save --package-lock=false --no-audit --no-fund playwright@1.66.1

      - name: Install Chromium and system dependencies
        run: npx playwright install --with-deps chromium

      - name: Run browser checks and capture desktop/mobile screenshots
        timeout-minutes: 4
        run: node scripts/visual-check.mjs

      - name: Upload visual review screenshots
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: my-app-visual-review
          path: artifacts/visual/
          if-no-files-found: warn
          retention-days: 14

  preview:
    name: Publish and inspect Cloudflare Preview
    if: github.event_name == 'pull_request' && github.event.pull_request.head.repo.full_name == github.repository
    needs: quality
    runs-on: ubuntu-latest
    timeout-minutes: 20
    env:
      CLOUDFLARE_API_TOKEN: ${{ secrets.CLOUDFLARE_API_TOKEN }}
      CLOUDFLARE_ACCOUNT_ID: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
    steps:
      - name: Check whether Cloudflare credentials are configured
        id: credentials
        shell: bash
        run: |
          if [[ -n "$CLOUDFLARE_API_TOKEN" && -n "$CLOUDFLARE_ACCOUNT_ID" ]]; then
            echo "available=true" >> "$GITHUB_OUTPUT"
          else
            echo "available=false" >> "$GITHUB_OUTPUT"
            {
              echo "## Cloudflare Preview not run"
              echo
              echo "Add the repository secrets CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID, then re-run this workflow."
              echo "Do not merge this pull request until the Preview and visual checks are successful."
            } >> "$GITHUB_STEP_SUMMARY"
          fi

      - name: Check out source
        if: steps.credentials.outputs.available == 'true'
        uses: actions/checkout@v6

      - name: Set up Node.js
        if: steps.credentials.outputs.available == 'true'
        uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm

      - name: Install locked dependencies
        if: steps.credentials.outputs.available == 'true'
        run: npm ci --no-audit --no-fund

      - name: Build the exact pull-request code
        if: steps.credentials.outputs.available == 'true'
        run: npm run build

      - name: Install pinned Playwright browser automation package
        if: steps.credentials.outputs.available == 'true'
        run: npm install --no-save --package-lock=false --no-audit --no-fund playwright@1.66.1

      - name: Install Chromium and system dependencies
        if: steps.credentials.outputs.available == 'true'
        run: npx playwright install --with-deps chromium

      - name: Create an isolated Cloudflare Preview
        if: steps.credentials.outputs.available == 'true'
        id: publish
        shell: bash
        env:
          PR_NUMBER: ${{ github.event.pull_request.number }}
        run: |
          set -euo pipefail
          npx --yes wrangler@4.136.3 preview --name "pr-${PR_NUMBER}" 2>&1 | tee cloudflare-preview.log
          PREVIEW_URL="$(grep -Eo 'https://[[:alnum:].-]+\.workers\.dev' cloudflare-preview.log | tail -n 1)"
          if [[ -z "$PREVIEW_URL" ]]; then
            echo "Could not find a workers.dev Preview URL in the Wrangler output."
            cat cloudflare-preview.log
            exit 1
          fi
          echo "url=$PREVIEW_URL" >> "$GITHUB_OUTPUT"
          {
            echo "## Cloudflare Preview"
            echo
            echo "$PREVIEW_URL"
          } >> "$GITHUB_STEP_SUMMARY"

      - name: Inspect the actual Cloudflare Preview and capture screenshots
        if: steps.credentials.outputs.available == 'true'
        env:
          BASE_URL: ${{ steps.publish.outputs.url }}
        run: node scripts/visual-check.mjs

      - name: Upload Cloudflare Preview screenshots and logs
        if: always() && steps.credentials.outputs.available == 'true'
        uses: actions/upload-artifact@v4
        with:
          name: my-app-cloudflare-preview-review
          path: |
            artifacts/visual/
            cloudflare-preview.log
          if-no-files-found: warn
          retention-days: 14

  deploy:
    name: Deploy production to Cloudflare
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    needs: quality
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - name: Check out source
        uses: actions/checkout@v6

      - name: Set up Node.js
        uses: actions/setup-node@v6
        with:
          node-version: 22
          cache: npm

      - name: Install locked dependencies
        run: npm ci --no-audit --no-fund

      - name: Production build
        run: npm run build

      - name: Deploy the tested build to the existing Worker
        uses: cloudflare/wrangler-action@v4
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          wranglerVersion: "4.136.3"
          command: deploy

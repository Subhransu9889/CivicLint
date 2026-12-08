# CivicLint

CivicLint helps students trace application requirements to their source notice. This foundation includes a public landing page, a fictional two-page fellowship notice and a deterministic rule engine with labeled fixtures.

## Run locally

Use Node.js 24 and npm. From the project directory run:

```sh
npm ci
npm run dev
```

Open http://localhost:3000 and select **Try guest preflight**. Inspect the academic rule on page 1, change the fictional percentage from 69 to 70, and enter 15 March 2027 at 16:59 IST as the fictional submission time. Rerun preflight and open the report. The original transcript is due at joining. Guest edits stay in memory and reset on reload. This slice needs no environment variables, database or model credentials.

## Verify

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm start
```

After building, run the desktop and mobile browser checks with `npx playwright install chromium` followed by `npm run test:e2e`. Alternatively use installed Google Chrome with `PLAYWRIGHT_CHANNEL=chrome npm run test:e2e`. The suite starts its own loopback server.

The rules and applicant facts pass through Zod before evaluation. The evaluator receives the stage explicitly and uses the timestamp supplied in facts. The fictional documents, expected rules and applicants live under `fixtures/`. The issuer makes final decisions in a real application.

See the [implementation plan](docs/implementation-plan.md), [architecture](docs/architecture.md) and [build evidence](codex-evidence/03-build.md).

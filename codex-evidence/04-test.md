# Foundation verification · 8 December 2026

Tested with Node 24.22.3, npm 11.19.1, Next.js 16.5.1, TypeScript 5.9.3 and Vitest 5.1.2.

| Check | Observed result |
| --- | --- |
| npm ci --offline --no-audit --no-fund | Restored dependencies from the lockfile and local npm cache. npm warns that ESLint 9 is deprecated. |
| npm run lint | Passed. |
| npm run typecheck | Route generation and strict TypeScript check passed. |
| npm test | 34 tests passed across fixture consistency, outcomes, operator boundaries and invalid inputs. |
| npm run build | Production build passed and prerendered the landing and sample pages. Turbopack originally failed to bind its local PostCSS worker port in this environment. Development and production scripts now select Next's Webpack mode. |
| Local browser smoke | Temporary Playwright script launched headless Chrome against next start on loopback. At 1440, 390 and 320 CSS pixels the skip link received first focus, sample navigation reached the joining-documents heading, neither route overflowed horizontally and no page errors were observed. |

The finite fact vocabulary and three synthetic applicant cases exercise the foundation only. Full accessibility evaluation, live extraction evaluations, account isolation and interactive preflight tests belong to subsequent slices.

## Guest preflight · 8 December 2026

Lint, typecheck and production build passed. Vitest passed 36 tests, including two new aggregation tests for blocker order, snapshot independence and stage. PLAYWRIGHT_CHANNEL=chrome npm run test:e2e passed both production guest journeys at 1440 × 900 and emulated 360 × 800. The tests opened source evidence using the keyboard, checked focus restoration, edited facts, confirmed stale-report suppression, reran and inspected the report, changed academic route and verified reset on reload. Physical devices and assistive technology were not tested.

## Landing page refinement · 8 December 2026

Lint, type checking, production build and 36 unit tests passed. All six Playwright checks passed in desktop and emulated mobile Chrome. The new tests exercise arrow-key selection, feature and footer navigation, horizontal reflow, and actual preview animation starts with normal and reduced-motion preferences.

After the footer redesign, lint, the production build with TypeScript checks, 36 unit tests and all six desktop/mobile Chrome end-to-end tests passed.

## Public PDF intake and account sessions · 9 December 2026

- `npm run lint`, `npm run typecheck`, `npm test` (38 tests) and `npm run build` passed.
- Ran `npm run db:migrate` against a fresh disposable loopback PostgreSQL cluster, then `AUTH_E2E=1 PLAYWRIGHT_CHANNEL=chrome npm run test:e2e` against the production build. All 14 desktop and emulated mobile checks passed. Both account journeys exercised registration, reload, sign-out, protected navigation, invalid password and sign-in. The test database was shut down afterward.
- The import journeys checked page order, content, source hash, reset on reload, image-only and mixed notices, a missing signature, malformed PDF data, excessive file size, timeout and retry. The first suite run found an ambiguous test locator matching both the import alert and the framework route announcer. Scoping the assertion to main content fixed the test.
- Browser coverage was limited to Chrome. These synthetic fixtures measure functional behavior. Extraction quality on real official notices, complex layouts and non-Latin text still needs evaluation.

## Requirement review · 9 December 2026

Lint, typecheck, production build and 51 Vitest tests passed. All 16 Playwright tests passed across desktop and emulated mobile Chrome against the production build and disposable migrated PostgreSQL database. The review journey confirmed the joining rule, corrected its citation to the wrong page, observed confirmation removal, replaced the PDF and added a missing clause. Integration tests used mocked Responses transport for structured output, refusal, incomplete/invalid output, input budgets and pinned-model caching.

Ran `npm test -- tests/evals --reporter=verbose --disableConsoleIntercept` against two original English synthetic notices held apart from the keyword implementation. The seven labeled clauses include an alternative, exception and document stages. Scoring used exact page and quote against labels. Local search retrieved five of seven labeled clauses (recall 5/7). Five of six suggestions were labeled requirements (precision 5/6), and all six citations matched their source pages. It missed the final-year qualification and one reference-letter requirement, and suggested an informational sentence about degree partnerships. All six proposals remained unresolved with zero automatic passes. These figures describe local retrieval on this small fixture set. Live model accuracy, authentic notice coverage, applicant false-pass rates and semantic interpretation quality remain unmeasured.

## Saved review workspaces · 9 December 2026

Generated and inspected the additive SQL for applications and source pages, then applied the migrations to disposable loopback PostgreSQL. Lint, typecheck, production build and 53 Vitest tests passed. The final production Playwright run passed all 18 tests across desktop and emulated mobile Chrome.

The new journey saved a confirmed proposal, signed out and back in, loaded the dashboard and restored the review history. It verified guest rejection, absence from another account's dashboard, denial of foreign reads, updates and deletion, expired database session rejection, a subsequent owner save, stale update/delete conflicts and confirmed deletion. Earlier runs exposed a reload racing client navigation, shared loopback auth rate limits, and a test fixture writing local wall time into a UTC session expiry column. The checks now wait for navigation, honor the advertised retry delay and set expiry explicitly in UTC. Hosted Neon migration and deployment were outside this test run.

### Inclusive landing page

Lint, typecheck, all 53 Vitest tests and the optimized production build passed. The bundled Playwright browser revision was unavailable. Using installed Chrome, all 16 desktop/mobile checks in landing.spec.ts, guest.spec.ts and import.spec.ts passed, including opening and closing the file guidance with Enter.

### Guest submission files

Lint, typecheck, all 53 Vitest tests and the production build passed. Running the guest Playwright spec against the production build with installed Chrome passed all four desktop/mobile cases. Checks read actual downloaded bytes, verified unresolved results and citations, disabled stale exports, and confirmed checklist updates and preserved email edits after a rerun.

### Saved applicant preflight

Lint, typecheck, the production build and 54 Vitest tests passed. Migrated a fresh disposable local PostgreSQL cluster. Both authenticated workspace Playwright journeys passed in Chrome at desktop and mobile viewports. Checks covered reloading answers, stale results after fact and rule edits, a stale write conflict, source-backed outcomes and foreign-account read/write rejection. The cluster was stopped after verification.

### Saved application exports

Lint, typecheck, the production build and all 55 Vitest tests passed. All six desktop/mobile guest and authenticated workspace Chrome journeys passed against disposable loopback PostgreSQL. The workspace checks read downloaded file contents, verified unresolved-first ordering and preserved email edits, rejected logged-out, expired-session and foreign-account requests, blocked stale exports after a review change, and downloaded the updated report after rerunning. Unit coverage included unreadable pages, source concerns, document stages and matched submission evidence.

### Pull-request CI rehearsal

From a fresh archive of tracked files, ran npm ci offline, lint, typecheck and Vitest (55 passed). Applied the migrations to a new local PostgreSQL cluster, built the production app and ran the entire Playwright suite with authenticated checks enabled, one worker and focused tests forbidden. All 22 passed. The cluster was stopped after verification. See the automation evidence for differences from the GitHub runner.

### Saved reviews dashboard

Lint, typecheck, production build and all 57 Vitest tests passed. Deadline tests cover exact boundaries, equivalent instants with different offsets, missing clauses and conflicting or unresolved dates. Both authenticated desktop/mobile Playwright journeys passed against disposable PostgreSQL, including the missing-run state, current failed/unresolved counts, stale results, direct preflight navigation and account isolation. The first browser run exposed an ambiguous filename locator after adding the preflight link. Matching the review link's exact accessible name fixed the test.

### Submission wording baseline · 10 December 2026

At 4fca316, lint, typecheck, all 58 Vitest tests and the production build passed. All 24 Playwright cases passed against disposable loopback PostgreSQL with installed Chrome, including the source-confirmed submission workflow at desktop and mobile widths.

### Local document preparation · 10 December 2026

Lint, typecheck, 58 Vitest tests, the production build and all 28 Playwright cases passed. Chrome exercised guest and authenticated preflight at desktop and mobile viewport sizes. The new journeys checked stage and source links, selected a synthetic file, reran preflight, read the downloaded checklist, removed the file, checked keyboard focus, reran and confirmed the name was gone. Reload cleared a fresh selection. The browser request URLs and bodies contained neither the fixture filename nor its content marker in plain text or base64. Mobile coverage used emulation. The disposable PostgreSQL cluster was stopped after verification.

### Riverbend PDF header · 11 December 2026

The production build and all 28 desktop and emulated-mobile Playwright cases passed with installed Chrome and disposable PostgreSQL. Guest and signed-in journeys selected a mislabeled file, downloaded its missing-header result, replaced it with a file starting with %PDF-, and downloaded the updated result. Both selection and removal were exercised across reruns. The database was stopped after the run. Following the browser run, the original sample fingerprint was also retained for older imports. Lint, typecheck and all 60 Vitest tests passed, including old-notice compatibility and confirmed-clause gating.

### Saved preflight correction links · 11 December 2026

Lint, typecheck, 61 Vitest tests, the production build and all 28 Playwright cases passed. The signed-in journey used Enter to reach the percentage input, corrected the synthetic answer, reran the check, observed PASS, and used Enter to focus a specific unresolved requirement in its editor. Chrome covered desktop and emulated mobile viewports against disposable local PostgreSQL. Unit tests covered conditional applicability, missing facts, negation, conjunction and unmatched evidence.

### Find document clauses before sign-in · 11 December 2026

Lint, typecheck, all 61 Vitest tests, the production build, and all 30 Playwright cases passed. The added browser journey used the keyboard to filter the Riverbend review, inspected the transcript quote and page link, confirmed its interpretation and restored the full list. On a mixed readable/image-only PDF it checked the empty document list and incomplete coverage, then added a matched clause for manual review. Chrome covered desktop and emulated mobile viewports. The disposable PostgreSQL cluster stopped after the suite.

### Source-confirmed document preparation · 11 December 2026

Lint, typecheck, the production build and 62 Vitest tests passed. In the first browser run the new desktop and mobile tests exposed an inserted space around the fi ligature in “certificate”. The importer now preserves PDF.js text-item spacing and explicit line endings. All 32 Playwright cases passed on rerun with disposable PostgreSQL and installed Chrome. Both desktop and emulated mobile exercised a custom PDF, saved wording confirmation, local file selection and a checklist download with the exact quote, filename and unresolved application check. Unit checks covered citation mismatch, editing and joining-stage applicability.

### Applicant review of selected files · 11 December 2026

Lint, typecheck, the production build, 62 Vitest tests and all 32 Playwright cases passed. Guest and signed-in tests at desktop and emulated mobile sizes recorded an issue, reran preflight, inspected the downloaded checklist, replaced the file under the same name and verified the assessment reset. They then recorded a completed manual check, removed the file and verified its review disappeared from subsequent downloads. The custom-notice test exported an applicant-checked certificate alongside an UNKNOWN automated result. The disposable database stopped after the run.

### Import-review checklist · 11 December 2026

Lint, typecheck, the production build, 63 Vitest checks and all 32 Playwright cases passed. A signed-out browser at desktop and emulated mobile sizes downloaded the reviewed Riverbend checklist and verified its filename, fingerprint, joining-stage quotation and page. Unit tests covered unconfirmed and corrected clauses, a wrong-page quote, unreadable pages and source concerns. The full suite exercised existing saved exports against disposable PostgreSQL.

### Checklist deadline and exception context · 11 December 2026

Lint, typecheck, production build, 64 Vitest tests and all 32 Playwright cases passed. A unit test exercised a timezone question, mismatched exception citation and confirmed deadline. The signed-out Riverbend download included its unconfirmed deadline despite the document filter. After adding assertions for the confirmed deadline in the signed-in download, both desktop and emulated-mobile workspace cases passed again against disposable local PostgreSQL.

### Import progression · 11 December 2026

Lint, typecheck, the production build, 64 Vitest tests and all 32 Playwright cases passed. Desktop and emulated-mobile Chrome checks verified that the review button precedes the first extracted page, partial imports allow review, image-only imports open the replacement picker, and a newly saved review links directly to preflight. The browser suite used disposable local PostgreSQL.

### Local file preparation during import · 11 December 2026

Lint, typecheck, production build, 64 Vitest tests and all 32 Playwright cases passed. Desktop and emulated-mobile Chrome exercised signed-out file selection after confirmation, local PDF header feedback, a manual issue, same-tab keyboard focus at the cited page, and downloaded checklist contents. Correcting and reconfirming the clause cleared the previous file selection. The disposable PostgreSQL cluster stopped after the full regression run.

# CivicLint

CivicLint helps applicants and the people supporting them trace application requirements to their source notice. This foundation includes a public landing page, a fictional two-page fellowship notice and a deterministic rule engine with labeled fixtures.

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

The [CivicLint CI workflow](.github/workflows/ci.yml) runs on pull requests and supports manual runs from GitHub Actions. It uses Node 24, installs the npm lockfile, applies the migrations to a disposable PostgreSQL 17 service, and exercises both guest and signed-in journeys against a production build. The job generates its own session secret and runs the extraction evaluations with synthetic fixtures.

The rules and applicant facts pass through Zod before evaluation. The evaluator receives the stage explicitly and uses the timestamp supplied in facts. The fictional documents, expected rules and applicants live under `fixtures/`. The issuer makes final decisions in a real application.

See the [implementation plan](docs/implementation-plan.md), [architecture](docs/architecture.md) and [build evidence](codex-evidence/03-build.md).

## Email accounts

Install dependencies with Node 24 and npm. Copy the three keys in `.env.example` into `.env.local`. Set DATABASE_URL to your development PostgreSQL connection string (a Neon pooled URL with SSL works), BETTER_AUTH_URL to the exact browser origin, and BETTER_AUTH_SECRET to a persistent random secret of at least 32 characters. Generate a secret locally with `openssl rand -base64 32`. Use HTTPS outside local development.

Review the SQL under `drizzle/`, then run `npm run db:migrate` against your development database and restart the app. Open **Account** to create an account, sign in, or sign out. Better Auth stores credentials and sessions in PostgreSQL. The guest sample remains accessible with accounts unconfigured. Signing in does not save guest sample edits.

To exercise the account browser suite, use a disposable, migrated database with the same three environment variables, set BETTER_AUTH_URL to http://127.0.0.1:41937, build the app and run `AUTH_E2E=1 npm run test:e2e`. The tests create synthetic accounts on that database.

## Import a public PDF

Choose **Import a notice** on the home page. Select or drop a text-based public PDF, or download the fictional Riverbend PDF on the import page and select it. Inspect each numbered page and compare the text with the original. The source fingerprint identifies the exact file bytes.

The browser reads the file locally. Opening another file or reloading clears the preview. Intake accepts files up to 8 MiB and 80 pages, with a 30-second time limit and a 500,000-character output budget including separators. Blank, image-only, and unreadable pages require manual review. Tables, reading order, images and text recognition errors may need review even when every page contains text. After import, select **Continue to requirements** above the extracted pages. Riverbend uses hand-labeled proposals. Other notices use a local keyword search. Open a citation, compare the interpretation with the surrounding page, and confirm or correct it. A correction resets confirmation and preserves the original in review history. You can add a missing clause manually. Imported reviews stay in memory until you explicitly save them. Guest preflight still uses its separate fictional application.

To find what paperwork a notice mentions, open **Import a notice**, select the public PDF, start clause review and choose **Documents only**. Read each quotation and follow its source page to check who needs the document, its format and its timing. Suggested timing and priority need review. Other clauses can contain exceptions, so turn the filter off to check the whole notice. Use **Add a missing document clause** to record a passage the search missed. This works before sign-in.

For a custom document clause, compare the quote, stage and priority with the notice, then choose **Confirm document wording**. Save the review and choose **Continue to applicant facts and preflight** to prepare the document and download the checklist after a run. The checklist includes the citation. Checking the actual document against those instructions remains a manual step.

Choose **Download notice checklist** during import review to keep a plain-text copy before signing in. It includes the PDF fingerprint, page quotations, confirmed application and joining items, clauses awaiting review, and source coverage warnings. The browser generates the file from your current review. For applicant-specific results, run preflight. Both the notice checklist and the saved application checklist also include recorded deadline and exception clauses with their original wording, page, review status and any unresolved interpretation. Check the wording to see which items apply to you.

To prepare a file without an account, confirm its clause and expand **Prepare documents in this tab**. Select the file, record your manual review, and choose **Download notice checklist**. Filenames and manual reviews stay in this tab until downloaded. Editing a document clause clears its file selection. Replacing the notice or reloading clears all selections.

## Save and resume a review

With accounts configured and the development database migrated, open **Import a notice**, start the requirement review and choose **Save review**. If you started as a guest, use the sign-in link in a new tab and return to the original tab. Saving sends the filename, extracted public source pages, source fingerprint, review proposals and revision history to your account. The original PDF stays on your device.

Open **Account → Saved reviews** after signing back in. Each dashboard card shows the reviewed application cutoff when available and the latest preflight status. A stale run prompts a rerun. Current runs show failed and unresolved mandatory check counts. Choose a notice, follow a citation, make an edit and select **Save changes**. If another tab saved first, open the latest saved review before editing again. **Delete review** asks for confirmation and removes the workspace and its stored source pages.

Apply the reviewed migrations through `npm run db:migrate` using your development database's direct connection (`DATABASE_URL_UNPOOLED`). Migration 0002 adds the latest preflight snapshot to a saved review. Existing reviews start with no saved answers or run.

Open **Applicant facts and preflight** from a saved review. Confirm the relevant requirements in the review first and save those changes. The form asks for facts used by confirmed application-stage rules. Leave unknown answers blank. Choose **Save facts and run preflight** to store your self-reported answers, rule outcomes, citations, evaluation time and engine version in your account. Later review edits mark earlier results stale. Saving another run replaces the previous snapshot. Deleting the review deletes its saved answers and results. Document selections stay local to the preflight page.

### Export the guest preflight

Open **Try guest preflight** and scroll to **Take your results with you**. The plain-text report includes the current sample run, outstanding checks, source pages and quotes. The separate checklist records what the fictional applicant reported for joining. Edit and download the email draft locally. Its recipient starts blank because the sample notice gives no address. Changing applicant facts requires a rerun before downloading again. Email edits survive a rerun and reset on reload.

### Export a saved application

Open **Applicant facts and preflight**, save a run, then choose a file under **Download your application files**. The readiness report lists failed and unresolved checks first with page citations and source coverage warnings. The checklist groups confirmed documents by application or joining stage and lists proposed document rules separately for review. Check the cited submission instructions before entering a recipient in the email draft. Draft edits stay in the tab and reset on reload or rerun.

Each download requires the owner's current session and the matching saved revision. If another tab changes the review, reopen the latest preflight and rerun it as needed. These exports use the existing migration 0002.

### Review submission wording

When a submission clause matches its cited page, choose **Confirm submission wording** to keep the original instructions alongside the editable email draft. Check the category and stage before confirming. The application report retains the quotation and leaves compliance unresolved for manual checking. Editing the clause clears its confirmation. Instructions due at joining are labeled separately, and the draft recipient stays blank until you enter it.

### Prepare documents locally

On the guest or saved preflight page, choose a file beside a confirmed document requirement. Open its source citation to check what the issuer asks for at application or joining. For the revised Riverbend joining clause, CivicLint reads the first five bytes locally and reports whether the PDF header is present. Other formats require manual review. The filename and result appear in the downloaded checklist. A matching header cannot establish readability, contents or authenticity. Choosing a file leaves your self-reported answers and eligibility results unchanged.

Selections survive a preflight rerun and clear when you leave or reload the page. The checklist you download includes selected filenames, so review it before sharing. Use **Remove file** to omit a name from subsequent downloads. Document contents and authenticity require manual review.

After selecting a file, use **Your manual review** to record that you checked it against the notice or found an issue. The downloaded checklist labels this as your assessment. It survives a preflight rerun in the same tab. Replacing or removing the file, leaving the page, or reloading clears the assessment. File format checks and eligibility outcomes are evaluated separately.

### Resolve a saved preflight check

Follow the link beneath a failed or unresolved check. **Enter** takes you to a missing answer. **Review** takes you to a recorded answer or the cited requirement in the review editor. Correct an inaccurate answer or review the source, save your changes and rerun preflight to see the updated outcome.

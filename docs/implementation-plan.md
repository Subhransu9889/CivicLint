# CivicLint implementation plan

Proposed for owner review on 8 December 2026. [AGENTS.md](../AGENTS.md) governs scope. The milestone order expresses dependencies. The workshop date is unknown, so the one-month challenge has no assigned calendar deadline here.

## Build sequence

| Milestone | Work in reviewable increments | Evidence required to exit |
| --- | --- | --- |
| 1. Foundation | Establish the project Git boundary before the first commit. Inspect Node/npm compatibility, scaffold one Next.js App Router project with strict TypeScript and an npm lockfile. Add semantic tokens, an accessible landing page, an original paginated fictional notice, hand-labeled rules and synthetic applicant fixtures. Implement Zod contracts and the pure rule evaluator. | Clean install, lint, typecheck, unit tests and production build. Review fixture clauses beside expected outcomes, including exact boundaries and missing facts. |
| 2. Guest preflight | Use the same domain contracts to connect sample entry, requirements, evidence, relevant facts, document states, preflight, fixes and report preview. Start with in-memory React state and disclose reset on reload. | Playwright completes the guest journey below on desktop and mobile without credentials. Keyboard review reaches the evidence and returns focus to the originating rule. |
| 3. Public PDF intake | Accept a user-selected public text PDF. Validate limits and file signature, parse pages in a bounded worker, preserve page order, hash the source, and show partial coverage and retry states. Establish fixture tests before connecting extraction. | Good, malformed, oversized and image-only fixtures exercise recovery. Partial parses cannot yield full readiness. |
| 4. Requirement compilation | Implement server-only Responses API adapter behind mocked tests. Validate structured output, verify citations and expose explicit review and correction. Exercise stage, alternatives and exception handling. Enable live extraction only with approved spend and enforced quotas. | Evidence and failure-path tests pass. Record held-out corpus results, errors and review decisions before enabling for users. Keep public access to costly calls disabled until access controls and shared limits are tested. |
| 5. Saved workspaces | Generate Better Auth schema for the installed adapter, review Drizzle migrations in isolated Neon databases, integrate sessions, then owner-scoped repositories. Add dashboard, save/resume, settings and deletion. Connect authenticated import to prior services. | Sign in, save, sign out, resume and delete. Integration tests reject foreign IDs and expired sessions across reads, writes and exports. Concurrent edits leave old runs stale. |
| 6. Export and release | Export report and checklist, supply editable email draft, finish accessibility checks, CI and setup/privacy docs. Release only with owner-selected license and publishing authorization. | Demonstrate guest and authenticated paths, reproduce from clean checkout and record actual release reference and smoke results. |

**Owner review:** milestone 1 approved as a single slice on 8 December 2026. Milestone 2 is the first end-to-end product demonstration. It must pass before work on live extraction, accounts or persistence begins.

## MVP acceptance

| Capability | Observable acceptance check |
| --- | --- |
| Entry and import | A visitor opens a clearly fictional sample without login. An authenticated applicant can select or drop a public PDF, see supported limits and page coverage, and recover from a rejected file without losing their workspace. |
| Evidence and review | For eligibility, documents, deadlines, exceptions and submission instructions, each extracted item opens its notice version, page and original quote. Wrong-page quotes, contradictory clauses and unsupported logic require review. A correction retains the original, reviewer provenance and the revised interpretation. |
| Profile and rules | Only applicable or potentially applicable facts are requested, with units, rationale and an unknown option. Repeating a run on identical inputs and reference time gives identical outcomes. A missing timezone, conversion or qualifying fact cannot silently satisfy a mandatory check. |
| Documents | Required, optional and conditional items show the relevant stage. Track applicant declaration, local attachment and each supported check separately. Demonstrate one local format check against an explicit notice constraint and an unsupported check that stays unresolved. Verify private file bytes stay in the browser. |
| Preflight | With labeled fixtures, show a known failure, a missing answer and an inapplicable condition. Open the cited requirement from a blocker, fix a fact, mark the previous result stale and rerun. A ready result requires complete source coverage, resolved mandatory checks and reviewed exceptions. Explain progress in checks and show the authority's decision role. |
| Submission | Export the current run with rule outcomes, sources, unresolved items, and attachment checklist. Preserve official channel and timing. Email text is editable, missing recipients remain blank and exporting never sends an application. |
| Accounts | Sign-up, sign-in and sign-out work. Returning owners see saved facts, deadlines and unresolved checks. Direct requests using a second user's IDs or expired sessions fail. Deletion removes persisted private workspace data. Only configured OAuth and email flows are visible. |
| Usability | At mobile width and desktop, a keyboard user completes the sample, inspects evidence and reruns checks. Review focus, labels, zoom/reflow, screen-reader announcements, contrast, reduced motion and long quotes against WCAG 2.2 AA. Test empty, loading, error and stale states. |
| Reproduction | Document npm dev, build, lint, typecheck, test, test:e2e, db:generate and db:migrate scripts as they become available. CI uses npm ci, mocked providers and least privilege. A clean install and reviewed migrations reproduce the tested release. Include README, .env.example, public source, evidence pack and demo URL or tagged runnable release. |

## Assumptions, dependencies and risks

- A text-based English notice and fictional applicant are sufficient for the first demonstration. OCR, multilingual explanations, Notice Watch, form assistance and richer document analysis follow MVP acceptance.
- Document review can take applicant time. Start with side-by-side evidence and explicit questions. Observe a student using the guest prototype before expanding the profile.
- Public notices can omit context or mix selection and joining requirements. Label stage, source gaps and alternative routes in fixtures. Reserve a held-out set before tuning extraction. Measure rule precision/recall, citation accuracy, false-pass rate and unresolved cases with denominators, model/version and failure examples. Propose release thresholds against the labeled corpus before live evaluation. Any known mandatory false pass blocks release until fixed or routed to review.
- Version compatibility and hosted execution limits need measurement. At each integration check installed packages and official documentation, test parser worker packaging and transactional database operations, and record the tested versions. Choose upload, time, page and token limits using fixtures and deployment measurements.
- External dependencies arrive by milestone: PDF.js for intake, approved OpenAI credentials/model/budget for live extraction, separate Neon development and test databases and Better Auth secrets for accounts, optional Google/Resend credentials for configured flows, GitHub and Vercel access for release. The guest slice requires none of these service credentials.
- Owner decisions still open include the project Git boundary, workshop date, fixture redistribution rights for external material, live evaluation budget and release license. Use original fixtures immediately. Approval to build does not authorize paid calls or publication.

See the [architecture](architecture.md) and [Understand evidence](../codex-evidence/01-understand.md).

## Milestone 2 review

Guest preflight was implemented and tested on 8 December 2026. The [test evidence](../codex-evidence/04-test.md) records the guest journey and remaining coverage limits. Public PDF intake is the next implementation slice.

## Public PDF intake · 9 December 2026

The public import route uses a fresh local PDF.js module worker for each selected file. A byte-size and signature check precedes full-file reading. The worker reads one page at a time, and the client counts streamed text against an output budget before retaining it. Replacement, navigation away and timeout cancel the active read. The initial limits (8 MiB, 80 pages, 500,000 output characters and 30 seconds) are conservative product defaults. Browser memory use during decompression still depends on PDF.js and the document.

Keep the page numbers, source SHA-256 and page issues with the text as inputs for the next milestone. A page containing text may also contain an image or an unreadable table. The preview therefore reports the number of pages with text and leaves eligibility unevaluated. Requirement compilation with mocked model responses and page-specific quote verification is the next slice.

## Requirement compilation and review · 9 December 2026

The import page supports local English keyword suggestions for arbitrary notices and a curated review for the exact Riverbend PDF hash. Generic suggestions begin with provisional category, mandatory severity, application stage and unsupported logic. A reviewer can change these fields, correct evidence, specify a supported interpretation or add a missed clause. Local history records the initial proposal and subsequent revisions. Evidence comparison uses the cited page, original file hash, Unicode NFC and whitespace normalization. A text match does not establish that the interpretation covers surrounding clauses. Only supported, matched rules offer confirmation. The imported review does not yet power a saved application.

The internal server-only adapter uses the Responses endpoint, a strict JSON Schema derived from the domain grammar, and independent Zod validation before accepting proposals. It bounds input, output tokens and time, makes one request per uncached invocation, and records the returned model. A bounded per-process cache covers pinned model snapshots and includes the notice bytes' hash, serialized page-input digest, compiler version and schema version. Browser review uses zero provider calls. Public live compilation still needs shared quotas, account enforcement, a representative evaluation and approved spend. The transport follows the [Responses API](https://developers.openai.com/api/reference/resources/responses/methods/create) and [Structured Outputs guide](https://developers.openai.com/api/docs/guides/structured-outputs).

## Saved notice review · 9 December 2026

An application stores one private reviewed notice version, the review snapshot and a revision counter. Its immutable numbered source pages are scoped to that application. A single JSONB snapshot preserves the compiler/schema versions, original rule proposals, corrections, confirmations and unresolved questions as edited together. This slice deliberately avoids a shared cross-account source cache. The import route only transmits the notice when a signed-in reviewer chooses Save. An owner-scoped index supports the dashboard without loading source text.

Creation inserts the application and pages in one transaction. Subsequent saves validate rules against the stored source, preserve earlier history and update the expected revision atomically. Delete checks the revision and cascades to source pages. The server obtains ownership from Better Auth for every workspace operation. The next slice can attach confirmed applicant facts and revision-bound preflight runs to the application ID. Source text supplied by the importer is not an independently authenticated copy of an issuer's document.

### Public landing page

Describe the notice review workflow for applicants and people helping them. Use the fictional fellowship for interactive preflight examples. Keep custom PDF review and sample preflight as separate entry points so visitors can tell which checks they can run.

### Guest submission files

Deliver the export milestone first for the existing guest preflight. Build both plain-text documents from its evaluated snapshot and preserve edits to the separate email draft across reruns. The sample only specifies a submission time, so the draft asks for the official channel. Saved workspaces will need revision-bound applicant facts and runs before they can offer equivalent exports.

### Preflight on a saved review

The facts form runs against an explicitly saved application revision. Store only its latest applicant-confirmed answers and evaluated results together, using an owner-scoped revision check on the write. This keeps retry and concurrent edit behavior consistent with review saves. The engine revision and workspace revision identify stale results. Joining-stage rules do not collect application-stage facts. Showing per-rule outcomes avoids an overall readiness claim when source coverage remains uncertain.

### Saved application exports

Generate reports and checklists from one owner-scoped read of the latest review and evaluated snapshot. Pin each download to the revision displayed in the browser. Keep submission instructions verbatim and the editable recipient blank so a contact address is never inferred from unrelated text. Check the owner and revision again when downloading an edited email, while keeping the edits in the browser.

### Pull-request CI

Run the existing quality gates and full browser suite in one read-only GitHub Actions job so the tests exercise the same build and migrated disposable database. Use a single browser worker to avoid synthetic account journeys competing for the same loopback auth rate limit. Use the locked Playwright dependency to install Chromium for Linux.

### Saved reviews dashboard

Read summary fields in a single owner-scoped query. Use a cutoff only when all recorded application deadline clauses identify the same mandatory, confirmed, directly supported instant. Show the recorded offset, compare the exact boundary at request time, and direct applicants to the review when deadlines need interpretation. Show mandatory outcome counts only for the current workspace revision, notice and engine.

### Submission wording review

Keep human confirmation of a source passage separate from confirmation of executable rule logic. Only a matched submission clause with unsupported logic can receive the source-only review state. Reuse the existing revision history, recheck citations on save and show the stage with each instruction. For the applicable stage, compliance remains unknown until a supported check exists.

### Local document preparation

Keep one filename per matched, confirmed document rule in client component state. The picker releases the file immediately. A saved rerun refreshes server data and remounts the revision-specific facts form while preserving the surrounding preparation state. Append the local selection summary in the browser after a successful owner- and revision-checked checklist download. Filenames never enter the saved review, facts, run or export request.

### Riverbend PDF copy check

Riverbend v2 adds a PDF transcript copy at joining. Enable the local header check only for its confirmed, page-matched joining clause. Prior versions and other notices retain manual format review. Read five bytes per selection and keep the result in browser state alongside the filename. Eligibility continues to use confirmed applicant facts.

### Fixing saved preflight blockers

Derive correction links from the current evaluated rule and saved facts. For conditional rules, take applicants to an unknown condition or the applicable consequence. For grouped rules, link the fields contributing to the outcome. Unmatched citations and rules awaiting interpretation lead to the individual requirement editor. Editing an answer hides the old results until rerun. These links require no changes to stored runs.

### Document clauses during notice review

Filter the existing requirement editors by the current document category. Keep citation checks, updates and source coverage warnings in the same review. Label proposed timing and priority explicitly. A reviewer can add a document passage under the filter without assigning executable logic. The filter is local to the open review and does not affect saving or preflight.

### Manual document checks

A reviewer can confirm a matched document quotation after checking its stage, priority and conditions. Reuse the existing source-confirmed state and revision history. The stage checklist includes the quotation and a manual-check reminder. An application-stage item remains unresolved even when the applicant selects a local file. Editing the clause clears confirmation.

### Applicant review of a selected file

Attach the applicant's manual review to the current local file selection and requirement. Keep it in the browser, export it as applicant-reported, and clear it on replacement or removal. A pending PDF header read can update only the format result for its own selection. Preflight continues to evaluate the saved facts and confirmed rules independently.

### Checklist from an imported notice

Generate a plain-text checklist from the current in-memory import review before sign-in or preflight. Reuse the stage grouping and coverage warnings from saved exports. Retain unconfirmed clauses for review, explicitly flag citation mismatches, and identify the PDF by fingerprint. Saved workspace exports continue to require a current run and an owner-scoped server read.

### Deadline and exception context in checklists

Include each recorded deadline and exception once after the document groups in import and saved-workspace checklists. Preserve the quotation and cited page, carry forward unresolved interpretation questions, and mark citation mismatches. Only confirmed, matched clauses receive a confirmed stage label. A notice-wide deadline can have narrower applicability, so the export makes no inferred association with individual documents.

### Next action after importing

Put the requirement review before the page-by-page preview so the length of a notice cannot bury the next action. A readable or partially readable import offers Continue to requirements. An entirely unreadable import offers a replacement picker. A successfully saved import links directly to applicant facts and preflight while its review is current.

### Local preparation during import

Expose the existing local document picker once the imported review has a matched, confirmed document clause. Use same-page citations to retain the unsaved import. Append local preparation only to the browser download. Clear the affected selection on clause edits, including corrections later reverted to identical wording.

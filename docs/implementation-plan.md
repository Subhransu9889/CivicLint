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

# CivicLint architecture proposal

## Execution boundaries

One Next.js App Router application serves the landing page, guest sample and private workspaces. Server Components read through services directly. Route Handlers and Server Actions validate input, check session and resource ownership for private operations, call a service and return typed results. Keep adapters for auth, storage and model calls server-only. Strict TypeScript and shared Zod schemas define each boundary.

| Module | Input → output | Responsibility |
| --- | --- | --- |
| document-parser | Public PDF → version hash, numbered pages and coverage warnings | PDF.js extracts text while preserving the original evidence. Bound bytes, pages, decompression and execution time. Disable embedded scripts. Start with file selection to avoid remote fetch risks. |
| requirement-compiler | Public page text → candidate requirements | Send only notice content to OpenAI Responses with a constrained schema, no tools and no applicant data. Validate allowlisted fields, types, depth and size. Handle timeout, refusal and incomplete output with bounded retries. |
| evidence-verifier | Candidate + source pages → evidence and review state | Match normalized quotes on the stated page, retain verbatim text, expose coverage and conflicts. Require explicit semantic review before evaluating a new interpretation. Scope applicant corrections to their workspace. |
| rule-engine | Reviewed rule + typed facts + explicit time context → outcome and reason | Pure module with no network, database, clock reads or model calls. Reject unrecognized expressions. |
| preflight-engine | Rule outcomes + document checks + coverage + input revision → blockers and next actions | Separate eligibility, attachment presence, applicant confirmation and checks performed. Link each fix to its source. |
| server/services and repositories | Authorized command → persisted revision or report | Derive owner from session, parameterize queries, keep writes atomic and export the applicable run. Reuse domain modules in guest and saved flows. |

## Rule contract

Store stable rule ID, notice version, category, severity, application stage, typed logic or unsupported reason, exceptions, review state, evidence page and quote. Record schema, parser, compiler and model versions. Cache compilations using public content hash and versioned processing inputs. Preserve the original extraction when a reviewer corrects logic or evidence.

Use a discriminated union for equals, in, gte, lte, between, exists, before, all, any, not and if_then. Proposed boundaries are inclusive for numeric limits and between, strict for before. Preserve units. Distinguish confirmed absence from an unanswered existence question. Missing reference dates, conversion formulas or timezones yield UNKNOWN whenever evaluation depends on them.

| Composition | Expected behavior |
| --- | --- |
| all / any | Ignore inapplicable children when others apply. ALL fails on any failure, ANY passes on any pass. Otherwise propagate an unknown before resolving the remaining definite values. All-inapplicable groups return NOT_APPLICABLE. Reject empty groups at validation. |
| not | Swap PASS and FAIL. Preserve UNKNOWN and NOT_APPLICABLE. |
| if_then | A verified false condition returns NOT_APPLICABLE, an unknown condition returns UNKNOWN, and a true condition evaluates the consequence. An inapplicable condition leaves the conditional inapplicable. |

## Storage and privacy

Neon PostgreSQL holds opportunities → notice_versions → source_pages and requirements → rule_evidence. Use version-scoped unique rule and page keys and foreign keys ensuring citations belong to the same source version. Each owned application points to a notice version and holds typed applicant_facts, document_metadata and validation_runs → validation_results. Index owner/application and version/rule lookups. Generate Better Auth tables with tooling for the installed Drizzle adapter and review migration SQL before applying to a separate test database.

A transaction changes facts, document status, reviewed rules or notice version and advances the application revision. Bind each run to that revision, notice, rules, engine version and evaluation time. A run finishing after a concurrent edit may be retained as historical. Only a matching revision may be displayed or exported as current.

Public notice parsing and private attachments use separate inputs. Keep private files in memory by default and disclose their lifetime. Persist only necessary facts and document metadata for saved workspaces. Authorize deletion, downloads and exports on the server. Sanitize filenames, URLs and quotes. Enforce trusted origins, secure session cookies, CSRF defenses and per-user/IP limits for expensive calls. Redact logs. Store credentials in server environment variables, use placeholders in public examples, and mock providers in CI.

## Interface

Use Tailwind tokens for the forest, emerald, mint, canvas, ink and border colors in AGENTS.md. Use Geist for body copy and Geist Mono for rule references. Build with shadcn/ui, Lucide, restrained Motion, consistent 4/8 px spacing and 8–12 px radii. Validate contrast on rendered pairs. Start forms with React Hook Form and Zod. Introduce TanStack Query for client-managed server state when needed. Keep guest state in React.

The primary preflight view starts with the blocking check, its reason, its cited clause and an action that resolves it. Desktop pairs requirements with the original page. Mobile opens a labeled evidence drawer and restores focus on dismissal. Use text and icons for outcomes and announce rerun results. Show a dashboard empty state, honest import progress, relevant profile questions, staged document checklist and editable submission draft. Keep the sample entry visible from the landing page.

## Foundation implementation decisions

The initial sample is a paginated JSON source rendered as semantic HTML. This keeps clause labels auditable before PDF ingestion exists. Supported facts cover academic route, aggregate percentage, submission instant and self-reported transcript presence. Unsupported qualifications require review. Logic accepts four levels of composition with at most eight children per group.

Local development and production builds use the Next.js Webpack option after Turbopack's PostCSS worker failed to bind a local port in the development sandbox. The resulting routes are statically prerendered and use self-hosted fonts.

## Guest preflight

The guest page uses React Hook Form for editable inputs and keeps a separate immutable-by-convention run snapshot in component state. Any edit marks the last results stale and hides the report until a validated rerun succeeds. The sample uses its explicit IST cutoff for date input, omits irrelevant undergraduate percentages on the graduate route, and records transcript presence as a declaration for joining. Every report is scoped to the application-stage clauses of the curated two-page fixture. No applicant data is sent to an API or written to browser storage.

The landing page keeps the hero and footer server-rendered. A small client-side feature picker uses native radio controls and Motion's mini bundle. The preview stays readable throughout the transition. Reduced-motion preferences disable both the paper entrance and preview movement.

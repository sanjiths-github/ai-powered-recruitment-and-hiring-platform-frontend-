# RemoteSaaS Jobs module — Phase 3 report

Delivered locally on November 25, 2026. Open `http://localhost:3000/recruiter/jobs` after signing in. The existing brand, black sidebar, lime accents, Company module, authentication and dashboard scrollbar behavior are preserved.

## Pages and architecture

| Route                            | Delivered behavior                                                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `/recruiter/jobs`                | Real statistics/counts, company search, advanced filters, sorting, server pagination, list/grid and bulk actions   |
| `/recruiter/jobs/new`            | Manual/AI choices, seven form sections, confirmed company defaults, incomplete drafts and local preview            |
| `/recruiter/jobs/:jobId`         | Actual details, application/match/shortlist/interview statistics, lifecycle history and authorized actions         |
| `/recruiter/jobs/:jobId/edit`    | Shared editor for drafts/paused jobs; pause-before-edit explanation for published jobs                             |
| `/recruiter/jobs/:jobId/preview` | Saved candidate-facing preview, hidden-salary handling and management actions; no candidate application is created |

Header, empty state, recruiter dashboard and Company job links now open the implemented routes. Company recent postings reuse the Jobs action component.

```text
app/recruiter/(workspace)/jobs/
  page.tsx, loading.tsx, error.tsx, new/page.tsx
  [jobId]/page.tsx, edit/page.tsx, preview/page.tsx
features/recruiter/jobs/
  jobs-dashboard.tsx, job-details.tsx
  components/
    overview/   Statistics and header search
    table/      TanStack Table v8 selection, rows and status badges
    grid/       Same query records rendered as cards
    filters/    Advanced filter dialog
    forms/      Editor, section renderer and screening builder
    skills/     Debounced taxonomy selector and expanded tags
    ai/         Async generation, review and explicit apply
    details/    Shared vacancy preview content
    dialogs/    Permission-aware job actions and confirmations
  hooks/, services/, schemas/, constants/, types/, utils/
app/jobs.css
backend/src/modules/jobs/
  job-management.routes.ts, job-management.service.ts
  job-write.service.ts, job-details.schema.ts, job-policy.ts
  Existing routes, repository, schema and search service retained
backend/src/workers/job-matching.worker.ts
```

Route components stay lightweight. Existing API/session/Query/Socket providers, Radix primitives, buttons, private company images and schema-driven fields are reused. TanStack Table is pinned to compatible v8 and isolated from React compiler memoization because its row API is mutable.

## Listings, filters and bulk operations

Search runs in PostgreSQL across titles, descriptions, summaries, categories, departments, skill names/aliases, employment/work mode and configured office locations. Inputs debounce for 300–350ms. No full company job dataset is downloaded for browser searching. Query parameters preserve search/filter/sort/page; list/grid share cached records. Only the preferred view is persisted locally.

Filters cover actual statuses, category, required/preferred skills, any/all matching, employment/work mode, experience level, office, eligible country, salary currency/period/range, publication/deadline dates, applicant counts and authorized job owner. Salary filters require currency and payment period. Latest published is the default with unpublished records last; creation time and unique ID provide stable secondary ordering. Other supported sorts include oldest publication, recent creation/update, title, applicants and deadline. Filtered match-count sorting is not offered without an accurate supporting endpoint.

Pagination supports 5/10/20/50 rows, server totals and page clamping. Tabs count the company search/filter dataset without the selected status; statistics cover the whole company. Totals include archived jobs consistently with Company/recruiter totals. Active means published, unexpired and currently verified company; closed/expired/archived remain distinct. Published jobs with revoked company verification are labeled restricted.

Bulk status changes use the canonical individual endpoint with concurrency capped at three. Only actions valid for every selected row are enabled. Each operation is independently authorized and confirmed; partial failures retain selection and show per-job errors rather than claiming complete success.

## Manual editor, defaults and draft management

Seven sections cover basic information, descriptions, skills/qualifications, employment/location, salary/benefits, application requirements and preview/publication. Fields include department/vacancies/reference; experience ranges; structured responsibilities/qualifications; education/certifications/portfolio; contract/joining/notice/hours/days; offices/time zones/overlap; authorization/visa/relocation; salary and confirmed benefits; internal application instructions and screening questions.

Categories and approved skill IDs come from the backend taxonomy. Skills support aliases, grouping, removal and separate required/preferred relationships; duplicates are rejected. Company technologies remain suggestions. Benefits start unselected. Confirmed company work arrangements/geography/hiring defaults may prefill fields, with vacancy-specific overrides. Job edits do not update the company profile. Remote roles do not require physical offices; hybrid/on-site publication requires an existing company office.

The backend publishes draft/publication field contracts. Shared Zod-based client validation consumes those constraints and adds deterministic publication checks. Every write is independently validated server-side. Structured text and Markdown source are escaped; raw HTML is never executed. Salary is never invented or converted and stays hidden in candidate-facing preview when undisclosed.

Screening questions support six existing types, choices, ordering, required flags and removal. Server validation enforces choices and identifiers. A required portfolio is supported through optional validated `portfolioUrl` in the internal application API and preserved in the application snapshot. Answers never cause automatic hiring/rejection.

Draft saves use a stable client-generated UUID via `PUT /recruiters/jobs/drafts/:id`, so retries update one record. A title and active category are required; description, skills and deadline may remain incomplete. Last-saved time is backend-confirmed; autosave is not claimed. The existing nonnullable deadline uses an epoch sentinel plus server-owned `applicationDeadlineUnset` for missing draft deadlines; the editor/preview shows **Not set**, never a fictitious real date.

Publication/resume transactionally checks email, membership, recruiter approval, company verification, full requirements, salary/geography, future deadline, office ownership and subscription allowance. The actual plan policy is a concurrent active-vacancy limit. Drafts/duplication consume no separate posting credit; resume preserves the original publication timestamp. Negative limits mean unlimited, with safe UI progress handling.

Published jobs must be paused before editing. Closing/archiving preserves applications and immutable snapshots. Duplication creates a new draft with copied requirements and renewed screening IDs; it excludes applications, matches, conversations, interviews, publication/history counters and requires deadline review. Permanent deletion is not invented. New changes populate `JobStatusHistory`; older history is not fabricated. Expiration uses the zero UUID as a documented system actor.

## AI features and candidate matching

All inference uses authorized `POST /ai/tasks` and owner-scoped `GET /ai/tasks/:taskId`:

| Task                    | Behavior                                                                                                      |
| ----------------------- | ------------------------------------------------------------------------------------------------------------- |
| `JOB_DESCRIPTION`       | Editable title/description, evidence-validated skills, optional normalized recommendations and missing fields |
| `SKILL_EXTRACTION`      | Explicitly mentioned skills only, exact evidence and existing taxonomy/alias validation                       |
| `JOB_SKILL_SUGGESTIONS` | Optional recommendations, with unresolved names clearly blocked from becoming tags                            |
| `JOB_IMPROVEMENT`       | Professional clarity/grammar suggestions preserving supplied facts                                            |
| `JOB_SCREENING`         | Editable questions for unsaved requirements, structured validation and protected-characteristic rejection     |

Review supports tone/length, source text, original/generated comparison, editing, regeneration, selected/all-valid application and discard. Applying requires confirmation and only changes the local form; saving/publication is separate. Recommendations become preferred skills only through explicit approval. Question limits are not silently exceeded. Real task states are PENDING/RUNNING/COMPLETED/FAILED; no fake progress or cancellation/refund is shown. Manual editing remains available on inference/validation failure.

The browser is provider-independent and receives no model credentials. Existing Ollama/provider abstraction remains in use; no cloud adapter was assumed to exist or added. Optional quality review, custom skill requests and AI cancellation have no supported contract and are not simulated.

Publication/resume upserts a durable revisioned `JobMatchingTask`. The worker leases tasks, calls the existing deterministic matcher, and completes/fails only the current revision. It rechecks the requesting account’s current permissions; stale job snapshots cannot overwrite current scores. Processing is capped at 500 discoverable candidates with overlapping skills, not advertised as exhaustive search. Stored counts use unique candidate/job records, score threshold 60 and current candidate privacy. Jobs pages do not load private candidate profiles. Deterministic matching has no separate fictional AI quota.

AI reservations remain transactional and respect actual company allowance/reset values, including unlimited plans. Search, sorting, filters, preview and stored-match reads consume no AI credits. The updated local worker was started; fresh sessions run `npm.cmd run worker` in `backend` alongside the dev servers.

## APIs, database and realtime

| API                                                | Purpose                                                       |
| -------------------------------------------------- | ------------------------------------------------------------- |
| `GET /recruiters/jobs`                             | Company-authorized listing/statistics/filter/sort/pagination  |
| `GET /recruiters/jobs/context/:companyId`          | Current publication permissions, active-job and AI allowances |
| `GET /recruiters/jobs/form/:companyId`             | Server-owned input contracts                                  |
| `PUT /recruiters/jobs/drafts/:jobId`               | Idempotent incomplete draft/paused-job persistence            |
| `GET /recruiters/jobs/:jobId`                      | Private details/statistics/status history/matching state      |
| `POST /recruiters/jobs/:jobId/duplicate`           | Requirements-only new draft                                   |
| `POST /recruiters/jobs/:jobId/recalculate-matches` | Authorized deterministic queue request                        |
| `PATCH /jobs/:jobId/status`                        | Canonical publication/pause/resume/close/archive policy       |
| `POST /jobs`, `PUT /jobs/:jobId`                   | Existing full-job write routes retained                       |
| `GET /skills`, `/categories`                       | Shared taxonomies                                             |
| `GET /companies/:companyId/profile`, `/catalogue`  | Confirmed defaults, technologies, offices and benefits        |
| `POST /ai/tasks`, `GET /ai/tasks/:taskId`          | Named queued inference and task status                        |

Paths use `/api/v1`. Additive migration `202611250003_jobs_management` adds status history and matching tasks related to the existing Job model. Validated vacancy fields reuse `Job.details`. No database reset, duplicate Job table or migration rewrite occurred. Migration applied locally and in isolated PostgreSQL schemas. Generated Swagger now describes **137 total application operations**, including management query/body schemas.

The existing single Socket.IO connection handles job creation/update/status, matching queued/completed/failed, subscription usage, application and AI updates. Events/mutations invalidate account/company Jobs, Company and recruiter queries; reconnect revalidates them. Lists/context retain a 60-second REST fallback and saved details 30 seconds. No per-card socket is created.

## Actual verification results

| Check                                       | Result                                                                             |
| ------------------------------------------- | ---------------------------------------------------------------------------------- |
| Frontend lint, TypeScript, production build | Passed; five Jobs routes generated                                                 |
| Frontend tests                              | 29 passed                                                                          |
| Backend lint, TypeScript, production build  | Passed                                                                             |
| Backend unit tests                          | 9 passed                                                                           |
| PostgreSQL integration tests                | 45 passed                                                                          |
| Backend end-to-end tests                    | 1 passed                                                                           |
| Live `npm.cmd run ai:check`                 | Model healthy; React/Node.js extraction passed                                     |
| Live `npx.cmd tsx scripts/jobs-ai-smoke.ts` | Job generation, improvement, suggestions and screening: all four passed validation |
| API documentation generation                | Passed; 137 operations                                                             |

Coverage includes stable drafts, permissions/isolation, filters/sort/pagination, concurrent publication limits, lifecycle/timestamps/duplication, queued matching and privacy, mocked AI grounding/invalid output/disallowed questions/unavailability, company defaults, partial bulk failures, list/grid rendering and existing authenticated Socket delivery. Tests use fictional accounts and isolated PostgreSQL schemas; no genuine job records were inserted to populate the user’s workspace.

Desktop Jobs empty-state and new-job form were visually inspected in running Chrome. Phone emulation at **390px** was inspected for both pages, including scrolling to stacked form inputs and horizontal step navigation. Desktop view was restored afterward. The inspected company had zero jobs, so populated table/grid rendering was covered by component/API fixtures. Tablet emulation was interrupted by user activity. Physical devices, every step/dialog at every width, a complete browser save/publish/bulk/AI-apply workflow and every new realtime event remain unverified; those checks are not claimed as passed.

## Remaining scope and extension guidance

Full Applicants, Candidate Matches, Messages and Interviews frontends remain future modules. Job views, subcategory selection, custom skill requests, independent maximum-application caps, permanent deletion, AI cancellation, quality-review tasks and cloud-provider adapters are not advertised as implemented. Current activity charts count original publications/applications, not complete hiring-success analytics.

Extend strict input contracts and authorized capabilities, then add typed services/hooks and reuse the editor/preview components. Preserve snapshots, privacy, explicit AI confirmation, transactional quotas and stable draft identifiers; add focused tests for new transitions, quotas or public fields.

## Company AI follow-up repair

The company-description button had queued requests while the queue worker was stopped. Those requests completed when the worker started. Backend development startup now launches API and worker together. The company dialog recovers the latest owner/company-scoped task after navigation and explicitly shows queued/processing/failure states. Company source bounds now accommodate the saved description plus supplied facts. Recovery authorization has an integration regression test.

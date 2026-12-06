# Applicants module — Phase 4A

Local implementation: `/recruiter/applicants`, `/recruiter/applicants/[applicationId]`, and `/recruiter/applicants/compare`.

## Implemented workflows

- Existing RemoteSaaS workspace branding, navigation, breadcrumb and Post a Job link; Applicants-specific header search with Ctrl/Cmd+K.
- Five real statistics cards, mutually exclusive stage tabs, advanced stages, server search, searchable paginated vacancy selector, professional filters, stable sorting, 5/10/20/50 row pagination, list/grid preference, page selection and bounded bulk operations.
- Dedicated details: professional overview, retained resume PDF, cover letter, application-time screening questions/answers, matching, AI assistance, private notes and persisted history with responsible actors.
- Manual status confirmations, private optional rejection reason, offer/hire stages through the existing finite state machine. Interview stage requires creation of an actual interview record.
- Private application-linked conversation dialog: persisted recent messages, idempotency keys, read acknowledgements, delivery/read states and live invalidation. No unrestricted candidate messaging.
- Interview dialog: type and round are separate; future device-local date/time converted to UTC, IANA display zone, duration, optional HTTPS meeting URL and instructions. Duplicate application/time scheduling requests reuse the existing record.
- Two to four application comparison with server authorization and matching vacancy requirements, scoring basis and version. Column labels replace names/photos as comparison criteria; no winner or automatic decision.
- Author-owned note creation/edit/deletion, timestamps, role labels and audit records. Notes and internal rejection reasons never appear in candidate responses or notifications.
- Existing Jobs applicant counts/actions, Dashboard recent applications and global applicant search now open real Applicants routes.

## API contracts

All paths have the existing `/api/v1` prefix. Generated backend OpenAPI and endpoint documentation include the new routes and AI request variants.

| Operation                               | Actual route                                                     |
| --------------------------------------- | ---------------------------------------------------------------- |
| List, counts, statistics and pagination | `GET /recruiters/applications?companyId=...`                     |
| Private detail projection               | `GET /recruiters/applications/:id?companyId=...`                 |
| Authorized comparison                   | `GET /recruiters/applications/compare?companyId=...&ids=id1,id2` |
| Human status change                     | `PATCH /applications/:id/status`                                 |
| Notes read/create                       | `GET/POST /applications/:id/notes`                               |
| Own note edit/delete                    | `PATCH/DELETE /recruiters/applications/:id/notes/:noteId`        |
| Private submitted PDF bytes             | `GET /resumes/:resumeId/download`                                |
| Deterministic recalculation             | `POST /recruiters/applications/:id/recalculate-match`            |
| Metered AI request                      | `POST /ai/tasks` with a named kind and `applicationId`           |
| Owned AI task result                    | `GET /ai/tasks/:taskId`                                          |
| Recent messages / explicit send         | `GET/POST /conversations/:conversationId/messages`               |
| Read acknowledgement                    | `POST /conversations/messages/:messageId/read`                   |
| Actual interview record                 | `POST /interviews`                                               |
| Current plan, usage and reset           | Existing `/recruiters/jobs/context/:companyId`                   |

Details include retained cover letter, screening snapshot, history, interview records and safe AI task projections. Separate duplicate APIs for those sections were unnecessary. Bulk operations use the existing individual status endpoint with at most three concurrent requests and report each failure.

Filters: `jobId`, actual enum `status`, `search`, taxonomy `skill`/`requiredSkill`/`preferredSkill`, `qualification`, general `location`, `minExperience`, `maxExperience`, `minimumMatchScore`, `maximumMatchScore`, `workMode`, `employmentType`, `analysis`, `salaryCompatibility`, `from`, `to`. Skill filters resolve approved taxonomy names, slugs and aliases; required/preferred filters also check the submitted vacancy's requirement. Dates use UTC inclusive calendar days. Unknown query fields and inverted numeric/date ranges are rejected. No protected-characteristic filters exist.

`sort`: latest, oldest, optional score high/low, experience, updated, name A–Z/Z–A. A stable application ID breaks ties. Missing/outdated scores sort after available scores. Search and ordering execute on the backend; only paginated application rows reach the browser. A PostgreSQL trigram expression index supports professional search.

## Counts and provenance

- Statistics and tab counts cover the authorized company, narrowed by the selected vacancy; search/advanced filters narrow the results and pagination, not the company overview cards.
- Total Applications includes all nine persisted statuses; unique candidates is a separate distinct-person count.
- New is exactly `SUBMITTED`. Viewed is exactly `VIEWED`; Under Review is exactly `UNDER_REVIEW`. Neither tab silently includes another stage.
- Shortlisted, Interview and Hired cards reflect current stage. Interview counts applications at that stage, not future interview events.
- Monthly intake and today's New use UTC calendar boundaries. Weekly shortlist activity counts distinct applications that entered SHORTLISTED during the rolling previous seven days, including those which subsequently advanced.
- Viewed/Offered/Withdrawn counts remain in All and are shown in the overview caption and advanced filter.

New applications capture the candidate-confirmed professional profile and the public vacancy requirements, including screening definitions. The original resume ID references an immutable file version; referenced resumes cannot be deleted, and later uploads do not replace the submitted file. The UI shows a content-hash version identifier, not a storage path. PDF bytes are fetched with authenticated `privateBlob`, held in a revocable object URL, and embedded in a sandboxed frame. Unsupported browser preview falls back to authenticated download.

Older applications without a professional snapshot remain reviewable. Their professional overview is explicitly labeled current profile information; a historical profile is never fabricated. Their original retained resume/cover letter/questions remain available. Snapshot-dependent recalculation and AI assistance are unavailable for these records.

## Access and confidentiality

Every Applicants operation uses current membership and job authorization. OWNER and HIRING_MANAGER oversee company applications. RECRUITER and VIEWER can read applications for jobs assigned through `Job.recruiterId`; VIEWER cannot write. The existing job creator field is the assignment mechanism in this phase; a separate multi-recruiter assignment UI was not invented.

The same policy applies to legacy application lists/details, private resumes, conversations, socket message recipients, interview scheduling, AI result reads and worker execution/completion. Recruiter dashboard/search applicant and conversation projections use the policy too. Deactivated membership, cross-company IDs and unassigned jobs cannot grant document, note, message or AI access.

Only submitted applications are listed. Candidate discovery and visibility/open-to-work settings do not determine access to an already submitted application. Responses never serialize full User records, credentials, private storage keys, AI input or prompts. Comparison projections omit internal search text and name-redaction metadata.

TanStack Query keys contain account and company. Company switches cancel/remove applicant and conversation caches; logout uses the existing full cache clearing. The existing single Socket.IO provider invalidates applications, conversations, jobs, dashboard and company projections. No second socket is opened by Applicants. Polling provides reconnect/task recovery.

## Relevance and AI

The shared `calculateMatch` engine and existing environment-configured weights are reused. Approved skill IDs are used for comparisons; labels come from the taxonomy snapshots. There is no second scoring engine or LLM percentage.

The existing dimensions are required skills (default 40), preferred skills (10), experience (20), work/employment preferences (10), salary compatibility (5). Unavailable optional criteria are removed from the denominator and available contributions are normalized to 100. No-evidence profiles show an unavailable score. Semantic scoring is explicitly unavailable; its proposed weight was not fabricated. Geographic/work authorization eligibility is reported separately and never changes an application stage. Hidden or incomparable salary data is unavailable.

Each result records the shared algorithm version plus weight fingerprint, contributions, evidence gaps, requirements fingerprint, source/basis and calculation time. Missing skills mean “not evidenced,” not proven inability. Scores are advisory relevance, never hiring probabilities or predictions of performance.

Default calculation uses original submission requirements. Recalculation accepts `{basis: "SUBMISSION"}` or an explicit `{basis: "CURRENT_VACANCY"}`. The latter still uses the **submitted candidate profile**, preserves all original snapshots, records current job version and an audit entry, and becomes outdated when that vacancy changes. Outdated results show neutral rings, are excluded from score filters, and must be refreshed before comparison. Recalculation is inexpensive deterministic work in a serializable transaction and consumes no AI credits; it does not need an expensive-model queue.

Named queued kinds:

- `APPLICATION_RESUME`: review minimized, redacted submitted-resume evidence associated with confirmed skills.
- `APPLICATION_SUMMARY`: select confirmed professional facts and uncertainties.
- `APPLICATION_EXPLANATION`: select stored matching evidence and contributions.
- `APPLICATION_QUESTIONS`: draft job-related interview/clarification questions, editable/copyable/saveable as a private preparation note.

The existing provider abstraction, durable AiTask worker, fenced completion, Zod validation and atomic company usage reservation are reused. Provider calls receive minimized professional facts, numerical results and selected redacted evidence, not photos, full account records, private recruiter notes, cover-letter identifiers or raw unfiltered resumes. Known names (including name at submission), contacts, URLs and personal-topic lines are removed. Resume analysis is deliberately conservative; it is not a full unredacted resume parser or a candidate-profile update.

The server builds an evidence catalog and the model selects validated indices. Factual labels/quotes come from controlled evidence rather than free model assertions. Model questions remain unconfirmed drafts and protected/personal/decision-oriented content is rejected. No task changes confirmed skills, recruitment status, scores, employment offers or hiring decisions.

Identical account/application/kind/source requests reuse queued/running/completed tasks before charging again. Source changes mark older outputs outdated. No-evidence requests fail before credit reservation. Failed tasks can be retried; automatic provider retries remain bounded by existing worker policy. Actual task states are PENDING/RUNNING/COMPLETED/FAILED; cancellation is not supported and no fake Cancel state is shown. Viewing existing results and manual management consume no AI credits. Charges follow the existing reserve-at-enqueue policy, including provider failures. Run backend `npm run dev` to supervise both API and worker; API-only startup cannot process queued AI work.

## Implemented limits

- Backend resume support remains text-based PDF; DOCX, OCR and active document execution are unsupported.
- Candidate availability, notice period, standalone certifications and social-profile fields are not collected by the current profile service. The UI states this instead of inventing values or filters.
- Interviewer calendars, external meeting creation, rescheduling UI and a complete Messages/Interviews page remain separate phases. No external invitations/messages are sent by development smoke tests.
- Comparison provides factual side-by-side evidence; optional model-written comparison prose is not added. No automatic ranking or winner exists.
- Local Ollama works through the existing provider; this change does not claim that an unimplemented production cloud-provider adapter is available.

## Validation

Verified in this implementation: **99 tests passed** (34 frontend, 9 backend unit, 55 backend integration, 1 backend end-to-end). Both projects passed lint, TypeScript and production builds. All four Applicants Ollama smoke operations returned validated results. The non-destructive migration is applied locally, with no pending migrations.

Backend: lint, TypeScript, build, unit/integration/end-to-end suites. Applicants integration coverage includes actual counts, taxonomy filters, access/IDOR controls, profile/question/resume retention, author-owned notes, interview idempotence and state transitions, comparison compatibility, current-vacancy staleness, AI duplicate billing, quota rejection, task access revocation and invalid model output. Integration/end-to-end commands migrate a fresh schema in a separate localhost `remote_saas_test` database and use fictional accounts; no development data is reset.

Frontend: lint, TypeScript, production build and component/service tests, including neutral scores, accessible row selection, retained filter navigation, stage-dependent actions, exact boolean/multi-choice answers and legacy provenance. Desktop/tablet/phone CSS breakpoints preserve scrolling while hiding dashboard scrollbars.

Live provider smoke: `cd backend; npx tsx scripts/applicants-ai-smoke.ts` validates all four named operations with fictional minimized data, without creating AiTasks, consuming credits or changing applications. Local Applicants and backend health both returned HTTP 200.

Initial interactive browser inspection was blocked by the unavailable Computer Use native pipe. A subsequent responsive-layout review used headless Chrome with the actual React components, production CSS, fictional applicants, long names and long job titles. Exact-width frames at **1706, 1366, 1024, 768, 390 and 320 pixels** all reported no document-level horizontal overflow, no off-screen controls and no overlapping toolbar controls. Desktop, tablet and phone screenshots were inspected. This verifies rendering with fixture data; it does not claim physical-device testing or an authenticated interactive browser walkthrough.

The responsive follow-up fixes shared form-style overrides on search/sort/page-size controls, uses content-width container queries for statistic cards and toolbars, aligns explicit desktop table columns, and provides a labeled mobile application list with the same selections/status/actions. Long text wraps inside its own column or card. Pagination wraps within the page; dashboard scrollbars stay hidden while scrolling remains available. Frontend lint, TypeScript, production build and **35 frontend tests** passed after these changes. The optional `APPLICANTS_QA_HTML` environment variable on `tests/applicants-module.test.ts` writes the read-only layout fixture for browser review; normal tests do not write a fixture.

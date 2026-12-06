# API integration

Base URL: `http://localhost:5000/api/v1`. Only public service locations are exposed through frontend environment variables. The browser communicates with Express; it has no database, SMTP or model credentials.

Phase 4A Applicants now integrates authorized application listing/statistics, detail projections, same-vacancy comparison, retained private resume downloads, manual status transitions, author-owned notes, matching recalculation, named queued AI tasks, actual application-linked conversations and interview records. [APPLICANTS_MODULE.md](APPLICANTS_MODULE.md) documents every actual endpoint, filter, state, permission and implemented limit. Generated backend OpenAPI includes 143 operations. AI uses the existing backend task queue and company usage reservation; no model runs in the browser.

## Actual integrated endpoints

| Endpoint                                        | Use and actual contract                                                                                                                                                   |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/register/recruiter`                 | `{name,email,password}`; HTTP 202 generic enumeration-safe message. Confirmation/terms fields remain frontend validation fields, not unsupported backend properties.      |
| `POST /auth/login`                              | `{email,password}`; response `data.accessToken`, `data.csrfToken`, `data.user`; HttpOnly refresh cookie and readable session-bound `remote_csrf` cookie.                  |
| `GET /auth/me`                                  | Authoritative current user, name and actual `RECRUITER/CANDIDATE/ADMIN` role.                                                                                             |
| `POST /auth/refresh`                            | Credentials included; browser Origin and `X-CSRF-Token` required. Rotates refresh/CSRF credentials and returns a short-lived access token.                                |
| `POST /auth/logout`                             | Bearer session revocation; frontend always clears its own state/cache and socket. Network failure is reported instead of falsely confirming server logout.                |
| `POST /auth/verify-email`                       | `{token}`; actual email token, not OTP. Expired/invalid tokens are displayed as errors.                                                                                   |
| `POST /auth/resend-verification`                | `{email}`; generic response with a frontend cooldown.                                                                                                                     |
| `POST /auth/forgot-password`                    | `{email}`; account enumeration-safe confirmation.                                                                                                                         |
| `POST /auth/reset-password`                     | `{token,password}`; invalid/expired tokens fail; successful reset returns to sign-in. Tokens are never persisted in browser storage.                                      |
| `GET/PATCH /recruiters/me`                      | Saved professional profile; PATCH also accepts name and bounded timezone/LinkedIn details. Approval cannot be assigned by the client.                                     |
| `GET /recruiters/me/onboarding`                 | Actual status, professional profile, active memberships, company details and recent verification records/feedback.                                                        |
| `POST /companies`                               | Actual company identity fields plus optional bounded `details`; creates owner membership through existing business logic.                                                 |
| `PATCH /companies/:id`                          | Saves branding text/preferences/setup step through bounded company details. Preserves uploaded asset metadata. Company identity edits retain review requirements.         |
| `POST /company-invitations/accept`              | `{token}`; existing verified-email-bound team invitation acceptance. No automatic domain membership.                                                                      |
| `POST/GET /recruiters/me/avatar`                | Authenticated image upload/read; PNG/JPEG/WebP, at most 2 MB.                                                                                                             |
| `POST/GET /companies/:id/logo` and `/cover`     | Owner/hiring-manager upload; current member read; validated private branding files.                                                                                       |
| `POST /companies/:id/verification`              | Creates a manual-review request; users cannot approve themselves.                                                                                                         |
| `GET /skills?q=...&limit=30`                    | Actual approved taxonomy autocomplete. `ids=...&limit=100` resolves saved normalized selections on resume.                                                                |
| `POST /ai/tasks`                                | `{kind:'COMPANY_DESCRIPTION',companyId,text}`; HTTP 202 with `data.taskId/status`. Requires company write permission and reserves actual usage.                           |
| `GET /ai/tasks/:id`                             | Owner-only pending/running/completed/failed task result. AI text is a draft requiring explicit review.                                                                    |
| `GET /recruiters/me/dashboard?companyId=...`    | Added focused dashboard projection; all reads validate membership. Optional `status=PUBLISHED/DRAFT/PAUSED` filters the bounded recent job list.                          |
| `GET /recruiters/me/search?companyId=...&q=...` | Added bounded authorized job/applicant/candidate/conversation search. Candidate results require approved verified recruiter permissions and current candidate visibility. |
| `GET /notifications?limit=8`                    | Actual user inbox; root `unreadCount` and `data` list.                                                                                                                    |
| `PATCH /notifications/read-all`                 | Marks only the current user's notification records read.                                                                                                                  |

Requests include `credentials:'include'`; protected resource requests additionally use the in-memory bearer token. The API client accepts FormData without overriding its multipart boundary, cancellation, twenty-second request timeouts, structured error codes, network failure and HTTP 429. There is one refresh retry, not an infinite error loop. Backend validation errors remain visible; React Hook Form supplies inline field errors for the mirrored client validation rules.

## Dashboard projection

The response contains `company`, membership role, timezone, `canPublish`, `statistics`, per-status `counts`, bounded jobs, recent applications, genuinely future interviews, messages with real unread counts, fourteen `activity` records, active subscription, usage records, unread notification count, UTC usage reset and metric definitions.

- **Total jobs** includes drafts and is labelled accordingly. Weekly change compares jobs created in the last seven days with the preceding seven days.
- **Active jobs** means published, unexpired jobs belonging to a currently verified company. A historical active-job comparison is not fabricated because status history is insufficient for that metric.
- **Applications** counts actual submitted application records. Weekly change compares submission periods.
- **Matched candidates** deduplicates currently discoverable candidate IDs with a stored score of at least 60 for active company jobs. No model or matching calculation is invoked during dashboard loading.
- **Activity** is publications plus submitted applications on fourteen recruiter-local calendar dates, including zeros. These are current persisted publication timestamps, not a complete historical lifecycle-event ledger.
- **Messages** are ordered by latest persisted message activity, then limited to three conversations. No private messages from another company are returned.
- **Subscription** reports remaining active-job slots and consumed monthly AI tasks separately; active-job slots do not have a fabricated monthly reset. AI usage resets in UTC.

## Backend additions made for this phase

The original API lacked the full dashboard and global search projections, branding media routes and optional onboarding fields. Those were added in focused modules. The only schema migration adds a defaulted `RecruiterProfile.details` JSON column; existing company details storage is reused. No database reset or existing migration rewrite occurred. A readable CSRF companion cookie was added to the existing session rotation implementation to support safe page-reload restoration; refresh credentials remain HttpOnly.

## Events and refresh strategy

The provider subscribes to implemented events: `application:submitted`, `application:status-updated`, `message:new`, `message:read`, `message:delivered`, `interview:scheduled`, `interview:responded`, `job:updated`, `company:verification-updated`, `notification:new` and `ai:task-updated`. Reconnect invalidates current-account resources; account/token changes dispose old listeners and connections.

Proposed `dashboard:updated`, `company:profile-updated`, `job:published`, `job:status-updated`, `match:completed`, `conversation:updated`, `interview:updated` and `subscription:usage-updated` events are absent. Sixty-second REST revalidation and window-focus refetching supply a bounded fallback. Notification events refresh the user inbox; company verification events also refresh onboarding/dashboard state. Every backend projection rechecks current authorization.

## Adapted or unavailable proposed APIs

Separate activity, hiring-preferences, company-technology, unread-count and company-usage endpoints were not duplicated: the dashboard, bounded company PATCH, taxonomy and existing notification list supply that information. Company verification GET is represented by onboarding verification records. Company-description generation uses the existing named task queue, not a new direct model endpoint.

Supporting verification-document uploads and membership request/search-and-join workflows are unavailable. The frontend explicitly explains this; joining uses existing owner invitations. There are no full management pages in this phase, and selecting a search result cannot pretend to navigate to a completed detail editor. Candidate/admin portals are role-protected notices only.

The existing backend local-retention, mock-subscription, bounded matching and single-instance Socket.IO limitations continue to apply. See `backend/IMPLEMENTATION_STATUS.md` and the backend Socket.IO contract for details. No cloud AI-provider integration was assumed or added based only on the brief's proposed environment description.

## Phase 3 Jobs management and company AI recovery

Jobs now use `GET /recruiters/jobs` for company-scoped filtering/statistics/pagination and `GET /recruiters/jobs/:id` for private details. `GET /recruiters/jobs/context/:companyId` returns actual publishing and usage restrictions; `/form/:companyId` publishes input contracts. `PUT /recruiters/jobs/drafts/:id` persists an incomplete vacancy under a stable UUID. Duplication and match recalculation use `POST /recruiters/jobs/:id/duplicate` and `/recalculate-matches`. Existing `PATCH /jobs/:id/status` remains the canonical lifecycle operation. See [JOBS_MODULE.md](JOBS_MODULE.md) for complete contracts, policy and validation results.

AI job tasks add JOB_IMPROVEMENT, JOB_SKILL_SUGGESTIONS and JOB_SCREENING beside existing generation/extraction. `GET /ai/tasks/latest-company-description?companyId=...` recovers only the authenticated user's latest authorized company description, without input prompts or other users' tasks. Backend `npm.cmd run dev` now supervises API and queue worker together; a stopped standalone worker had left previous requests waiting. Company AI shows queued/processing/error states and recovers completed results after navigation.

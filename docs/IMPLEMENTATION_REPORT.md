# Recruiter frontend implementation report

This is the original Phase 1 report. Company management has since been implemented; see [Phase 2 Company report](PHASE_2_COMPANY_REPORT.md) for current Company functionality and validation.

25 November 2026. Implemented in `C:\remote-saas\frontend`, with focused integration support added to the existing Express backend. The work is restricted to recruiter authentication, saved onboarding, the shared workspace shell and the first dashboard. It does not implement the full platform or future management pages.

## Delivered interface

The supplied dashboard image guided the black sidebar, lime branding/actions, warm off-white content canvas, white rounded bordered cards, restrained shadows, monospace metadata and content order. Geist is self-hosted. Sidebar order, breadcrumb/search/bell/Post Job header, quota card, account menu, four statistics, verification/discovery notices, jobs tabs, three recent-activity cards and chart are implemented as separate components. Real data can produce fewer records and empty interview cards; screenshot example names/counts were not copied as genuine activity.

Authentication pages are registration, login, email verification, forgot password and reset password. They share a desktop two-column branded layout and full-width mobile form treatment. React Hook Form/Zod validate names, email, matching passwords, local-preview consent and backend-compatible password length. Password visibility controls, pending/disabled submissions, errors, resend cooldown and genuine generic account-recovery confirmation are implemented. Invalid/expired tokens remain errors; no verification bypass or fake OTP exists.

Five onboarding routes save professional profile/name/photo/timezone/optional LinkedIn URL; create a company or accept an owner invitation; upload logo/cover and save company story; save work arrangements/geography/employment/currencies/timezones/taxonomy-backed technologies; and submit/read manual company verification feedback. Optional fields do not become arbitrary mandatory blockers. Uploaded image previews appear only after a successful server upload. Existing setup progress is read from PostgreSQL, not localStorage.

Company verification and separate recruiter approval are server-controlled. Pending submissions may enter a clearly restricted dashboard. Unsubmitted/incomplete onboarding cannot jump forward to the dashboard. Candidate/admin account roles route to explicit role-protected future-portal notices. Company management, posting, applicants, matches, full chat/interviews, payments and settings are intentionally upcoming actions, not broken links or simulated success.

## Folder architecture

Next `app` directories contain routing, metadata and nested auth/recruiter/onboarding/workspace layouts. `features/auth` owns account forms/schemas/gates. `features/recruiter` separates onboarding, shell/navigation and dashboard functionality. Shared UI/forms/feedback remain in `components`. Providers own Query, session and socket lifecycles; API/auth services centralize transport and routing rules; Zustand stores ephemeral client state. Future role module conventions are documented without empty placeholder business modules. See [FRONTEND_ARCHITECTURE.md](FRONTEND_ARCHITECTURE.md).

## APIs and backend changes

The frontend was built against inspected routes, Prisma models, validation schemas, response shapes and actual socket events. The previous partial analytics response was insufficient for this dashboard. Added company-scoped `/recruiters/me/dashboard` and `/recruiters/me/search` projections, private image routes, optional bounded company setup/preferences, saved recruiter details, taxonomy ID lookup and verification history in onboarding. The new migration adds only a defaulted recruiter details column; existing records/migrations were preserved.

The dashboard returns bounded recent records, real per-status counts, unique currently discoverable stored candidate matches, subscriptions/usage and exactly fourteen activity dates. Activity is published jobs plus submitted applications per recruiter-local calendar day, including zeros. It does not call Ollama. Search is debounced and current-company authorized; unapproved/viewer accounts do not receive candidate discovery results. A separate integration test checks private candidate opt-out after a stored match exists.

No proposed endpoint was assumed implemented merely because it appeared in the brief. Existing company PATCH, named AI tasks, onboarding review records and notification list were reused where separate proposed preference/AI/status/unread endpoints were absent. [API_INTEGRATION.md](API_INTEGRATION.md) records all integrated paths, contracts, actual event names and remaining backend gaps. Runtime Swagger now lists 108 API operations across the existing backend.

## Sessions and privacy boundaries

Access tokens are held only in memory; refresh tokens remain HttpOnly. A readable cookie contains only the existing session-bound CSRF token and supports restoration after reload. Refresh pins browser Origin and validates the server-side CSRF hash. Single-flight refresh prevents in-tab races; Web Locks coordinate tabs when supported. Private API requests retry refresh once, support cancellation/timeouts/FormData and reject stale results after an account generation change. Query keys include user/company context; logout clears private caches, session state and sockets, and signals other tabs.

Profile images are fetched as authorized blobs rather than exposed public storage paths. Backend image routes validate signatures, MIME, size and membership. Existing server role/company/resource permissions remain authoritative. The frontend does not store a fake role, grant company approval or rely on a hidden button as its security boundary.

## AI and real-time integration

Company description assistance queues `COMPANY_DESCRIPTION`, polls actual task states and displays a separate editable-review result. Use/regenerate/retry are available; generated prose never silently overwrites confirmed text. Manual writing remains available during AI failure. The browser never communicates with Ollama or receives model credentials. The existing worker must run to process tasks.

A single authenticated Socket.IO provider cleans up listeners/connections on account/token changes. Actual application, message/receipt, interview, job, verification, notification and AI events invalidate relevant queries. Reconnect refetches the current account's resources. Missing event types are documented and covered by sixty-second REST revalidation/window-focus refresh. Full messaging and notification management pages are outside this phase; the dashboard message/notification previews are real.

## Checks actually executed

| Check                                              | Result                                                                                                       |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Frontend `npm.cmd run typecheck`                   | Passed                                                                                                       |
| Frontend `npm.cmd run lint`                        | Passed with zero warnings after cleanup                                                                      |
| Frontend `npm.cmd run build`                       | Passed: Next.js 16.4.6 compiled and generated all sixteen application routes                                 |
| Frontend `npm.cmd test`                            | 15 tests passed across two suites                                                                            |
| Backend `npm.cmd run typecheck` / `lint` / `build` | Passed for the integration changes                                                                           |
| Backend `npm.cmd test`                             | 9 unit tests passed                                                                                          |
| Backend `npm.cmd run test:integration`             | 28 real PostgreSQL integration tests passed, including seven new frontend contract tests                     |
| Backend `npm.cmd run test:e2e`                     | Existing HTTP/Socket.IO recruitment journey passed                                                           |
| Frontend dependency audit                          | Zero reported vulnerabilities                                                                                |
| Public frontend HTTP smoke                         | Login, registration, verification, recovery, dashboard and all five onboarding routes returned 200           |
| Canonical hostname smoke                           | `127.0.0.1:3000/login` returned 307 to `http://localhost:3000/login`                                         |
| Live authenticated dashboard smoke                 | Fictional read-only QA membership received five bounded jobs, exactly fourteen dates, and `canPublish:false` |
| Live restricted search smoke                       | Read-only QA account received zero candidate-discovery results                                               |
| Runtime API documentation                          | 108 operations returned by `/openapi.json`                                                                   |
| Desktop visual inspection                          | Rendered registration page inspected through the available native browser screenshot                         |

Frontend tests cover mismatched passwords/consent, UTF-8 limits, reset validation, actual role mapping, persisted onboarding redirects, incomplete-step prevention, restricted pending/rejected routing, coalesced refresh, one unauthorized retry, public-login failure handling, stale-result rejection after account change, network failure, multipart headers and rate-limit errors.

The added backend tests cover cookie flags; genuine zero dashboards/fourteen zero days; dashboard/search company access; profile fields without approval escalation; saved company steps and technology ID validation; draft publication-date semantics; authorized search; image signature/ownership; verified recruiter search permissions; and private profile removal from stored-match search. Tests use the separate test database and fresh schemas, not a development reset.

The optional fictional `frontend-qa@example.test` account was created as a **read-only** member of an existing fictional seeded company for local checks. It is not presented as actual recruiter activity. Existing real-user accounts were not changed for testing.

## Responsive verification limits

Responsive rules cover the requested 360, 390, 768, 1024, 1280, 1440 and 1920-pixel cases: mobile form stacking/drawer/job previews; tablet two-column statistics and card wrapping; desktop fixed sidebar, sticky header and four statistics. These are implemented CSS behaviors, **not a claim that every viewport was browser-tested**.

The browser automation host returned `The browser access host is unavailable`. The existing browser window was being used, so it was left untouched rather than overwriting entered form data. Only the rendered desktop registration layout was inspected read-only. The complete interactive frontend registration-to-dashboard journey, dashboard screenshot comparison, keyboard/screen-reader audit, socket-driven UI updates and exact seven-width visual sweep remain unverified in-browser. API/logic tests and production compilation do not substitute for those visual checks.

## Remaining limitations

The live queued company-description check also completed successfully using the existing Ollama model, the PostgreSQL worker, and a fictional seeded company. An editable draft was returned; it was not applied to a company profile. The background worker was started for this check. This verifies the queue/model boundary, not the uncompleted browser interaction.

- Supporting verification-document uploads and membership request/search-to-join are not supported by the backend; the UI explicitly uses saved company information and owner invitations.
- The backend does not implement every proposed verification state or dashboard historical metric; the UI shows actual supported states and avoids invented active-job/new-match comparisons.
- Full future management pages, candidate and administrator dashboards are outside the requested phase and remain clearly labelled.
- The existing local mock-payment, data-retention/erasure and single-instance socket limitations remain; no production-readiness claim is made.
- Company selection is ephemeral; session restoration chooses an authorized membership. Multi-company advanced onboarding needs a fuller account/company preference model in a later phase.
- Web Locks provide cross-tab refresh serialization where supported. Browsers without that API retain in-tab single-flight only.
- Backend validation errors are visible; client-side mirrored rules supply inline field errors. A richer structured server field-error contract remains a possible improvement.

## Local startup

Use `http://localhost:3000`, backend `http://localhost:5000`, and Swagger `http://localhost:5000/docs`. An existing frontend/backend development server was already running and was reused during final HTTP checks. Do not start a second copy on the same port.

```powershell
# Terminal 1
Set-Location C:\remote-saas\backend
npm.cmd run db:generate
npm.cmd run db:migrate
npm.cmd run dev

# Terminal 2: required for optional queued AI assistance
Set-Location C:\remote-saas\backend
npm.cmd run worker

# Terminal 3
Set-Location C:\remote-saas\frontend
npm.cmd ci
npm.cmd run dev
```

The existing Ollama installation/model is reused. PostgreSQL and backend `.env` remain server-side. Seed account instructions are in the backend README; no seed password or infrastructure secret is embedded in the frontend bundle. For production compilation use `npm.cmd run build`, then `npm.cmd start`. See the frontend README for all verification commands and recovery guidance.

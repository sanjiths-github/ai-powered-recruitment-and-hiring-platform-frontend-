# Company module development report

Jobs management has since been implemented in Phase 3; see [JOBS_MODULE.md](JOBS_MODULE.md) for current job routes and the Company AI recovery repair.

Delivered locally on November 25, 2026. The Company module extends the existing recruiter application and uses the supplied Company screenshot as its visual reference. Branding remains RemoteSaaS. Existing authentication, onboarding, the recruiter dashboard, black sidebar, lime accents, and hidden dashboard scrollbars are retained.

## Pages and profile sections

| Route                             | Delivered behavior                                                                                                                                          |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/recruiter/company`              | Four persisted-data statistics; company summary; server completion checklist; quick actions; three recent jobs; four active members; actual capacity        |
| `/recruiter/company/edit`         | Section navigation, independent saves, validation, dirty-state warnings for section/link navigation and page reload, cancellation and read-only permissions |
| `/recruiter/company/team`         | Team statistics, active/suspended/removed members, invitation states, search, role/status filters, ten-row pagination, member details, owner controls       |
| `/recruiter/company/verification` | Actual status and review feedback, submission/resubmission, private documents and authorized downloads                                                      |
| `/recruiter/company/preview`      | Public allowlist projection, section visibility, public products/locations/gallery, technologies, public contacts and actual published jobs                 |

The editor contains 13 sections: basic identity; logo/cover/gallery; company story and about fields; products/services; shared taxonomy technologies; office and remote locations; contact/social links; culture and culture tags; categorized benefits; work policies; hiring defaults; recruitment stages/interview defaults; public visibility. Array editors support adding, editing, ordering and removing entries. A company can designate at most one headquarters. Worldwide hiring hides the country input. Existing jobs and interviews are not rewritten by company defaults.

The server publishes its Zod input contract with the benefits catalogue. Shared form controls and client validation consume that contract, and the API independently validates every write. Optional numeric facts stay unspecified rather than receiving invented founding years or headcounts. Plain text and Markdown source remain escaped in preview; raw HTML is never executed.

## Files and reusable components

```text
frontend/src/app/recruiter/(workspace)/company/
  page.tsx, loading.tsx, error.tsx
  edit/page.tsx, team/page.tsx, verification/page.tsx, preview/page.tsx
frontend/src/features/recruiter/company/
  company-api.ts                 Account/company-scoped queries and mutations
  company-shared.tsx             Heading, navigation, dialogs, private images, feedback
  company-overview.tsx           Screenshot-based company overview
  company-editor.tsx             Section orchestration and unsaved-change guards
  editor-sections.ts             Section ownership and labels
  schema-fields.tsx              Shared nested fields, arrays, benefits and skill selector
  editor-validation.ts           Client validation from the published input contract
  company-branding.tsx           Logo, cover and gallery management
  company-ai-dialog.tsx          Reviewed AI company-description workflow
  company-team.tsx               Team directory and owner actions
  company-verification.tsx       Private verification workflow
  company-preview.tsx            Allowlisted profile preview
backend/src/modules/companies/
  company-profile.schema.ts      Bounded profile inputs and benefit catalogue
  company-profile.service.ts     Completion, statistics, permissions and public allowlist
  company-module.routes.ts       Workspace, gallery and private document endpoints
  team-capacity.ts               Transactional plan seat enforcement
  company.routes.ts, company.service.ts, company.repository.ts
  branding.routes.ts, team.routes.ts
```

Existing shared Button, status badges, feedback, workspace layout, authenticated API transport, Query provider, session store and Socket provider are reused. Sidebar selection and breadcrumbs recognize Company routes. Dashboard company links now open the implemented module.

## API integration

All paths below have the `/api/v1` prefix. Runtime Swagger and the generated backend API inventory now describe **129 total operations** across the application; the complete inventory is `backend/docs/api-endpoints.md`.

| Paths                                                                                                        | Purpose                                                                                                        |
| ------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `GET /companies/:id/dashboard`, `/profile`, `/completion`                                                    | Actual statistics, private profile, current membership permissions and five equally weighted completion checks |
| `PATCH /companies/:id`                                                                                       | Validated section updates; retains other sections and uploaded asset metadata                                  |
| `GET /companies/:id/catalogue`                                                                               | Supported benefits and editor input schema                                                                     |
| `POST/GET/DELETE /companies/:id/logo`, `/cover`                                                              | Authenticated branding replacement/read/removal                                                                |
| `POST/PATCH /companies/:id/gallery`, `GET /companies/:id/media/:assetId`                                     | Bounded gallery uploads, order/metadata/visibility and private reads                                           |
| `GET /companies/:id/members`, `/invitations`                                                                 | Member directory and owner-only invitation inventory                                                           |
| `POST /companies/:id/invitations`                                                                            | Email-bound role-limited invitations with actual seat/duplicate checks                                         |
| `POST /companies/:id/invitations/:invitationId/:action`                                                      | Resend with credential rotation or cancellation                                                                |
| `POST /company-invitations/accept`                                                                           | Existing verified-email-bound, single-use acceptance API                                                       |
| `PATCH/DELETE /companies/:id/memberships/:membershipId`                                                      | Role, suspend/reactivate and removal controls                                                                  |
| `GET /companies/:id/verification/details`, `POST /companies/:id/verification`                                | Status/history and review submission                                                                           |
| `POST /companies/:id/verification/documents`, `GET/DELETE /companies/:id/verification/documents/:documentId` | Private supporting documents                                                                                   |
| `GET /admin/companies/:id/documents`, `/documents/:documentId`                                               | Administrator document inventory and audited download                                                          |
| `GET /companies/:id/preview`, `/companies/:slug`, `/companies/search`                                        | Shared allowlisted company projection with public visibility enforced                                          |
| `GET /public/companies/:slug/assets/:kind`                                                                   | Only verified/public company branding and explicitly public gallery assets                                     |
| `POST /ai/tasks`, `GET /ai/tasks/:taskId`                                                                    | Existing asynchronous company-description generation                                                           |
| `PATCH /jobs/:id/status`                                                                                     | Existing supported job pause, resume, close and archive transitions                                            |

No speculative endpoint aliases are called. Expected dedicated profile-section and AI route names in the brief map to existing validated profile and task endpoints instead.

## Data, permissions and AI

Statistics count all company jobs, unique applicant accounts, unique currently discoverable stored matches and active available members. Monthly applicant additions use the applicant's first company application. Historical matches without a creation timestamp show monthly change as unavailable. No matches or fictional member records are generated to populate the UI. The five completion checks come from persisted server data, each worth 20 percentage points.

Owners and Hiring Managers edit company profiles and private verification material. Owners manage team invitations and nonowner memberships. Recruiters and Viewers see the permission-appropriate read-only company editor. Owners are protected from removal/demotion through ordinary team actions. Invitation creation and acceptance recheck plan capacity transactionally; pending invitations do not count as active members. Cancelled, expired, accepted and pending states remain distinct. Resend rotates the single-use token. Invitation messages include company, role and optional message in the configured mock/SMTP delivery.

AI description generation accepts additional company facts, tone and length, displays pending/failure/result states, and supports editing, copying and regeneration. Applying a draft requires explicit confirmation and the normal authorized profile write. Requests pass through Express and its existing AI queue/Ollama provider. No verification documents enter AI requests. Manual editing is independent of AI availability.

Profile edits only trigger a new verification review when identity fields actually change. Recruiters cannot approve their own company. NOT_SUBMITTED is derived when no review exists for a pending company; other states come from the actual backend enum. Public projections exclude verification documents, storage keys, team emails, subscription details and internal history. The same allowlist serves authenticated preview and public company reads.

The additive `202611250002_company_module` migration was applied locally. It adds team capacity, invitation cancellation/message, membership removal timestamps, private document metadata and nullable match creation timestamps. Existing records were preserved.

## Refresh and responsive behavior

The existing single authenticated Socket.IO connection handles company profile, completion, verification and team updates, alongside existing job/application/AI events. It invalidates account-scoped Company, onboarding and dashboard queries; no second connection is created. Mutation success invalidates the same resources. Company reads retain a 60-second fallback refresh. Private images revoke Blob URLs and discard images from a previous path.

Desktop overview and populated basic editor were visually inspected in the running Chrome application at approximately 1500px screen width. Company sidebar selection, real saved fields, completion and empty job states were observed. CSS includes breakpoints at 1600, 1250, 800 and 480px, with stacked cards/forms, horizontally scrollable section navigation/tables, wrapping controls and a mobile dialog width limit. Phone/tablet interaction and screen-reader testing were **not completed**: the browser access host was unavailable, and later native review stopped when user activity was detected. These are not claimed as passed responsive device tests.

## Validation results

| Check                                        | Actual result                                             |
| -------------------------------------------- | --------------------------------------------------------- |
| Frontend lint                                | Passed with no warnings                                   |
| Frontend TypeScript                          | Passed                                                    |
| Frontend production build                    | Passed; all five Company routes generated                 |
| Frontend tests                               | 20 passed                                                 |
| Backend lint / TypeScript / production build | Passed                                                    |
| Backend unit tests                           | 9 passed                                                  |
| Backend PostgreSQL integration tests         | 35 passed                                                 |
| Backend end-to-end test                      | 1 passed                                                  |
| Database migration                           | Applied successfully locally and in isolated test schemas |
| API documentation generation                 | Passed; 129 operations                                    |

Integration checks cover company isolation, viewer restrictions, protected owner roles, invitation duplication/capacity/cancellation/rotation/single-use acceptance, private document boundaries and signature rejection, public projection parity, visibility restrictions, technology/location validation, branding/completion changes and identity reverification. Frontend tests cover numeric defaults, product identities/optional images, section ownership and nested input validation. Existing authentication and recruitment regressions remain passing. AI generation/apply and realtime cross-session behavior were not browser-tested during this phase.

## Explicit remaining scope

Full job list/detail/editor/applicant/match pages and job duplication remain clearly labeled future actions. Existing supported status changes work from recent postings. Additional specialized AI assistance for mission/vision/culture/products and profile suggestions has no dedicated supported task contract and is not simulated. Public candidate-facing portal pages, invitation acceptance UI and administrator document-review UI remain outside this Company workspace; their existing/new APIs are available. Invitation history currently returns the latest 100 records and paginates those records in the client. Removing file metadata revokes access; physical file retention/cleanup remains a storage maintenance concern.

No core Company API prerequisite is left missing. The limitations above are explicit boundaries, not success placeholders.

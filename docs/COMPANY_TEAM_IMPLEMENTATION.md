# Company invitations, membership controls and application AI assistance

## Company interface

All five Company routes display navigation immediately after their title and description: Overview, Edit Profile, Team, Verification and Public Preview. `CompanyNav` uses the current pathname for `aria-current="page"` and the lime active state. Navigation wraps on narrow screens. The Team table becomes labelled member cards below 760px, keeping the action menu available without horizontal scrolling.

The Team page retrieves PostgreSQL records through the existing Company APIs. It displays initials, full name, email, company role, membership status and joined date. Its accessible three-dot menu contains View Member, Change Role, Suspend/Reactivate Member and Remove Member according to current permissions. Changes and removal use confirmation dialogs. Owners are protected by the backend; managers can manage non-owner members. Removed memberships remain available in the Removed tab.

TanStack Query invalidates Company and onboarding resources after operations. The central authenticated Socket.IO provider refreshes these resources after `company:team-updated`. Suspension/removal events clear cached private recruitment data and display the suspension/removal message to the affected user. The existing header workspace selector remains available for accounts with multiple active company memberships.

## Invitation email and acceptance

The local email service was configured for mock files, while Mailpit was not running. Development now uses SMTP at `127.0.0.1:1025`; Mailpit's inbox is at <http://127.0.0.1:8025>. Its native executable runs in the background with a persistent database under `backend/storage/mailpit.db`. The downloaded binary under `backend/tools/mailpit` is ignored by source control.

To restart Mailpit manually from `backend`, run:

```powershell
.\tools\mailpit\mailpit.exe --listen 127.0.0.1:8025 --smtp 127.0.0.1:1025 --database storage/mailpit.db
```

Invitation emails contain an acceptance URL at `/accept-invitation#token=…`, company name, assigned role and seven-day expiry. The strong random token is stored only as a hash in PostgreSQL. The fragment keeps the credential out of page request URLs and referrers. Do not copy invitation credentials into logs or reports.

The acceptance page inspects the token before showing account fields. It displays company name, permitted logo, invited email and assigned role as immutable information. New users enter a name, password and confirmation; both password fields have a show/hide control. Passwords use the existing 12–72 character policy and bcrypt with cost 12. Account creation, email verification through possession of the invitation, membership activation and token consumption commit in one serializable transaction. Success redirects to login.

Existing recruiter accounts sign in using their existing password, then call the authenticated acceptance API. The application selects the invitation's company workspace and refreshes onboarding before opening its dashboard. No duplicate global account is created. Candidate-role accounts cannot silently become recruiter accounts; the authenticated recruiter acceptance API reports their access restriction.

Resend rotates the token and starts a new seven-day expiry. Old links stop working. Accepted, cancelled, invalid and expired links produce distinct backend errors. Cancellation does not remove a global account or membership. The database records `PENDING`, `SENDING`, `SENT`, `FAILED` or `MOCK_SAVED` delivery state, delivery timestamp and a bounded error code. `SENT` means SMTP accepted the message; the live walkthrough separately confirmed its presence in Mailpit. SMTP failures leave a resendable invitation and return an explicit failure.

## API contracts

Paths below use `/api/v1`. Protected calls require `Authorization: Bearer <accessToken>` from `POST /auth/login`. Roles and company identifiers are resolved again on the server; a supplied frontend role never grants permission.

| Method | Endpoint                                            | Request / response purpose                                                                                                                                |
| ------ | --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/companies/{id}/invitations`                       | Owner/manager; `{email, role, message?}`. Role is HIRING_MANAGER, RECRUITER or VIEWER. Returns created invitation; email status is retrieved in the list. |
| GET    | `/companies/{id}/invitations`                       | Owner/manager invitation history, lifecycle and actual email delivery state. No token hashes.                                                             |
| POST   | `/companies/{id}/invitations/{invitationId}/resend` | Owner/manager; rotates credential and sends again.                                                                                                        |
| POST   | `/companies/{id}/invitations/{invitationId}/cancel` | Owner/manager; cancels an unaccepted invitation.                                                                                                          |
| POST   | `/company-invitations/inspect`                      | Public, rate limited; `{token}`. Returns company, email, assigned role, expiry, existing-account flag and logo availability.                              |
| POST   | `/company-invitations/logo`                         | Public with valid invitation credential; `{token}`. Returns only that company's logo image.                                                               |
| POST   | `/company-invitations/register`                     | Public, rate limited; `{token,name,password,confirmPassword}`. Returns 201 after atomic acceptance. Email/company/role cannot be overridden.              |
| POST   | `/company-invitations/accept`                       | Authenticated verified recruiter; `{token}`. Email must match the invitation.                                                                             |
| GET    | `/companies/{id}/members`                           | Current authorized company members and membership statuses.                                                                                               |
| PATCH  | `/companies/{id}/memberships/{membershipId}`        | Owner/manager; `{role? ,active?}`. `active:false` suspends; `active:true` reactivates subject to team capacity. Owner changes are protected.              |
| DELETE | `/companies/{id}/memberships/{membershipId}`        | Owner/manager; marks membership inactive and removed. Global account and historical records remain.                                                       |

Interactive Swagger: <http://localhost:5000/docs>. The generated reference includes the new public acceptance contracts. To test manually, authorize as a company owner, create an invitation, open its message in Mailpit, use its link to accept, then sign in and change the membership from Team. Reuse the member's existing token to confirm that suspension immediately blocks the company's dashboard API. Reactivation restores access; removal returns company-not-found. A membership in another company remains valid throughout.

## Authorization and persistence

Migration `202611270001_team_invitation_delivery` adds only delivery metadata to `CompanyInvitation`; existing records were preserved. Membership state continues to use `active` plus `removedAt`, producing Active, Suspended and Removed statuses. Invitations derive Pending, Accepted, Expired and Cancelled from their persisted timestamps.

Every company access check reads the current membership, including requests made with previously issued JWTs. Suspended membership produces `MEMBERSHIP_SUSPENDED` and the requested administrator-contact message. Removed membership is inaccessible. The account can continue using other active company workspaces. Recruiter onboarding recognizes authorized non-owner team memberships, so invitation acceptance does not force a member to create a second company or submit owner onboarding.

Socket.IO authenticates every incoming event and rechecks company membership at outgoing delivery time. Chat operations retain application and company authorization. Team status notifications contain only identifiers/status and remain deliverable so an affected member learns that access changed. Removing a membership never deletes job postings, applications, messages or audit history.

## AI application assistance

The existing named task APIs remain in use: `POST /ai/tasks` with APPLICATION_RESUME, APPLICATION_SUMMARY, APPLICATION_EXPLANATION or APPLICATION_QUESTIONS and an authorized `applicationId`; poll `GET /ai/tasks/{id}`. The worker reads the submitted professional snapshot, selected resume and stored job matching evidence. It minimizes personal identifiers, validates structured model output and maps selected evidence indices back to controlled facts. Unsupported claims and prohibited questions are rejected. Numerical scoring and hiring stages remain independent of generated text. Permission is rechecked before provider execution, completion and task retrieval, so suspended members cannot retrieve private application assistance through old task IDs.

## Verification results

- Live Mailpit smoke: an actual SMTP invitation was found by recipient in Mailpit, its link inspected, a synthetic member registered and logged in, dashboard access granted, then denied on the same token after suspension, restored after reactivation, and denied after removal. Final membership is Removed; its global account and historical records remain.
- Isolated PostgreSQL integration: 68 tests passed, including new-account acceptance, password mismatch, existing-account acceptance, wrong-account rejection, token rotation, reuse, cancellation, expiry, capacity, role boundaries, cross-company access and membership lifecycle.
- Real Socket.IO test: an already-connected member received an authorized company event; after suspension another private company event was suppressed while the global connection remained usable.
- Live local Ollama: APPLICATION_RESUME, APPLICATION_SUMMARY, APPLICATION_EXPLANATION and APPLICATION_QUESTIONS all returned validated facts/questions from minimized fictional professional, resume and vacancy evidence. The existing integration tests exercise queued task ownership, quota, validation and access revocation.
- Final checks: frontend 37 tests passed; backend 9 unit tests, 68 integration tests and 1 end-to-end test passed. Frontend and backend production builds, typechecks and lint passed. Swagger regenerated for 146 operations.
- Browser layout review uses the actual Team component and production CSS with an explicitly fictional fixture at mobile, tablet and desktop widths. This checks layout only; HTTP, SMTP and socket workflows are covered separately.

The Mailpit inbox is local development infrastructure. Production requires its own working SMTP transport. SMTP acceptance does not prove delivery to a remote person's inbox. Owner membership mutation remains deliberately protected; changing company ownership needs a separate ownership-transfer workflow. The job seeker interface and standalone Messages/Interviews/Analytics pages are outside this Company update; existing implemented recruitment APIs retain role and company permissions.

# Interview module

## Pages

- `/recruiter/interviews`: real statistics, month/week/list calendar, selected-day filtering, search, lifecycle/response filters, recruiter scopes, sorting, pagination and selected interview details.
- `/recruiter/interviews/:id`: Details, AI Prep, private Notes, panel Feedback and History.
- `/recruiter/interviews/:id/preparation` and `/feedback`: expanded workspaces.
- `/recruiter/settings/integrations`: personal Google account, writable calendar, explicit delegation/busy sharing, disconnect and exact callback diagnostics.
- `/job-seeker/interviews` and `/:id`: own interviews, accept/decline/reschedule request, confirmed join link, ICS, submitted resume preview, authorized private chat and independent candidate practice.
- `/job-seeker/applications/:id`: own submitted application details.

## Scheduling and collaboration

The scheduler loads actual company jobs, shortlisted applicants and active company panel members. Candidate email comes from the registered account; it cannot be substituted by user input. Choose provider, round, date, IANA timezone, duration, instructions, required documents, reminders and delivery settings. Review the candidate, time/end, provider and delivery choices before confirming. Manual Zoom/Teams links must be HTTPS. Google Meet links appear only after successful provider synchronization.

IANA-aware date conversion refuses nonexistent/ambiguous DST selections. Times are stored as UTC and displayed with the chosen zone. Calendar weekly navigation moves by seven days; the monthly grid loads its full 42-day span. TanStack Query and authorized Socket.IO events refresh interview/statistics/notification data. Explicit API errors and queue/sync states remain visible.

Notes are author-private. Assigned writable panel members submit their own evidence-based criterion ratings, with Not Assessed distinct from zero. Owners can configure weights totaling 100% before the first feedback. Changes are frozen afterward. Shared interview visibility does not reveal another recruiter's private application messages.

## Messaging and files

The existing Private Messages UI now supports multi-file selection, drag/drop, pasted image files, actual upload progress, retrying remaining uploads, attachment-only messages, reply references, image/PDF preview and DOCX download. Each file remains behind authenticated participant/epoch checks; object URLs are local and revoked after closing previews. The submitted resume uses the same private viewer. Failed message retries reuse an idempotency key for the same content. Supported files: PNG, JPEG, WebP, PDF and bounded DOCX, five files per message, five MB each. DOCX package checks are not antivirus scanning; production upload isolation/scanning remains recommended.

## Design and accessibility

Shared black/lime/warm-white tokens, semantic buttons/labels, keyboard focus, live/error status text and responsive three/two/one-column layouts are reused. Details and dialogs wrap at tablet/mobile sizes. No fake candidates, success responses, Calendar links or dashboards are introduced.

## Google errors

`redirect_uri_mismatch`: register the exact backend callback shown in Integrations. `403 access_denied / unverified testing app`: add the exact connecting Google account under Google Auth Platform → Audience → Test users. These are separate settings. A Gmail app password does not authorize Calendar API access. See backend `GOOGLE_OAUTH_CONFIGURATION.md` for local/tunnel/production instructions.

## Verification

Automated rendering tests cover callback help, month/week calendar structure and timezone/DST handling. Backend tests exercise HTTP/real isolated PostgreSQL policies. Live Ollama contracts are recorded separately. A complete live Google consent and real event/Meet journey must be verified with an allowed Google tester; automated mocked provider tests are not a substitute.

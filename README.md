# RemoteSaaS recruiter frontend

A local Next.js App Router frontend for recruiter registration, sign-in, account recovery, saved onboarding, recruiter/company dashboards, Jobs management and Applicants. Its visual system follows the supplied references: near-black sidebar, lime accents, warm off-white canvas, white bordered cards and compact metadata. Account names and dashboard values come from the Express backend.

## Start locally

Use Node.js 22.14 or newer. PostgreSQL and the existing backend must be running. From PowerShell:

```powershell
Set-Location C:\remote-saas\backend
npm.cmd run db:generate
npm.cmd run db:migrate
npm.cmd run dev
```

Backend development starts the API and queue worker together, so AI requests are processed automatically. In a second terminal:

```powershell
Set-Location C:\remote-saas\frontend
npm.cmd ci
npm.cmd run dev
```

Open **http://localhost:3000**. An existing development server may already be using that port; reuse it instead of starting another. Use the localhost hostname, matching the backend's configured frontend origin and cookie host. The Next.js configuration redirects `127.0.0.1` requests to the configured canonical application URL.

`.env.local` is already configured with public localhost service locations. For another checkout, copy `.env.example` to `.env.local`. Never copy database URLs, JWT secrets, SMTP credentials or AI secrets into `NEXT_PUBLIC_*` variables. Windows users can use `npm.cmd` when execution policy blocks `npm.ps1`.

For a compiled deployment:

```powershell
npm.cmd run build
npm.cmd start
```

## What is implemented

- `/register/recruiter`, `/login`, `/verify-email`, `/forgot-password`, `/reset-password`.
- Five saved onboarding steps: professional profile, company creation/invitation acceptance, branding, hiring preferences, and manual verification status.
- Actual profile/logo/cover uploads with previews, validated by the backend.
- Optional queued company-description generation with polling, retry/regeneration, review and explicit use/save.
- Role-gated `/recruiter/dashboard`, shared sidebar/header, private search, notifications, company selection, subscription usage and sign-out.
- Real statistics, verification/discovery notices, job status filters, applications, future interviews, recent messages and a fourteen-day activity chart.
- Dedicated mobile job previews, navigation drawer, skeletons, empty/error states and reduced-motion styling.

Company, team management, verification, Jobs management and Applicants are implemented with the existing backend. Applicants includes application details, retained private resumes, advisory matching, queued AI assistance, comparison, private notes and compact messaging/interview workflows. See [Applicants module](docs/APPLICANTS_MODULE.md), [Jobs module](docs/JOBS_MODULE.md) and the Company documentation for scope and verification. Full Candidate Matches, Messages, Interviews, Subscription and Settings pages remain separate phases; their navigation identifies this explicitly. Candidate and administrator routes continue enforcing their actual account role.

## Authentication and demo use

Register an account and verify the token from the configured backend mock email files (`backend/storage/mail`) or Mailpit. The email verification screen accepts the actual token; it is not an OTP flow. Reset tokens are also entered from the account email. No email account or social integration is required.

Complete your professional profile and company details, upload optional branding, select taxonomy-backed technologies, and submit for administrator verification. Pending accounts can open a clearly restricted dashboard. Publication remains enforced by the backend, and the full posting interface is outside this phase. Both company verification and recruiter approval must be completed by an administrator for publishing permissions.

Existing fictional demo recruiter accounts are `recruiter1@example.test` through `recruiter10@example.test`. Their password is the local `SEED_DEMO_PASSWORD` setting in `backend/.env`; it is not duplicated in frontend code or documentation. Optional `backend/scripts/frontend-qa-account.ts` creates a clearly fictional read-only QA account for the seeded company, using `SEED_QA_PASSWORD` or the local `SEED_DEMO_PASSWORD`, without modifying any real account.

Access tokens live in memory only. Refresh credentials remain HttpOnly. A non-authenticating, session-bound CSRF cookie enables reload restoration; the frontend never reads the refresh cookie. TanStack Query caches include account/company scope and are cleared on logout. Socket.IO disconnects on account changes. Browser Web Locks coordinate refresh rotation across tabs when supported.

## Checks

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
npm.cmd run format:check
```

The regular frontend tests cover schemas, role/onboarding redirects and the API client's refresh/error/session-isolation behavior. Backend integration tests exercise the actual PostgreSQL contract. A rendered desktop registration screen was inspected. The browser automation host was unavailable, so a full interactive frontend journey and exact viewport tests have **not** been completed; see the [implementation report](docs/IMPLEMENTATION_REPORT.md).

## Documentation

- [Frontend architecture](docs/FRONTEND_ARCHITECTURE.md)
- [API integration and known endpoint differences](docs/API_INTEGRATION.md)
- [Implementation and verification report](docs/IMPLEMENTATION_REPORT.md)

If the backend is offline, the frontend presents an error and retry action. It never substitutes sample statistics. If Ollama or the worker is offline, manual company descriptions and ordinary account/dashboard requests remain independent of the AI service.

## Company module

Phase 2 implements the Company overview, section-based profile editor, team management, private verification documents and public profile preview. Open http://localhost:3000/recruiter/company after signing in. See [the Company development report](docs/PHASE_2_COMPANY_REPORT.md) for delivered functionality, API mappings, validation and explicit limits.

## Jobs and company AI

Open http://localhost:3000/recruiter/jobs for the Jobs module. Backend `npm.cmd run dev` now starts both the API and its required queue worker. Start `npm.cmd run dev:api` or `npm.cmd run dev:worker` only when intentionally running services separately. See [Jobs module report](docs/JOBS_MODULE.md).

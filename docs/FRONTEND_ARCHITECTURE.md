# Frontend architecture

## Structure and responsibilities

```text
frontend/
  src/app/
    (public)/                     Public entry redirects to login
    (auth)/                       Shared two-column authentication shell and account routes
    recruiter/
      layout.tsx                  Backend-role and persisted-onboarding gate
      onboarding/                 Profile, company, branding, preferences, verification
      (workspace)/                Shared sidebar/header and recruiter dashboard
    job-seeker/dashboard/         Explicit role-protected future-portal notice
    admin/dashboard/              Explicit role-protected future-portal notice
    layout.tsx                    Server metadata, local font, providers, skip link
    globals.css                   Central tokens and responsive components
  src/features/auth/              Form components, validation schemas and route gate
  src/features/recruiter/
    onboarding/                   Forms, persisted query and API service
    layout/                       Sidebar, mobile drawer, header, search, account/notification menus
    dashboard/                    Typed projection, one query hook and separate cards
    applicants/                   Typed API/hooks, overview/table, details, comparison, AI and communication dialogs
  src/components/
    ui/                           Locally owned shadcn/ui Button/Card/Input primitives
    forms/                        Labels, errors and password control
    shared/                       Brand, authenticated avatar, status badges
    feedback/                     Error state and explicit future-feature dialogs
  src/providers/                  Query, auth and authenticated Socket.IO lifecycle
  src/services/api/               Bounded fetch, structured errors, single-flight refresh
  src/services/auth/              Role mapping and onboarding redirect policy
  src/stores/                     Ephemeral Zustand session/company selection
  src/types/                      Backend account, company, profile and task contracts
  src/hooks/                      Reusable debounce
  tests/                          Validation/routing and API-client tests
  docs/                           Architecture, integration and actual verification
```

Applicants routes remain lightweight. Its feature module owns scoped query keys and composes the existing workspace, shared dialogs, TanStack Table, private blob client and single Socket.IO provider. Search/filter/page state lives in the URL; only list/grid preference is persisted locally. [Applicants module](APPLICANTS_MODULE.md) documents submission snapshots, assignment policy, safe AI evidence selection and current verification limits.

Directories contain implemented functionality rather than empty placeholders. Job-seeker and administrator business features are intentionally deferred. Their route notices establish role mapping without pretending a dashboard exists.

## Technology and design system

Next.js 16 App Router and React 19 provide the application shell. Route pages/layouts are Server Components by default and import interactive feature components as needed. The root provider is client-side but does not convert server-rendered child modules into client modules automatically.

Tailwind CSS 4 uses the CSS variables in `globals.css`. Reusable components follow the locally owned shadcn/ui source pattern, with Radix Slot, Dialog and Dropdown Menu providing accessible composition and focus management. `components.json` records the component aliases and styling configuration. Geist is bundled locally through `@fontsource/geist`; rendering/building does not require a remote font server. Lucide supplies outline icons. Recharts renders actual activity records and an expandable text data table.

The dashboard follows the image's hierarchy: greeting, four statistics, verification, discovery, jobs, three recent-activity cards, and recruitment activity. The UI permits vertical scrolling. Small screens use a drawer and job previews rather than an unreadable compressed table.

## State and account boundaries

TanStack Query owns all server state. Zustand holds only ephemeral user/access-token/session phase and selected company ID. There is no persisted fake recruiter role, profile or onboarding state. Query keys include the authenticated account and company wherever records are private. Previous-company results are not used as placeholder data during a company switch.

Login calls the real backend, stores the short-lived token in memory, fetches `/auth/me`, then retrieves the persisted onboarding projection. Completed recruiters go to the dashboard; incomplete recruiters resume their required step. Candidate accounts map to `job-seeker`; administrators map to `admin`, both explicit future notices.

On reload, the provider uses the backend-owned HttpOnly refresh cookie plus its readable CSRF companion. The readable cookie is not an authentication credential. Refresh is single-flight and retried at most once per private API request; Web Locks serialize rotations across tabs where available. A generation counter prevents old private fetches from becoming valid after an account change. Logout revokes the backend session, clears local state/cache, and broadcasts a logout signal so other tabs clear themselves. Socket listeners and connections are disposed on token/account change.

Frontend gates control rendering and navigation; Express remains authoritative for roles, membership, verification, usage and resource access. Client-only gates are not presented as a replacement for server authorization. Protected static pages initially render loading UI, not embedded private recruitment data.

## Saved onboarding

React Hook Form and Zod validate account and onboarding fields. Password rules match the backend's twelve-character minimum and bcrypt's seventy-two-byte UTF-8 maximum. Requests preserve pending/error states, prevent normal duplicate button submissions and retain fields on server failure.

Professional details are saved through the recruiter profile endpoint. Company identity and optional onboarding/preferences fields are stored through Company and its bounded `details` JSON. A persisted `setupStep` directs first-time account resumption. Company creation uses existing ownership/subscription logic; joining consumes the existing email-bound invitation token. No domain-based membership is invented.

Avatar/logo/cover images upload through authenticated routes. The UI validates type/size, then the backend verifies the signature and permissions. Only successful uploads show a preview. Verification displays the actual company status, review feedback and separate recruiter approval. Supporting verification-document upload is not available in the current backend and is explicitly identified as unavailable.

AI assistance queues a named `COMPANY_DESCRIPTION` task through Express. Polling reports actual pending/running/completed/failed states, without made-up progress percentages. Completed text appears in a separate review box. Only the user's “Use this draft” action inserts it into the editor, and a later Save persists it. The browser never calls Ollama.

## Dashboard and real-time behavior

The shared dashboard query fetches `/recruiters/me/dashboard?companyId=...`. Sidebar and content reuse the same cached query key. Individual cards do not independently fetch the same projection. A status-filtered jobs view requests bounded filtered records. All chart records, applicant names, interview times, message previews and quotas are backend-derived. Empty records remain empty.

Search is debounced, company-scoped and keyboard accessible. Search result detail pages and future navigation explicitly announce the next phase. Notifications are real inbox records with a mark-all-read mutation. The subscription panel distinguishes remaining active-job slots from consumed monthly AI tasks. Current backend plans have numeric limits; the component also handles unavailable/unlimited values defensively.

Socket.IO authenticates with the current in-memory access token. Actual business events invalidate relevant dashboard/onboarding/notification queries. Reconnection revalidates these resources. A sixty-second REST refresh compensates for event types absent from the backend; it is documented rather than simulated. No dashboard query calls the model or recalculates matches. Candidate counts use only currently discoverable profiles and stored relevance records.

## Adding the next phase

Add a routed page under the appropriate role/workspace group, put business components and API functions under that role's `features` directory, and keep shared UI independent. Replace the corresponding upcoming navigation action only once its page actually works. Reuse account/company query keys, input validation, private API access and server-side permission checks. Add focused tests for new behavior, then run lint, typecheck and production build.

Future role modules should retain `CANDIDATE` as the backend role and map it to the `job-seeker` URL. Do not duplicate the application into separate Next.js projects or copy recruiter-only business logic into shared UI.

## Jobs module

Phase 3 adds `features/recruiter/jobs` and all five workspace routes. Job details and Company job links are implemented. The existing single Socket provider now invalidates Jobs and task queries alongside Company and recruiter data. See [JOBS_MODULE.md](JOBS_MODULE.md).

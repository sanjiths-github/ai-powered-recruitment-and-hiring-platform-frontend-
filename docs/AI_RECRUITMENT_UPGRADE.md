# Recruitment AI upgrade

The main visible improvement is in **Applicants → View applicant → AI assistance / interview preparation**. The application action menu and interview scheduling dialog link to it.

Recruiters select Screening, Technical, HR or Final and 30, 45 or 60 minutes. The backend queues or reuses an evidence-linked interview plan. The page displays technical questions, a practical assessment, experience/project probes, behavioral questions and clarification of missing evidence. Each prompt has its source, purpose, follow-ups, listening cues and allocated minutes. Opening and candidate-question time are included in the selected total.

The preparation view supports editable notes, clipboard copying and explicit saving through the existing private recruiter-notes API. It shows the configured model, actual processing time, pending/failure states and stale-result warnings. It preserves the black/lime/white design system, labelled controls and responsive cards. No generated text automatically changes a hiring stage, sends a message or schedules an interview.

Company description, Jobs AI creation/improvement/skill/screening tools, application summaries/resume evidence/matching explanations, candidate discovery/invitation assistance, message rewriting, cover letters, resume analysis and search interpretation were reviewed through the same backend architecture. All 17 task types were individually exercised against local Ollama using fictional evidence. Skill extraction and job generation gained stronger source-anchored contracts after the initial live review found invalid evidence. All task kinds now share source/model/settings/version-sensitive caching and clear persisted error messages.

The backend defaults to the only installed model, `llama3.2:3b`. It supports configurable extraction, drafting, analysis and interview model assignments through `OLLAMA_TASK_MODELS`. No larger model was downloaded or presumed to outperform the installed model. Authenticated capabilities are available at `/api/v1/ai/capabilities`.

The backend implementation, API contracts, configuration, security, resource decisions, testing method and remaining limitations are documented in [AI_RECRUITMENT_REVIEW.md](../../backend/docs/AI_RECRUITMENT_REVIEW.md). Actual live outputs/timing are in [ai-live-results.json](../../backend/docs/ai-live-results.json).

The live audit uses source evidence and reviewed interview prompts; it demonstrates execution/validation on those fixtures. It does not establish universal factual accuracy, an exhaustive professional benchmark or absence of recruitment bias. Recruiters remain responsible for reviewing outputs and assessing candidate answers.

## Final checks

39 frontend tests passed. Backend checks passed: 16 unit tests, 69 PostgreSQL integration tests and 1 recruitment end-to-end test. Both builds, TypeScript checks and lint passed. The live audit passed all 17 task types; individual source/output and timing records are retained in the backend report. Responsive fixture review covered 320, 768 and 1440 CSS pixels without horizontal document overflow.

// Instrumentation-only fixture workflow. Every request reaches the actual local Express backend.
(async () => {
  const qa = window.__mobileQa;
  const checks = [];
  const request = async (path, token, method = 'GET', body) => {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    if (body && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
    const response = await fetch(`/api/v1${path}`, { method, headers, credentials: 'omit', body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined });
    const result = await response.json();
    if (!response.ok || !result.success) throw new Error(`${method} ${path}: ${result.error?.message || response.status}`);
    return result.data;
  };
  try {
    const owner = await request('/auth/login', null, 'POST', { email: qa.recruiter, password: qa.password });
    const candidate = await request('/auth/login', null, 'POST', { email: qa.candidate, password: qa.password });
    const rt = owner.accessToken, ct = candidate.accessToken;
    await request(`/companies/${qa.companyId}`, rt); checks.push('company read');
    await request('/jobs?search=Mobile', null); checks.push('job search');
    await request(`/jobs/${qa.jobId}`, null); checks.push('job details');
    await request('/candidates/me', ct); checks.push('candidate profile');
    const application = await request('/applications', ct, 'POST', { jobId: qa.jobId, consent: true, coverLetter: '[MOBILE QA] Submitted through the real BlueStacks application.', answers: [] }); checks.push('candidate application');
    const apps = await request('/applications', rt);
    if (!apps.some((a) => a.id === application.id)) throw new Error('Recruiter could not see the mobile application.'); checks.push('shared PostgreSQL application');
    let current = await request(`/applications/${application.id}`, rt);
    if (['SUBMITTED','VIEWED'].includes(current.status)) current = await request(`/applications/${application.id}/status`, rt, 'PATCH', { status: 'UNDER_REVIEW' });
    if (current.status === 'UNDER_REVIEW') await request(`/applications/${application.id}/status`, rt, 'PATCH', { status: 'SHORTLISTED' });
    const context = await request(`/recruiters/interviews/context?companyId=${qa.companyId}`, rt);
    if (!context.applicants.some((a) => a.id === application.id && a.candidate.name === 'Mobile QA Candidate')) throw new Error('Applicant readiness name is missing.'); checks.push('shortlisted candidate names');
    const start = new Date(Date.now() + 3 * 86400000).toISOString();
    const created = await request('/recruiters/interviews', rt, 'POST', { applicationId: application.id, creationKey: crypto.randomUUID ? crypto.randomUUID() : '10000000-0000-4000-8000-' + String(Date.now()).slice(-12), title: '[MOBILE QA] Phone Interview', provider: 'PHONE', scheduledAt: start, timezone: 'Asia/Kolkata', duration: 30, sendCalendarInvites: false });
    await request(`/candidates/interviews/${created.id}/accept`, ct, 'POST', {});
    const accepted = await request(`/recruiters/interviews/${created.id}`, rt);
    if (accepted.candidateResponse !== 'ACCEPTED') throw new Error('Candidate acceptance did not synchronize.'); checks.push('interview and candidate acceptance');
    const revised = await request(`/recruiters/interviews/${created.id}/reschedule`, rt, 'POST', { revision: created.revision, scheduledAt: new Date(Date.now() + 4 * 86400000).toISOString(), timezone: 'UTC', duration: 30, reason: 'Fictional mobile QA reschedule' });
    await request(`/recruiters/interviews/${created.id}/cancel`, rt, 'POST', { revision: revised.revision, reason: 'Fictional mobile QA completed' }); checks.push('reschedule and cancellation');
    const conversations = await request(`/conversations?applicationId=${application.id}`, ct), conversation = conversations[0];
    if (!conversation) throw new Error('Application conversation was not created.');
    const marker = `Mobile QA message ${Date.now()}`;
    await request(`/conversations/${conversation.id}/messages`, ct, 'POST', { clientId: '10000000-0000-4000-8000-' + String(Date.now()).slice(-12), text: marker });
    const history = await request(`/conversations/${conversation.id}/messages`, rt);
    if (!history.some((m) => m.text === marker)) throw new Error('Private message was not delivered.'); checks.push('private messaging');
    await request('/notifications', rt); checks.push('notifications read');
    const capabilities = await request('/ai/capabilities', rt);
    if (!capabilities.models?.length) throw new Error('No local Ollama model is available.');
    const task = await request('/ai/tasks', rt, 'POST', { kind: 'COMPANY_DESCRIPTION', companyId: qa.companyId, text: 'This fictional software company builds React interfaces and Node.js APIs. Its engineering team maintains recruitment software and tests application workflows.' });
    let output;
    for (let n = 0; n < 90; n++) { output = await request(`/ai/tasks/${task.taskId}`, rt); if (['COMPLETED','FAILED'].includes(output.status)) break; await new Promise((resolve) => setTimeout(resolve, 2000)); }
    if (output.status !== 'COMPLETED') throw new Error('Local Ollama task did not complete: ' + output.status); checks.push('local Ollama AI completed');
    window.__mobileQaResult = { passed: true, checks, applicationId: application.id, conversationId: conversation.id, interviewId: created.id, aiTaskId: task.taskId, marker, testedAt: new Date().toISOString() };
  } catch (error) { window.__mobileQaResult = { passed: false, checks, error: error.message }; }
  delete window.__mobileQa;
})();

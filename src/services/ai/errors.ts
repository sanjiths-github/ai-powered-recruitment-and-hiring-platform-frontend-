// Keep persisted worker error codes actionable without exposing provider internals.
export function aiFailureMessage(code?: string | null) {
  if (!code) return undefined;
  const messages: Record<string, string> = {
    AI_UNAVAILABLE:
      'Ollama is unavailable or timed out. You can continue manually and retry when it is available.',
    AI_MODEL_MISSING:
      'The configured model is not installed. Ask your administrator to select an installed Ollama model.',
    AI_DISABLED: 'AI assistance is disabled. Manual editing remains available.',
    AI_INVALID_OUTPUT: 'The generated result failed validation. Review the source and retry.',
    AI_UNSUPPORTED_CLAIM:
      'The generated result contained unsupported information and was not accepted. Review the source and retry.',
    AI_SOURCE_TOO_LARGE:
      'This source exceeds the AI context budget. Use a shorter professional excerpt or ask your administrator to review the context setting.',
    AI_EVIDENCE_UNAVAILABLE:
      'There is not enough permitted professional evidence for this task. Review the original application manually.',
    APPLICATION_SOURCE_CHANGED:
      'Application evidence changed during processing. Generate an updated result.',
    MATCH_OUTDATED:
      'Matching evidence is outdated. Recalculate the match before requesting a new explanation.',
    WORKER_LEASE_EXHAUSTED:
      'Processing was interrupted repeatedly. Retry the task or ask your administrator to check the worker.',
    MEMBERSHIP_SUSPENDED:
      'Your company membership is suspended. Contact your company administrator.',
  };
  return (
    messages[code] ?? 'AI processing could not be completed. Retry or continue with manual review.'
  );
}

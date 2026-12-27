export function registerActions(registry) {
  const descriptions = {
    read_case: 'Read the active integration and environment',
    read_verdict: 'Read the recorded verdict, no new test',
    read_evidence: 'Read the first failed step and receipt evidence',
    compare_release: 'Compare the requested and advertised network names',
    list_candidates: 'Read owner-approved fixes for this failure',
    preview_candidate: 'Show the approved link preview without applying it',
  }
  for (const [name, description] of Object.entries(descriptions)) {
    registry.register({
      name,
      description,
      effect: 'read',
      inputSchema: { type: 'object', properties: {}, additionalProperties: false },
      execute: () => window.peerMendCase?.[name] ?? { status: 'no active case' },
    })
  }
}

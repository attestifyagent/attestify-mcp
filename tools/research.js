// mcp-package/tools/research.js
// MCP tool definition for attestify_research.

export const RESEARCH_TOOL_DEFINITION = {
  name:        'attestify_research',
  description: 'Run a deep research query through the Attestify Research Agent (researcher-v2). ' +
               'Returns a structured briefing with executive summary, key findings, and caveats. ' +
               'Each call is metered at $0.023 USDC and logged to the Attestify evidence ledger.',
  inputSchema: {
    type: 'object',
    properties: {
      query: {
        type:        'string',
        description: 'The research question, topic, or subject to investigate.',
      },
      url: {
        type:        'string',
        description: 'Optional source URL to include as context for the research run.',
      },
      session_id: {
        type:        'string',
        description: 'Optional session ID for conversation continuity.',
      },
    },
    required: ['query'],
  },
};

export async function callResearchTool(args, { baseUrl, apiKey }) {
  const sessionId = args.session_id || `mcp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['X-API-Key'] = apiKey;

  const res = await fetch(`${baseUrl}/api/run`, {
    method:  'POST',
    headers,
    body: JSON.stringify({
      session_id: sessionId,
      intent:     args.query,
      agent_id:   'researcher-v2',
      context:    args.url ? { url: args.url } : undefined,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`attestify_research: HTTP ${res.status} — ${err}`);
  }

  const data = await res.json();

  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        summary:     data.output,
        loop_id:     data.loop_id,
        run_id:      data.run_id,
        input_hash:  data.input_hash,
        output_hash: data.output_hash,
        price_usdc:  data.price_usdc,
        agent_id:    data.agent_id,
        receipt_url: data.receipt_url,
        created_at:  data.created_at,
      }, null, 2),
    }],
  };
}

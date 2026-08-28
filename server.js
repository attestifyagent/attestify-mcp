#!/usr/bin/env node
// mcp-package/server.js
// Attestify MCP stdio server.
//
// Exposes first-party Attestify agents as MCP tools for Claude Desktop,
// Cursor, Windsurf, and any MCP-compatible host that speaks JSON-RPC over
// stdio.
//
// Usage (Claude Desktop claude_desktop_config.json):
//   {
//     "mcpServers": {
//       "attestify": {
//         "command": "npx",
//         "args": ["-y", "attestify-mcp"],
//         "env": {
//           "ATTESTIFY_BASE_URL": "https://attestifyos.com",
//           "ATTESTIFY_API_KEY":  "<your-tenant-api-key>",
//           "TRUST_AGENT_ID":     "<optional, from npx attestify trust-init>",
//           "TRUST_PRIVATE_KEY":  "<optional, from npx attestify trust-init>"
//         }
//       }
//     }
//   }
//
// Environment variables:
//   ATTESTIFY_BASE_URL  — base URL of the deployed Attestify app
//   ATTESTIFY_API_KEY   — tenant API key, sent as X-API-Key on /api/run calls
//   TRUST_AGENT_ID      — optional. Enables the two Attestify Trust tools
//                         (attestify_trust_submit_evidence, attestify_trust_verify).
//                         Provision once via `npx attestify trust-init` —
//                         never generate a fresh agent/key per session; see
//                         tools/trust.js's header comment for why.
//   TRUST_PRIVATE_KEY   — that agent's Ed25519 private key (base64url).
//                         Only ever read here, at server startup — never
//                         sent anywhere except as a local signature.
//
// NOTE: stdout is reserved for JSON-RPC wire protocol (MCP spec).
// All diagnostic output uses console.error → stderr.

import { Server }               from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

import { RESEARCH_TOOL_DEFINITION, callResearchTool } from './tools/research.js';
import {
  TRUST_SUBMIT_EVIDENCE_TOOL_DEFINITION, callTrustSubmitEvidenceTool,
  TRUST_VERIFY_TOOL_DEFINITION, callTrustVerifyTool,
} from './tools/trust.js';

const BASE_URL         = process.env.ATTESTIFY_BASE_URL || 'https://attestifyos.com';
const API_KEY          = process.env.ATTESTIFY_API_KEY  || '';
const TRUST_AGENT_ID   = process.env.TRUST_AGENT_ID      || '';
const TRUST_PRIVATE_KEY = process.env.TRUST_PRIVATE_KEY  || '';
const TRUST_ENABLED    = Boolean(TRUST_AGENT_ID && TRUST_PRIVATE_KEY);

const server = new Server(
  { name: 'attestify', version: '0.2.0' },
  { capabilities: { tools: {} } }
);

const ALL_TOOLS = [
  RESEARCH_TOOL_DEFINITION,
  // attestify_trust_verify is public (no key needed) so it's always useful,
  // but only advertised alongside submit_evidence, at TRUST_ENABLED, to
  // keep the tool list honest about what this server can actually do —
  // a host offering "verify" with no way to ever produce a receipt of its
  // own would be a strange half-feature.
  ...(TRUST_ENABLED ? [TRUST_SUBMIT_EVIDENCE_TOOL_DEFINITION, TRUST_VERIFY_TOOL_DEFINITION] : []),
];

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return { tools: ALL_TOOLS };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  console.error(`[attestify-mcp] tool call: ${name}`, JSON.stringify(args));

  try {
    switch (name) {
      case 'attestify_research':
        return await callResearchTool(args, { baseUrl: BASE_URL, apiKey: API_KEY });
      case 'attestify_trust_submit_evidence':
        if (!TRUST_ENABLED) {
          return { content: [{ type: 'text', text: 'Trust is not configured — set TRUST_AGENT_ID and TRUST_PRIVATE_KEY in this server\'s env.' }], isError: true };
        }
        return await callTrustSubmitEvidenceTool(args, { baseUrl: BASE_URL, trustAgentId: TRUST_AGENT_ID, trustPrivateKey: TRUST_PRIVATE_KEY });
      case 'attestify_trust_verify':
        return await callTrustVerifyTool(args, { baseUrl: BASE_URL });
      default:
        return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
    }
  } catch (e) {
    console.error(`[attestify-mcp] tool error (${name}):`, e?.message || e);
    return { content: [{ type: 'text', text: `Tool execution failed: ${e?.message || String(e)}` }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[attestify-mcp] Server running on stdio. Tools registered:', ALL_TOOLS.map(t => t.name).join(', '));
}

main().catch((e) => {
  console.error('[attestify-mcp] Fatal startup error:', e);
  process.exit(1);
});

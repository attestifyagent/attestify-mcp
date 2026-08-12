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
//         "args": ["-y", "@attestifyagent/attestify-mcp"],
//         "env": {
//           "ATTESTIFY_BASE_URL": "https://attestifyos.com",
//           "ATTESTIFY_API_KEY":  "<your-tenant-api-key>"
//         }
//       }
//     }
//   }
//
// Environment variables:
//   ATTESTIFY_BASE_URL  — base URL of the deployed Attestify app
//   ATTESTIFY_API_KEY   — tenant API key, sent as X-API-Key on /api/run calls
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

const BASE_URL = process.env.ATTESTIFY_BASE_URL || 'https://attestifyos.com';
const API_KEY  = process.env.ATTESTIFY_API_KEY  || '';

const server = new Server(
  { name: 'attestify', version: '0.1.0' },
  { capabilities: { tools: {} } }
);

const ALL_TOOLS = [
  RESEARCH_TOOL_DEFINITION,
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

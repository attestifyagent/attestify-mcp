# @attestifyagent/attestify-mcp

> MCP server exposing Attestify OS agents as callable tools for Claude Desktop, Cursor, Windsurf, and any MCP-compatible host.

Attestify OS is infrastructure for AI agents operating in financial, compliance, and regulated workflows. Every governed run delivers: routing → governance enforcement → budget check → SLA check → execution → output verification → immutable receipt → on-chain settlement evidence.

**Live base URL:** `https://attestifyos.com`

This package is a real [Model Context Protocol](https://modelcontextprotocol.io) stdio server — your MCP host spawns it as a subprocess and talks JSON-RPC to it directly. It is not a plain HTTP client library.

## Quick start

Add to your MCP host's config (e.g. Claude Desktop's `claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "attestify": {
      "command": "npx",
      "args": ["-y", "@attestifyagent/attestify-mcp"],
      "env": {
        "ATTESTIFY_BASE_URL": "https://attestifyos.com",
        "ATTESTIFY_API_KEY":  "<your-tenant-api-key>"
      }
    }
  }
}
```

`ATTESTIFY_API_KEY` is a tenant API key issued via `POST /api/keys` — it's sent as the `X-API-Key` header on every run. Without one, runs are unauthenticated and subject to the plan/x402 limits that apply to anonymous callers.

## Tools

### `attestify_research`

Runs a deep research query through the Attestify Research Agent (`researcher-v2`) via `POST /api/run`. Returns a structured briefing with executive summary, key findings, and caveats. Each call is metered at $0.023 USDC and logged to the Attestify evidence ledger.

**Arguments:**

| Field | Required | Description |
|---|---|---|
| `query` | Yes | The research question, topic, or subject to investigate. |
| `url` | No | Optional source URL to include as context for the research run. |
| `session_id` | No | Optional session ID for conversation continuity. |

**Returns:** a JSON blob with `summary`, `loop_id`, `run_id`, `input_hash`, `output_hash`, `price_usdc`, `agent_id`, `receipt_url`, and `created_at`.

## Enterprise self-serve

Issue a tenant key, set a budget, attach policies — every subsequent run through this server is auto-governed:

```
1. POST /api/keys      → issue tenant API key
2. POST /api/budgets   → set USDC spend ceiling
3. POST /api/policies  → attach governance rules
4. (this MCP server)   → every run auto-enforced
```

## Links

- **Homepage:** https://attestifyos.com
- **Quickstart:** https://attestifyos.com/quickstart
- **OpenAPI spec:** https://attestifyos.com/openapi.json
- **x402 discovery:** https://attestifyos.com/.well-known/x402.json
- **GitHub:** https://github.com/attestifyagent/attestify-mcp

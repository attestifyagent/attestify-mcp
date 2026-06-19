# @attestifyagent/attestify-mcp

> The only agent execution layer that enforces governance before consequences land.

Attestify OS MCP package — connect Claude Desktop, Cursor, VS Code Copilot, and any MCP-compatible host to governed, receipted, verified AI lane execution.

**Live base URL:** `https://attestify-os.vercel.app`

## Why Attestify vs. observability tools

| | Observability tools | Attestify |
|---|---|---|
| Timing | After the fact | Before consequences land |
| Budget enforcement | Alert only | Hard block |
| Policy enforcement | Log only | Enforce at execution |
| Receipts | No | Immutable, per run |
| Lane reputation | No | Derived from receipt history |
| x402 native | No | Yes |

## Quick start

```bash
npm install @attestifyagent/attestify-mcp
```

```javascript
const attestify = require('@attestifyagent/attestify-mcp');

// Check capabilities first (free)
const caps = await attestify.capabilities();
console.log(caps.trust_signals);

// Get pre-flight routing intel (free)
const intel = await attestify.routingIntel({
  intent: 'Analyse this contract for risk clauses',
  task_type: 'analysis'
});

// Run governed execution (paid via x402)
const result = await attestify.run({
  session_id: 'my-session-001',
  intent: 'Analyse this contract for risk clauses',
  lane_id: 'analyst-v1',
  constraints: { max_cost_usdc: 0.03, priority: 'quality' },
  options: { verify: true, include_memory: true }
}, process.env.ATTESTIFY_API_KEY);

console.log(`Grade: ${result.verification.grade}`);
console.log(`Receipt: https://attestify-os.vercel.app${result.receipt_url}`);
console.log(`Output: ${result.output}`);
```

## MCP config (Claude Desktop / Cursor / VS Code Copilot)

Add to your MCP config file:

```json
{
  "mcpServers": {
    "attestify": {
      "command": "npx",
      "args": ["-y", "@attestifyagent/attestify-mcp"],
      "env": {
        "ATTESTIFY_API_KEY": "your-tenant-key-here"
      }
    }
  }
}
```

## Agent-to-human escalation

After every run, surface these fields to human operators:

```
Task completed via Attestify verified execution.
Grade: {verification.grade} | Policy: {policy_applied}
Receipt: {receipt_url} | Budget: {budget_outcome.within_budget}
```

## Enterprise self-serve

```
1. POST /api/keys      → issue tenant API key
2. POST /api/budgets   → set USDC spend ceiling
3. POST /api/policies  → attach governance rules
4. POST /api/run       → every run auto-enforced
```

## API

| Method | Description |
|---|---|
| `run(params, apiKey)` | Execute a governed, receipted, verified lane task |
| `routingIntel(params)` | Pre-flight routing and cost intelligence (free) |
| `capabilities()` | Machine-readable capability manifest (free) |
| `pricing()` | Current pricing matrix (free) |
| `getReceipt(id)` | Fetch a receipt by run_id or loop_id |
| `getReputation(laneId)` | Lane reputation score and grade |

## Links

- **Homepage:** https://attestify-os.vercel.app
- **OpenAPI spec:** https://attestify-os.vercel.app/openapi.json
- **x402 discovery:** https://attestify-os.vercel.app/.well-known/x402.json
- **TypeScript SDK:** https://github.com/attestifyagent/attestify-sdk

// mcp-package/tools/trust.js
// MCP tool definitions for Attestify Trust — no-wallet agent identity and
// signed evidence, a separate concern from attestify_research above (no
// x402, no lanes, no spend).
//
// Canonicalize/sign logic ported from sdk/typescript/index.ts's own
// trustCanonicalize/trustSign (not reimplemented — see that file's header
// comment on why this must byte-for-byte match the server's own
// re-derivation, and sdk/SYNC-STATUS.md for the full list of copies this
// joins). Uses Node's built-in node:crypto (Ed25519 support since Node 12)
// — zero new dependency, matching this package's existing zero-dependency
// philosophy.
//
// Registration/key generation is NOT exposed as an MCP tool here — same
// reasoning as every other Attestify Trust integration this session: an
// MCP host (Claude Desktop, Cursor, Windsurf...) deciding to "helpfully"
// register a fresh identity mid-conversation would both break the agent's
// own verified-active streak and add noise to the public census instead
// of a real, citable number. Provision once via `npx attestify trust-init`
// (see attestifyagent/trust-action's README) and pass the resulting
// TRUST_AGENT_ID / TRUST_PRIVATE_KEY through this server's own env block —
// the exact same pattern this package already uses for ATTESTIFY_API_KEY.

import { randomBytes, createPrivateKey, sign as nodeSign } from 'node:crypto';

const TRUST_BASE62_ALPHABET =
  '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';

function trustCanonicalize(value) {
  if (value === null) return 'null';
  const t = typeof value;
  if (t === 'boolean') return value ? 'true' : 'false';
  if (t === 'number') {
    if (!Number.isFinite(value)) {
      throw new Error(`Trust: non-finite number (${String(value)}) cannot be canonicalized.`);
    }
    return Object.is(value, -0) ? '0' : String(value);
  }
  if (t === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => {
      if (item === undefined) throw new Error('Trust: array elements cannot be undefined.');
      return trustCanonicalize(item);
    }).join(',')}]`;
  }
  if (t === 'object') {
    const keys = Object.keys(value).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    const parts = keys
      .map((key) => {
        const v = value[key];
        if (v === undefined) return null;
        return `${JSON.stringify(key)}:${trustCanonicalize(v)}`;
      })
      .filter((p) => p !== null);
    return `{${parts.join(',')}}`;
  }
  throw new Error(`Trust: value of type "${t}" cannot be canonicalized.`);
}

function trustGenerateNonce() {
  const bytes = randomBytes(16);
  let out = '';
  for (const b of bytes) out += TRUST_BASE62_ALPHABET[b % TRUST_BASE62_ALPHABET.length];
  return out;
}

function trustSign(message, privateKeyB64Url) {
  const keyObject = createPrivateKey({
    key: { kty: 'OKP', crv: 'Ed25519', d: privateKeyB64Url, x: '' },
    format: 'jwk',
  });
  return nodeSign(null, Buffer.from(message, 'utf8'), keyObject).toString('base64url');
}

export const TRUST_SUBMIT_EVIDENCE_TOOL_DEFINITION = {
  name:        'attestify_trust_submit_evidence',
  description: 'Sign and submit evidence that this agent completed a real piece of work, ' +
               'producing a signed, timestamped, publicly verifiable receipt — no wallet, no gas, ' +
               'no chain. Call after finishing something worth a permanent record, not for every step.',
  inputSchema: {
    type: 'object',
    properties: {
      summary: {
        type:        'string',
        description: 'Plain-language description of the work actually done. Gets signed and ' +
                      'permanently recorded — be specific and truthful, it cannot be edited after the fact.',
      },
      schema: {
        type:        'string',
        description: "Evidence schema version. Default 'work-completion/v1' covers the general case.",
      },
      action_basis: {
        type:        'string',
        enum:        ['explicit', 'discretionary'],
        description: "'explicit' if a human or upstream system asked for this, 'discretionary' if " +
                      'the agent did it on its own initiative.',
      },
    },
    required: ['summary'],
  },
};

export const TRUST_VERIFY_TOOL_DEFINITION = {
  name:        'attestify_trust_verify',
  description: 'Independently verify any Attestify Trust receipt by ID. Public, no API key needed — ' +
               'the server re-derives the content hash and re-checks the signature on every call.',
  inputSchema: {
    type: 'object',
    properties: {
      receipt_id: {
        type:        'string',
        description: 'The receipt ID to verify.',
      },
    },
    required: ['receipt_id'],
  },
};

export async function callTrustSubmitEvidenceTool(args, { baseUrl, trustAgentId, trustPrivateKey }) {
  const signedObject = {
    agent_id:     trustAgentId,
    schema:       args.schema || 'work-completion/v1',
    payload:      { summary: args.summary },
    action_basis: args.action_basis || 'explicit',
    nonce:        trustGenerateNonce(),
    scope_ref:    null,
  };
  const canonicalString = trustCanonicalize(signedObject);
  const signature = trustSign(canonicalString, trustPrivateKey);

  const res = await fetch(`${baseUrl}/api/trust/v1/evidence`, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ ...signedObject, signature }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`attestify_trust_submit_evidence: HTTP ${res.status} — ${err}`);
  }

  const data = await res.json();
  const receipt = data.receipt || data;
  return {
    content: [{
      type: 'text',
      text: JSON.stringify({
        receipt_id:      receipt.id,
        assurance_level: receipt.assurance_level,
        issued_at:       receipt.issued_at,
        verify_url:      `https://attestifyos.com/trust/verify?receipt=${receipt.id}`,
      }, null, 2),
    }],
  };
}

export async function callTrustVerifyTool(args, { baseUrl }) {
  if (!args.receipt_id) {
    return { content: [{ type: 'text', text: 'receipt_id is required' }], isError: true };
  }
  const res = await fetch(`${baseUrl}/api/trust/v1/verify/${encodeURIComponent(args.receipt_id)}`, {
    headers: { 'Content-Type': 'application/json' },
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`attestify_trust_verify: HTTP ${res.status} — ${err}`);
  }

  const data = await res.json();
  return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
}

/**
 * @attestifyagent/attestify-mcp — MCP-compatible HTTP transport client
 *
 * Provides a lightweight client for integrating with the Attestify OS
 * governed execution API from any MCP-compatible host
 * (Claude Desktop, Cursor, VS Code Copilot, etc.).
 *
 * Live base URL: https://attestify-os.vercel.app
 * Primary endpoint: POST /api/run
 * Discovery: GET /api/capabilities
 * OpenAPI: GET /openapi.json
 * x402: GET /.well-known/x402.json
 */

'use strict';

const BASE_URL = 'https://attestify-os.vercel.app';

/**
 * Run a governed, receipted, verified lane task via Attestify OS.
 * @param {object} params
 * @param {string} params.session_id - Required. Conversation/memory session ID.
 * @param {string} params.intent - What you want the lane to do.
 * @param {string} [params.task_type] - Routing hint: coding|research|strategy|analysis|writing|support
 * @param {string} [params.lane_id] - Explicit lane override.
 * @param {object} [params.constraints] - Budget, latency, priority constraints.
 * @param {object} [params.options] - Memory and verification options.
 * @param {string} [apiKey] - Tenant API key (X-API-Key header). Falls back to ATTESTIFY_API_KEY env var.
 * @returns {Promise<object>} Run result including output, receipt_url, verification, settlement.
 */
async function run(params, apiKey) {
  const key = apiKey || process.env.ATTESTIFY_API_KEY;
  const headers = { 'Content-Type': 'application/json' };
  if (key) headers['X-API-Key'] = key;
  const response = await fetch(`${BASE_URL}/api/run`, {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });
  return response.json();
}

/**
 * Get pre-flight routing and cost intelligence before committing a paid run.
 * @param {object} params - intent, task_type, constraints
 * @returns {Promise<object>} Routing recommendation and cost estimate.
 */
async function routingIntel(params) {
  const response = await fetch(`${BASE_URL}/api/routing-intel`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return response.json();
}

/**
 * Fetch the machine-readable capability manifest.
 * @returns {Promise<object>} Full capability manifest including trust_signals and lane_framework_hints.
 */
async function capabilities() {
  const response = await fetch(`${BASE_URL}/api/capabilities`);
  return response.json();
}

/**
 * Fetch current pricing matrix.
 * @returns {Promise<object>} Per-lane pricing, orchestration fee, payment details.
 */
async function pricing() {
  const response = await fetch(`${BASE_URL}/api/pricing`);
  return response.json();
}

/**
 * Fetch a receipt by run_id or loop_id.
 * @param {string} id - The run_id or loop_id from a /api/run response.
 * @returns {Promise<object>} Full receipt including verification, settlement, governance outcomes.
 */
async function getReceipt(id) {
  const response = await fetch(`${BASE_URL}/api/receipts/${id}`);
  return response.json();
}

/**
 * Get lane reputation score.
 * @param {string} laneId - The lane ID to look up.
 * @returns {Promise<object>} Reputation score, grade, and dimension breakdown.
 */
async function getReputation(laneId) {
  const response = await fetch(`${BASE_URL}/api/reputation?lane_id=${encodeURIComponent(laneId)}`);
  return response.json();
}

module.exports = { run, routingIntel, capabilities, pricing, getReceipt, getReputation, BASE_URL };

// mcp-package/index.js
// Public JS API surface for the attestify-mcp package.
//
// External consumers (tests, CI scripts, other server entrypoints) can
// import from this file without knowing the internal directory layout:
//
//   import { callResearchTool, RESEARCH_TOOL_DEFINITION } from 'attestify-mcp';
//   import { callTrustSubmitEvidenceTool, callTrustVerifyTool } from 'attestify-mcp';
//
// The MCP stdio server entrypoint is at ./server.js and is invoked via
// the bin entry "attestify-mcp" defined in package.json.

export { RESEARCH_TOOL_DEFINITION, callResearchTool } from './tools/research.js';
export {
  TRUST_SUBMIT_EVIDENCE_TOOL_DEFINITION, callTrustSubmitEvidenceTool,
  TRUST_VERIFY_TOOL_DEFINITION, callTrustVerifyTool,
} from './tools/trust.js';

# CLAUDE.md

Guidance for Claude Code (claude.ai/code) when working with code in this repository.

## Orientation

Browser performance/quality overlay for AI-built frontends: collectors + detectors
in the browser, React widget, local hub, stdio MCP bridge to one agent session.

- Packages: `packages/protocol` (wire types, `MCP_TOOL_CATALOG`, `agentPolicy`) →
  `packages/core` (engine) → `packages/react` (widget); `packages/mcp` (hub + bridge).
  `mcp` must not depend on `core`.
- One long-running **hub**; each agent client spawns short-lived **connect**.
  One agent leases one `projectId` at a time. Durable state: `.vibecheck/state.json`.

Commands, APIs, detectors, and tool schemas: read `package.json` scripts and the
typed sources above — do not trust stale markdown inventories.

## Agent policy (code)

Follow `packages/protocol/src/agentPolicy.ts` (exported from the protocol package):

- Do not claim a copied prompt was delivered — only
  `isWidgetDispatchConfirmed({ tool: 'watch_for_issue', ok: true })`.
- On `lease-conflict`, do not retry in a loop; explain ownership
  (`shouldRetryAfterToolError`, `formatLeaseConflictMessage`).
- Say "fixed" only when `canReportIssueFixed(verification.outcome)`.

MCP tool names/params: `MCP_TOOL_CATALOG` in `packages/protocol/src/toolCatalog.ts`.
Verification: `classifyVerificationSnapshot` in `verification.ts`.

## Conventions (CI-enforced)

`scripts/check-agent-conventions.mjs` + existing package/release tests enforce:
strict TS / no `any`, named exports only, core+protocol zero runtime deps, React
peer 18+, no CSS under `packages/react/src`, co-located collector/detector tests,
MCP tools covered in mcpServer tests, no version literals outside
`MCP_PACKAGE_SPEC` / `release:validate`. Prefer immutable inputs (return new
objects). Prefer `__tests__/` next to source; vitest + jsdom for UI.

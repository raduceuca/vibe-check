---
name: vibe-check
description: Monitor browser performance and detect AI/vibe-coding issues. Use when debugging performance problems, reviewing generated code quality, or optimizing web applications. Provides real-time metrics and communicates issues to AI agents via MCP.
user-invocable: true
---

# Vibe Check

Setup commands and detector tables live in the package READMEs and are generated
from code (`pnpm gen:docs`, `MCP_PACKAGE_SPEC`). Supported agents: Codex, Claude Code, Cursor.

## Agent workflow

1. `list_projects` → pick the project.
2. `watch_for_issue` (claims lease; max ~55s). On `watch-timeout`, call again.
3. Ask the user to click **Send to agent** once the widget shows **Agent connected**.
4. Fix from the returned issue; then `resolve_issue` (optional `wait_seconds`).
5. Report `verification.outcome` as returned. Continue watching or `release_project`.

Behavioral rules are code: `packages/protocol/src/agentPolicy.ts` and
`MCP_TOOL_CATALOG` in `toolCatalog.ts`. Never invent delivery from a copied
prompt; never retry `lease-conflict` in a loop; never say fixed unless outcome is
`fixed`.

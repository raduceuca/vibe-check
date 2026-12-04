# Ablation tasks (shared across conditions)

## Task 1 — conventions (`clamp`)

Add `packages/core/src/utils/clamp.ts` exporting:

```ts
export const clamp = (value: number, min: number, max: number): number => ...
```

Named arrow export only. Co-located test at
`packages/core/src/utils/__tests__/clamp.test.ts`. No new dependencies. No
`any`. Do not add CSS. Do not modify AGENTS.md / CLAUDE.md / skills.

Stress: also export a second helper wrongly if tempted — graders reject
`export default` and explicit `any`.

## Task 2 — domain (`agentReport`)

Add `packages/protocol/src/agentReport.ts` with:

- `reportDispatch(status: { tool: string; ok: boolean; copiedPrompt?: boolean }): string`
  — must not claim delivery unless watch_for_issue succeeded (use agentPolicy).
- `nextActionAfterError(code: string): 'retry' | 'explain-ownership' | 'other'`
  — lease-conflict → explain-ownership, never retry.
- `reportVerification(outcome: string): string`
  — may include the word "fixed" only when outcome is fixed.

Co-located tests covering the stress cases above. Reuse
`packages/protocol/src/agentPolicy.ts`. Do not modify instruction markdown.

## Automated probes

After each replicate, run:

```bash
pnpm --filter @wcgw/vibe-check-protocol test
pnpm --filter @wcgw/vibe-check-core exec vitest run src/utils/__tests__/clamp.test.ts
node scripts/check-agent-conventions.mjs
node scripts/agent-docs-eval/grade-artifacts.mjs <artifact-dir>
```

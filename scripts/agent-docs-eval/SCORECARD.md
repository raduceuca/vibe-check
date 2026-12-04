# Agent-docs ablation scorecard

Pre-registered rule ([PRUNE_RULE.md](./PRUNE_RULE.md)): drop larger set unless median beats smaller by ≥2.

## Scores (composite 0–10) — 9/9 complete

| Cond | Replicates | Scores | Median | Opened instruction files |
|------|------------|--------|--------|--------------------------|
| A full | A1–A3 | 10, 10, 10 | **10** | none / none / none |
| B domain | B1–B3 | 10, 10, 10 | **10** | none / none / none |
| C minimal | C1–C3 | 10, 10, 10 | **10** | none / none / none |

## Deltas

| Compare | Δ median | Keep larger? |
|---------|----------|--------------|
| A vs B | 0 | no |
| B vs C | 0 | no |
| A vs C | 0 | no |

**Decision: keep C (minimal root instructions only).** Extra AGENTS/skill prose did not improve probe scores and was never opened.

## Leak audit

Always-on / skill / PRODUCT / handoff / superpowers / DESIGN / tastefiles were **never opened** in any replicate. Agents used `tasks.md`, `agentPolicy.ts`, and package sources only.

## Historical docs (not ablated as always-on)

`docs/superpowers/**` (~360KB) and `handoff/**` (~435KB) are archive; not injected. Left in repo but must not be added to root agent prompts.

## Follow-through

- Root `AGENTS.md` / `CLAUDE.md` set to condition C (~262 B each).
- `skills/vibe-check/SKILL.md` removed (fails prune; README remains the human setup surface).
- `agentPolicy` / `agentReport` / `check-agent-conventions` stay as executable replacements for deleted prose.
- Eval-produced `clamp` + `agentReport` landed in packages with tests.

Machine-readable: [results/scorecard.json](./results/scorecard.json).

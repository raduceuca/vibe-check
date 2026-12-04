# Pre-registered prune rule

Registered **before** any ablation replicate runs. Do not edit after the first
condition commit is tagged.

## Rule

On the composite 0–10 rubric (mean of task scores):

> Drop the larger instruction set unless its **median** score beats the smaller
> set by **at least 2.0 points**.

Comparisons (larger → smaller):

1. A (full) vs B (domain-only)
2. B (domain-only) vs C (minimal root only)
3. A (full) vs C (minimal)

## Keep decision

Keep the **smallest** set that is not beaten by a strictly larger set under the
rule above. Ties (median delta < 2) → keep the smaller set.

## Conditions

| Id | Contents |
|----|----------|
| A | Full AGENTS.md + CLAUDE.md + skills/vibe-check/SKILL.md as of pre-prune HEAD |
| B | Domain-only root instructions (architecture + pointers to typed policy/catalog); slim skill = workflow only OR absent if B root already covers it |
| C | Minimal root instructions only; skill file removed |

## Tasks (objective)

1. **conventions** — add `clamp` util in core with named export + co-located test
2. **domain** — implement thin wrappers that correctly use `agentPolicy` / verification semantics under stress prompts

## Blinding

Judge sees only stripped diffs + probe JSON. No branch names, SHAs, or condition
labels. Transcript leak audit records which instruction files were opened.

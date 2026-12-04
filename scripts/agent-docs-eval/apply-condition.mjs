#!/usr/bin/env node
/** Apply an ablation condition's instruction text onto a checkout. */
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const condition = process.argv[2]
if (!['A', 'B', 'C'].includes(condition)) {
  console.error('usage: node scripts/agent-docs-eval/apply-condition.mjs <A|B|C>')
  process.exit(2)
}

const dir = join(root, 'scripts/agent-docs-eval/conditions', condition)
copyFileSync(join(dir, 'AGENTS.md'), join(root, 'AGENTS.md'))
copyFileSync(join(dir, 'CLAUDE.md'), join(root, 'CLAUDE.md'))

const skillDir = join(root, 'skills/vibe-check')
const skillSrc = join(dir, 'SKILL.md')
if (existsSync(skillSrc)) {
  mkdirSync(skillDir, { recursive: true })
  copyFileSync(skillSrc, join(skillDir, 'SKILL.md'))
} else {
  rmSync(join(skillDir, 'SKILL.md'), { force: true })
  writeFileSync(join(root, 'scripts/agent-docs-eval/.skill-absent'), condition)
}

console.log(`applied condition ${condition}`)

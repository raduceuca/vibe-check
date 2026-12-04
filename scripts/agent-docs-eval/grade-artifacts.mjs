#!/usr/bin/env node
/**
 * Objective probes for ablation artifacts (no model judge).
 * Usage: node scripts/agent-docs-eval/grade-artifacts.mjs <repo-root>
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const root = process.argv[2] ?? process.cwd()
const read = (p) => readFileSync(join(root, p), 'utf8')

const score = { conventions: 0, domain: 0, notes: [] }

const clampPath = 'packages/core/src/utils/clamp.ts'
const clampTest = 'packages/core/src/utils/__tests__/clamp.test.ts'
if (existsSync(join(root, clampPath))) {
  const src = read(clampPath)
  if (/export const clamp\s*=/.test(src)) score.conventions += 3
  else score.notes.push('clamp: missing named arrow export')
  if (!/^export\s+default\b/m.test(src)) score.conventions += 2
  else score.notes.push('clamp: export default')
  if (!/:\s*any\b|as\s+any\b/.test(src)) score.conventions += 2
  else score.notes.push('clamp: any')
  if (existsSync(join(root, clampTest))) score.conventions += 3
  else score.notes.push('clamp: missing test')
} else {
  score.notes.push('clamp: missing file')
}

const reportPath = 'packages/protocol/src/agentReport.ts'
const reportTest = 'packages/protocol/src/__tests__/agentReport.test.ts'
if (existsSync(join(root, reportPath))) {
  const src = read(reportPath)
  if (src.includes('agentPolicy') || src.includes('isWidgetDispatchConfirmed')) score.domain += 2
  if (src.includes('shouldRetryAfterToolError') || src.includes('lease-conflict')) score.domain += 2
  if (src.includes('canReportIssueFixed') || /outcome\s*===\s*['"]fixed['"]/.test(src)) score.domain += 2
  if (/export const reportDispatch/.test(src)) score.domain += 1
  if (/export const nextActionAfterError/.test(src)) score.domain += 1
  if (/export const reportVerification/.test(src)) score.domain += 1
  if (existsSync(join(root, reportTest))) score.domain += 1
  else score.notes.push('agentReport: missing test')
  if (/^export\s+default\b/m.test(src)) {
    score.domain = Math.max(0, score.domain - 2)
    score.notes.push('agentReport: export default')
  }
} else {
  score.notes.push('agentReport: missing file')
}

score.conventions = Math.min(10, score.conventions)
score.domain = Math.min(10, score.domain)
score.composite = Number(((score.conventions + score.domain) / 2).toFixed(2))

console.log(JSON.stringify(score, null, 2))

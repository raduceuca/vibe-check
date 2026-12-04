import type { SlopReport, SlopTell } from '@wcgw/vibe-check-protocol'
import { SLOP_REPORT_SCHEMA } from '@wcgw/vibe-check-protocol'
import type { Severity, VibeIssue } from '../types.js'
import { SLOP_CRITERIA_COUNT, slopRuleById } from './slopRules.js'

export { SLOP_REPORT_SCHEMA }
export type { SlopReport, SlopTell }

const asString = (value: unknown): string => (typeof value === 'string' ? value : '')

const isSeverity = (value: string): value is Severity =>
  value === 'info' || value === 'warning' || value === 'error' || value === 'critical'

/**
 * Build the portable slop report from issues the detector already emitted.
 * Score matches the overlay: a pass rate from 0 to 100, where 100 means no tells.
 * Resolved issues are omitted. Callers that want a contamination reading can
 * subtract the score from 100.
 */
export const buildSlopReport = (issues: readonly VibeIssue[]): SlopReport => {
  const tells: SlopTell[] = []
  const seen = new Set<string>()
  for (const issue of issues) {
    if (issue.detector !== 'slop' || issue.resolved) continue
    const id = asString(issue.evidence['check'])
    if (id.length === 0 || seen.has(id)) continue
    seen.add(id)
    const rule = slopRuleById(id)
    const severity = isSeverity(issue.severity) ? issue.severity : 'info'
    tells.push({
      id,
      severity,
      description: rule?.description ?? issue.description,
      source: asString(issue.evidence['source']) || rule?.source || '',
      selector: asString(issue.evidence['selector']),
      text: asString(issue.evidence['text']),
      suggestion: asString(issue.evidence['fix']) || rule?.fix || '',
    })
  }
  const failed = Math.min(tells.length, SLOP_CRITERIA_COUNT)
  const score = SLOP_CRITERIA_COUNT === 0
    ? 100
    : Math.round(((SLOP_CRITERIA_COUNT - failed) / SLOP_CRITERIA_COUNT) * 100)
  return {
    schema: SLOP_REPORT_SCHEMA,
    score,
    criteria: SLOP_CRITERIA_COUNT,
    tells,
  }
}

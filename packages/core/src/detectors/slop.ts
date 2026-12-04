import type { Detector } from '../types.js'
import type { AuditDetectorOptions } from '../utils/probe.js'
import { createAuditDetector } from './auditRunner.js'
import type { AuditFinding } from './auditRunner.js'
import { clipText } from './slopDom.js'
import { SLOP_RULES } from './slopRules.js'

export { SLOP_CRITERIA_COUNT, SLOP_RULES } from './slopRules.js'
export type { SlopRule } from './slopRules.js'

const runDomChecks = (): readonly AuditFinding[] => {
  if (typeof document === 'undefined') return []
  const findings: AuditFinding[] = []
  for (const rule of SLOP_RULES) {
    const hits = rule.check()
    const first = hits[0]
    if (!first) continue
    const quoted = clipText(first.text, 80)
    const where = `${first.selector}: "${quoted}"`
    const extra = hits.length > 1 ? ` ${hits.length} matches. First is ${where}.` : ` Seen at ${where}.`
    const combined = `${rule.description}${extra}`
    findings.push({
      check: rule.id,
      severity: rule.severity,
      title: rule.title,
      description: combined.length <= 580 ? combined : rule.description,
      detail: hits.length > 1 ? `${hits.length} matches. ${where}` : where,
      selector: first.selector,
      text: clipText(first.text),
      source: rule.source,
      fix: rule.fix,
    })
  }
  return findings
}

/**
 * AI-slop audit. One issue per rule that fires, with the element selector and
 * its text on the evidence. Same lifecycle as the SEO and AEO audits.
 */
export const createSlopDetector = (options?: AuditDetectorOptions): Detector =>
  createAuditDetector({
    detector: 'slop',
    delayMs: 500,
    domChecks: runDomChecks,
    options,
  })

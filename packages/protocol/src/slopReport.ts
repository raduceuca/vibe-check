// Portable AI-slop report. Not a snapshot field: core builds it from `slop`
// issues so another tool can read the same document without importing the
// widget. 100 is clean (no tells). A contamination-style reading is 100 - score.

import type { Severity } from './enums.js'

export const SLOP_REPORT_SCHEMA = 'vibecheck.slop.v1' as const

export interface SlopTell {
  /** Rule id, the same value as issue evidence.check. */
  readonly id: string
  readonly severity: Severity
  /** What the rule looks for, in the detector's own words. */
  readonly description: string
  /** Primary published source for the pattern. */
  readonly source: string
  /** CSS selector for the first matching element. */
  readonly selector: string
  /** Visible text of that element, or a short stand-in when the tell is not copy. */
  readonly text: string
  /** Fix written for a coding agent. */
  readonly suggestion: string
}

export interface SlopReport {
  readonly schema: typeof SLOP_REPORT_SCHEMA
  /**
   * Cleanliness pass rate, 0-100. Same direction as the SEO and AEO audit
   * scores: 100 means every rule passed.
   */
  readonly score: number
  /** How many rules were evaluated. */
  readonly criteria: number
  /** One entry per rule that fired. Rules that passed are omitted. */
  readonly tells: readonly SlopTell[]
}

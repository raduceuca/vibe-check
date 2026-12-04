import { describe, expect, it } from 'vitest'
import {
  canReportIssueFixed,
  isNonRetryableAgentCode,
  isWidgetDispatchConfirmed,
  shouldRetryAfterToolError,
} from '../agentPolicy.js'

describe('agentPolicy', () => {
  it('treats lease-conflict as non-retryable', () => {
    expect(isNonRetryableAgentCode('lease-conflict')).toBe(true)
    expect(shouldRetryAfterToolError('lease-conflict')).toBe(false)
    expect(shouldRetryAfterToolError('watch-timeout')).toBe(true)
  })

  it('confirms dispatch only via successful watch_for_issue', () => {
    expect(isWidgetDispatchConfirmed({ tool: 'watch_for_issue', ok: true })).toBe(true)
    expect(isWidgetDispatchConfirmed({ tool: 'watch_for_issue', ok: false })).toBe(false)
    expect(isWidgetDispatchConfirmed({ tool: 'get_detected_issues', ok: true })).toBe(false)
  })

  it('allows claiming fixed only for verification outcome fixed', () => {
    expect(canReportIssueFixed('fixed')).toBe(true)
    expect(canReportIssueFixed('still-present')).toBe(false)
    expect(canReportIssueFixed('pending')).toBe(false)
    expect(canReportIssueFixed('not-requested')).toBe(false)
  })
})

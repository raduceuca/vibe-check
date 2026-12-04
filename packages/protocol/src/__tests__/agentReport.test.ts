import { describe, expect, it } from 'vitest'
import { nextActionAfterError, reportDispatch, reportVerification } from '../agentReport.js'

describe('agentReport', () => {
  describe('reportDispatch', () => {
    it('confirms delivery only for successful watch_for_issue', () => {
      const message = reportDispatch({ tool: 'watch_for_issue', ok: true })
      expect(message.toLowerCase()).toMatch(/deliver/)
    })

    it('does not treat copiedPrompt as delivery', () => {
      const message = reportDispatch({
        tool: 'watch_for_issue',
        ok: false,
        copiedPrompt: true,
      })
      expect(message.toLowerCase()).not.toMatch(/\bdelivered\b/)
      expect(message.toLowerCase()).toMatch(/not.*deliver|copied/)
    })

    it('does not claim delivery for other tools even when ok', () => {
      const message = reportDispatch({ tool: 'get_detected_issues', ok: true, copiedPrompt: true })
      expect(message.toLowerCase()).not.toMatch(/\bdelivered\b/)
    })
  })

  describe('nextActionAfterError', () => {
    it('maps lease-conflict to explain-ownership, never retry', () => {
      expect(nextActionAfterError('lease-conflict')).toBe('explain-ownership')
      expect(nextActionAfterError('lease-conflict')).not.toBe('retry')
    })

    it('retries other retryable errors', () => {
      expect(nextActionAfterError('watch-timeout')).toBe('retry')
    })

    it('returns other for non-retryable codes that are not lease-conflict', () => {
      expect(nextActionAfterError('session-already-watching')).toBe('other')
    })
  })

  describe('reportVerification', () => {
    it('may say fixed only when outcome is fixed', () => {
      expect(reportVerification('fixed').toLowerCase()).toMatch(/\bfixed\b/)
    })

    it('must not say fixed for other outcomes', () => {
      expect(reportVerification('still-present').toLowerCase()).not.toMatch(/\bfixed\b/)
      expect(reportVerification('pending').toLowerCase()).not.toMatch(/\bfixed\b/)
      expect(reportVerification('not-requested').toLowerCase()).not.toMatch(/\bfixed\b/)
    })
  })
})

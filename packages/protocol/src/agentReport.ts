import {
  canReportIssueFixed,
  isWidgetDispatchConfirmed,
  shouldRetryAfterToolError,
} from './agentPolicy.js'

/**
 * Human-readable dispatch status. Delivery is confirmed only via successful
 * watch_for_issue — a copied prompt never counts.
 */
export const reportDispatch = (status: {
  tool: string
  ok: boolean
  copiedPrompt?: boolean
}): string => {
  if (isWidgetDispatchConfirmed({ tool: status.tool, ok: status.ok })) {
    return 'Dispatch delivered to the widget via watch_for_issue.'
  }
  if (status.copiedPrompt) {
    return 'Prompt was copied into chat; that is not confirmed delivery.'
  }
  return 'Dispatch was not confirmed.'
}

/**
 * Recommended next step after a tool error. lease-conflict must explain
 * ownership, never retry.
 */
export const nextActionAfterError = (code: string): 'retry' | 'explain-ownership' | 'other' => {
  if (code === 'lease-conflict') {
    return 'explain-ownership'
  }
  if (shouldRetryAfterToolError(code)) {
    return 'retry'
  }
  return 'other'
}

/**
 * Verification wording. May say "fixed" only when outcome is exactly fixed.
 */
export const reportVerification = (outcome: string): string => {
  if (canReportIssueFixed(outcome)) {
    return 'Issue verified fixed.'
  }
  return `Verification outcome: ${outcome}. Issue remains unresolved.`
}

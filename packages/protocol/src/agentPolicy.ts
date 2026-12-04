/**
 * Agent-facing behavioral policy that used to live only as prose in AGENTS.md /
 * skills. Coding agents (and tests) should follow these helpers instead of
 * re-deriving the rules from markdown.
 */

/** Tool / action codes where retrying in a loop cannot succeed. */
export const NON_RETRYABLE_AGENT_CODES = [
  'lease-conflict',
  'session-already-watching',
] as const

export type NonRetryableAgentCode = (typeof NON_RETRYABLE_AGENT_CODES)[number]

export const isNonRetryableAgentCode = (code: string): code is NonRetryableAgentCode =>
  (NON_RETRYABLE_AGENT_CODES as readonly string[]).includes(code)

/**
 * Whether a coding agent should retry the same MCP tool call after an error
 * code. lease-conflict must not be retried in a loop — explain ownership.
 */
export const shouldRetryAfterToolError = (code: string): boolean =>
  !isNonRetryableAgentCode(code)

/**
 * Only a successful watch_for_issue delivery confirms widget→agent dispatch.
 * Copying a prompt into chat is never delivery.
 */
export const isWidgetDispatchConfirmed = (input: {
  readonly tool: string
  readonly ok: boolean
}): boolean => input.tool === 'watch_for_issue' && input.ok === true

/**
 * Report "fixed" only when verification.outcome is exactly `fixed`.
 */
export const canReportIssueFixed = (outcome: string): boolean => outcome === 'fixed'

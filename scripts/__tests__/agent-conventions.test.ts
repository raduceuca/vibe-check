import { describe, expect, it } from 'vitest'
import { checkAgentConventions } from '../check-agent-conventions.mjs'

describe('agent conventions (ex-AGENTS.md rules)', () => {
  it('passes on the live repo', () => {
    expect(checkAgentConventions()).toEqual([])
  })
})

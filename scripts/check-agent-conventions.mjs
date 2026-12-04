#!/usr/bin/env node
/**
 * Mechanically enforceable agent-convention rules formerly stated in AGENTS.md.
 * Run via `pnpm test:tooling` (imported by scripts/__tests__/agent-conventions.test.ts)
 * or: node scripts/check-agent-conventions.mjs
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const PACKAGES = ['protocol', 'core', 'react', 'mcp']

const read = (path) => readFileSync(join(root, path), 'utf8')
const readJson = (path) => JSON.parse(read(path))

const walk = (dir, out = []) => {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === 'dist' || name === '__tests__') continue
    const path = join(dir, name)
    const st = statSync(path)
    if (st.isDirectory()) walk(path, out)
    else out.push(path)
  }
  return out
}

/**
 * @returns {string[]} human-readable problems (empty = pass)
 */
export const checkAgentConventions = () => {
  const problems = []

  // Strict TypeScript (no any via compiler; also ban explicit any in package src)
  const base = readJson('tsconfig.base.json')
  if (base.compilerOptions?.strict !== true) {
    problems.push('tsconfig.base.json must set compilerOptions.strict=true')
  }

  for (const name of PACKAGES) {
    const srcRoot = join(root, 'packages', name, 'src')
    const files = walk(srcRoot).filter((f) => /\.(ts|tsx)$/.test(f) && !/\.test\.(ts|tsx)$/.test(f))
    for (const file of files) {
      const text = readFileSync(file, 'utf8')
      const rel = relative(root, file)
      if (/^export\s+default\b/m.test(text)) {
        problems.push(`${rel}: named arrow exports only (no export default)`)
      }
      // Ban `any` type uses; allow the word in comments/strings loosely by line filter
      for (const [i, line] of text.split('\n').entries()) {
        const trimmed = line.trim()
        if (trimmed.startsWith('//') || trimmed.startsWith('*') || trimmed.startsWith('/*')) continue
        if (/\bany\b/.test(line) && /(:\s*any\b|as\s+any\b|<any>|Array<any>|Promise<any>|Record<string,\s*any>)/.test(line)) {
          problems.push(`${rel}:${i + 1}: no explicit any`)
        }
      }
    }
  }

  // Core / protocol: zero runtime dependencies
  for (const name of ['core', 'protocol']) {
    const pkg = readJson(`packages/${name}/package.json`)
    const deps = Object.keys(pkg.dependencies ?? {})
    if (deps.length > 0) {
      problems.push(`packages/${name} must have zero runtime dependencies; found ${deps.join(', ')}`)
    }
  }

  // mcp must not depend on core
  const mcp = readJson('packages/mcp/package.json')
  for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
    const deps = mcp[field] ?? {}
    if (deps['@wcgw/vibe-check-core']) {
      problems.push(`packages/mcp ${field} must not include @wcgw/vibe-check-core`)
    }
  }

  // React peer React 18+
  const react = readJson('packages/react/package.json')
  const peer = react.peerDependencies?.react
  if (typeof peer !== 'string' || !/(>=\s*18|^18)/.test(peer.replace(/\s/g, ''))) {
    problems.push(`packages/react peerDependencies.react must allow React 18+ (got ${peer ?? 'missing'})`)
  }

  // No CSS files under react src (inline styles only)
  const css = walk(join(root, 'packages/react/src')).filter((f) => /\.(css|scss|sass|less)$/.test(f))
  for (const file of css) {
    problems.push(`${relative(root, file)}: react UI must use inline styles (no CSS files)`)
  }

  // Factory modules that must have co-located tests
  const requiredTests = [
    ...readdirSync(join(root, 'packages/core/src/collectors'))
      .filter((n) => n.endsWith('.ts'))
      .map((n) => ({
        source: `packages/core/src/collectors/${n}`,
        test: `packages/core/src/collectors/__tests__/${n.replace(/\.ts$/, '.test.ts')}`,
      })),
    ...readdirSync(join(root, 'packages/core/src/detectors'))
      .filter((n) => n.endsWith('.ts') && !['index.ts', 'createIssue.ts', 'issueBook.ts', 'runStatus.ts', 'auditRunner.ts', 'slopChecks.ts', 'slopDom.ts', 'slopRules.ts', 'slopReport.ts', 'largeImages.ts', 'heavyLibrary.ts'].includes(n))
      .map((n) => ({
        source: `packages/core/src/detectors/${n}`,
        test: `packages/core/src/detectors/__tests__/${n.replace(/\.ts$/, '.test.ts')}`,
      })),
  ]

  for (const { source, test } of requiredTests) {
    if (!existsSync(join(root, source))) continue
    if (!existsSync(join(root, test))) {
      problems.push(`${source}: missing co-located test ${test}`)
    }
  }

  // MCP tools in catalog must be implemented on the bridge (registration is
  // asserted in mcpServer.test.ts against MCP_TOOL_NAMES).
  const catalog = read('packages/protocol/src/toolCatalog.ts')
  const toolNames = [...catalog.matchAll(/^\s*name:\s*'([a-z_]+)'/gm)]
    .map((m) => m[1])
    .filter((n) => n.includes('_') && !['project_id', 'issue_id', 'timeout_seconds', 'wait_seconds'].includes(n))
  const mcpServer = read('packages/mcp/src/mcpServer.ts')
  const mcpServerTest = read('packages/mcp/src/__tests__/mcpServer.test.ts')
  if (!mcpServerTest.includes('registers every catalog tool')) {
    problems.push('packages/mcp/src/__tests__/mcpServer.test.ts must assert catalog tool registration')
  }
  for (const name of toolNames) {
    if (!mcpServer.includes(name)) {
      problems.push(`MCP tool ${name} missing from packages/mcp/src/mcpServer.ts`)
    }
  }

  // AGENTS.md and CLAUDE.md stay in lockstep (title / audience line may differ)
  if (existsSync(join(root, 'AGENTS.md')) && existsSync(join(root, 'CLAUDE.md'))) {
    const normalize = (text) => text
      .replace(/^# (?:AGENTS|CLAUDE)\.md\n/, '# TITLE\n')
      .replace(
        /^Guidance for Claude Code \(claude\.ai\/code\) when working with code in this repository\.\n/m,
        'Guidance for coding agents in this repository.\n',
      )
      .replace(
        /^This file provides guidance to Claude Code \(claude\.ai\/code\) when working with code in this repository\.\n/m,
        'This file provides guidance to coding agents when working in this repository.\n',
      )
      .replace('### Claude Code Skill (`skills/vibe-check/`)', '### Skill (`skills/vibe-check/`)')
    if (normalize(read('AGENTS.md')) !== normalize(read('CLAUDE.md'))) {
      problems.push('AGENTS.md and CLAUDE.md diverge beyond their title / audience line')
    }
  }

  return problems
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('check-agent-conventions.mjs')) {
  const problems = checkAgentConventions()
  if (problems.length > 0) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  console.log('agent conventions: ok')
}

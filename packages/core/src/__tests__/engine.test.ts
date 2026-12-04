import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { VibeCheckEngine } from '../engine.js'
import type { VibeCheckConfig } from '../types.js'

// Number of elements the mocked document reports for querySelectorAll('*').
let domNodes = 100

const allDetectorsOff: VibeCheckConfig['detectors'] = {
  domBloat: false,
  duplicateRequests: false,
  consoleSpam: false,
  memoryLeak: false,
  layoutThrashing: false,
  unoptimizedImages: false,
  longTaskAttribution: false,
  resourceBloat: false,
  largeImages: false,
  webEssentials: false,
  heavyLibrary: false,
  seo: false,
  aeo: false,
  slop: false,
}

// Mock all browser APIs that collectors/detectors need
beforeEach(() => {
  vi.useFakeTimers()

  // Mock requestAnimationFrame
  let rafId = 0
  globalThis.requestAnimationFrame = vi.fn((cb: FrameRequestCallback) => {
    rafId += 1
    setTimeout(() => cb(performance.now()), 16)
    return rafId
  })
  globalThis.cancelAnimationFrame = vi.fn((id: number) => {
    clearTimeout(id)
  })

  // Mock PerformanceObserver
  globalThis.PerformanceObserver = class MockPerformanceObserver {
    static supportedEntryTypes: string[] = []
    constructor(_callback: PerformanceObserverCallback) {}
    observe() {}
    disconnect() {}
    takeRecords() {
      return []
    }
  } as unknown as typeof PerformanceObserver

  // Mock document.querySelectorAll('*') (the DOM node count); every other
  // selector, such as the widget-root lookup, runs against the real document.
  domNodes = 100
  const realQuerySelectorAll = document.querySelectorAll.bind(document)
  vi.spyOn(document, 'querySelectorAll').mockImplementation(((selector: string) =>
    selector === '*'
      ? { length: domNodes } as unknown as NodeListOf<Element>
      : realQuerySelectorAll(selector)) as typeof document.querySelectorAll)
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('VibeCheckEngine', () => {
  it('reports an unconfigured dispatch when no beacon is enabled', async () => {
    const engine = new VibeCheckEngine()
    const issue = {
      id: 'dom-1',
      detector: 'dom-bloat' as const,
      severity: 'warning' as const,
      title: 'DOM issue',
      description: 'Too many nodes',
      evidence: { nodeCount: 900 },
      timestamp: 1,
      acknowledged: false,
      resolved: false,
    }

    await expect(engine.dispatchIssue(issue)).resolves.toMatchObject({
      ok: false,
      code: 'unconfigured',
    })
  })

  it('creates with default config', () => {
    const engine = new VibeCheckEngine()
    expect(engine.isRunning()).toBe(false)
  })

  it('creates with partial config', () => {
    const engine = new VibeCheckEngine({
      beaconUrl: 'http://localhost:4200',
      detectors: {
        domBloat: false,
        consoleSpam: false,
        duplicateRequests: true,
        memoryLeak: true,
        layoutThrashing: true,
        unoptimizedImages: true,
        longTaskAttribution: true,
        resourceBloat: true,
      },
    })
    expect(engine.isRunning()).toBe(false)
  })

  it('does not detect its configured beacon traffic as duplicate application requests', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: string | URL | Request) => {
      const url = String(input)
      return url.endsWith('/status')
        ? new Response(JSON.stringify({
            projectId: 'project-a',
            state: 'no-agent',
            queueDepth: 0,
            leaseExpiresAt: null,
            conflictAt: null,
          }), { status: 200 })
        : new Response(null, { status: 200 })
    }) as typeof fetch)
    const engine = new VibeCheckEngine({
      beaconUrl: 'http://127.0.0.1:4200',
      beaconIntervalMs: 50,
      detectors: {
        domBloat: false,
        duplicateRequests: true,
        consoleSpam: false,
        memoryLeak: false,
        layoutThrashing: false,
        unoptimizedImages: false,
        longTaskAttribution: false,
        resourceBloat: false,
        largeImages: false,
        webEssentials: false,
        heavyLibrary: false,
        seo: false,
        aeo: false,
        slop: false,
      },
    })

    engine.start()
    await vi.advanceTimersByTimeAsync(150)

    expect(engine.getIssues()).toEqual([])

    engine.stop()
  })

  it('starts and stops cleanly', () => {
    const engine = new VibeCheckEngine({
      detectors: {
        domBloat: false,
        duplicateRequests: false,
        consoleSpam: false,
        memoryLeak: false,
        layoutThrashing: false,
        unoptimizedImages: false,
        longTaskAttribution: false,
        resourceBloat: false,
        largeImages: false,
        webEssentials: false,
      },
    })

    engine.start()
    expect(engine.isRunning()).toBe(true)

    engine.stop()
    expect(engine.isRunning()).toBe(false)
  })

  it('start is idempotent', () => {
    const engine = new VibeCheckEngine({
      detectors: {
        domBloat: false,
        duplicateRequests: false,
        consoleSpam: false,
        memoryLeak: false,
        layoutThrashing: false,
        unoptimizedImages: false,
        longTaskAttribution: false,
        resourceBloat: false,
        largeImages: false,
        webEssentials: false,
      },
    })

    engine.start()
    engine.start() // Should not throw or double-start
    expect(engine.isRunning()).toBe(true)

    engine.stop()
  })

  it('stop is idempotent', () => {
    const engine = new VibeCheckEngine()

    engine.stop() // Should not throw when not started
    expect(engine.isRunning()).toBe(false)
  })

  it('getSnapshot returns valid structure', () => {
    const engine = new VibeCheckEngine({
      detectors: {
        domBloat: false,
        duplicateRequests: false,
        consoleSpam: false,
        memoryLeak: false,
        layoutThrashing: false,
        unoptimizedImages: false,
        longTaskAttribution: false,
        resourceBloat: false,
        largeImages: false,
        webEssentials: false,
      },
    })

    engine.start()

    const snapshot = engine.getSnapshot()

    expect(snapshot).toHaveProperty('timestamp')
    expect(snapshot).toHaveProperty('frameRate')
    expect(snapshot).toHaveProperty('longFrames')
    expect(snapshot).toHaveProperty('webVitals')
    expect(snapshot).toHaveProperty('memory')
    expect(snapshot).toHaveProperty('resources')
    expect(snapshot).toHaveProperty('issues')
    expect(snapshot).toHaveProperty('domNodeCount')
    expect(typeof snapshot.timestamp).toBe('number')
    expect(Array.isArray(snapshot.issues)).toBe(true)

    engine.stop()
  })

  it('getSnapshot returns empty data when not started', () => {
    const engine = new VibeCheckEngine()

    const snapshot = engine.getSnapshot()

    expect(snapshot.frameRate.fps).toBe(0)
    expect(snapshot.longFrames.count).toBe(0)
    expect(snapshot.webVitals.lcp).toBeNull()
    expect(snapshot.memory).toBeNull()
    expect(snapshot.issues).toHaveLength(0)
  })

  it('getIssues returns empty array with no detectors', () => {
    const engine = new VibeCheckEngine({
      detectors: {
        domBloat: false,
        duplicateRequests: false,
        consoleSpam: false,
        memoryLeak: false,
        layoutThrashing: false,
        unoptimizedImages: false,
        longTaskAttribution: false,
        resourceBloat: false,
        largeImages: false,
        webEssentials: false,
      },
    })

    engine.start()
    expect(engine.getIssues()).toHaveLength(0)
    engine.stop()
  })

  it('clearIssues does not throw when no detectors', () => {
    const engine = new VibeCheckEngine({
      detectors: {
        domBloat: false,
        duplicateRequests: false,
        consoleSpam: false,
        memoryLeak: false,
        layoutThrashing: false,
        unoptimizedImages: false,
        longTaskAttribution: false,
        resourceBloat: false,
        largeImages: false,
        webEssentials: false,
      },
    })

    engine.start()
    expect(() => engine.clearIssues()).not.toThrow()
    engine.stop()
  })

  it('onSnapshot registers and unregisters callbacks', () => {
    const engine = new VibeCheckEngine({
      detectors: {
        domBloat: false,
        duplicateRequests: false,
        consoleSpam: false,
        memoryLeak: false,
        layoutThrashing: false,
        unoptimizedImages: false,
        longTaskAttribution: false,
        resourceBloat: false,
        largeImages: false,
        webEssentials: false,
      },
    })

    const callback = vi.fn()

    engine.start()
    const unsubscribe = engine.onSnapshot(callback)

    // Advance 500ms to trigger snapshot callback
    vi.advanceTimersByTime(500)
    expect(callback).toHaveBeenCalled()

    const callCount = callback.mock.calls.length
    unsubscribe()

    vi.advanceTimersByTime(500)
    // No more calls after unsubscribe
    expect(callback.mock.calls.length).toBe(callCount)

    engine.stop()
  })

  // SPEC-P2: clearIssues(detector) restarts that detector's observation, so a
  // fault that is still there comes back on its next check.
  it('re-raises a cleared detector issue while the fault persists', async () => {
    domNodes = 900
    const engine = new VibeCheckEngine({ detectors: { ...allDetectorsOff, domBloat: true } })

    engine.start()
    expect(engine.getIssues().map((issue) => issue.detector)).toEqual(['dom-bloat'])

    engine.clearIssues('dom-bloat')
    expect(engine.getIssues()).toEqual([])

    await vi.advanceTimersByTimeAsync(6_000)
    expect(engine.getIssues().map((issue) => issue.detector)).toEqual(['dom-bloat'])
    engine.stop()
  })

  it('clearIssues(detector) leaves other detectors alone', () => {
    domNodes = 900
    const engine = new VibeCheckEngine({ detectors: { ...allDetectorsOff, domBloat: true } })

    engine.start()
    engine.clearIssues('seo')
    expect(engine.getIssues().map((issue) => issue.detector)).toEqual(['dom-bloat'])
    engine.clearIssues()
    expect(engine.getIssues()).toEqual([])
    engine.stop()
  })

  it('domNodeCount reflects document state', () => {
    const engine = new VibeCheckEngine({
      detectors: {
        domBloat: false,
        duplicateRequests: false,
        consoleSpam: false,
        memoryLeak: false,
        layoutThrashing: false,
        unoptimizedImages: false,
        longTaskAttribution: false,
        resourceBloat: false,
        largeImages: false,
        webEssentials: false,
      },
    })

    engine.start()
    const snapshot = engine.getSnapshot()
    expect(snapshot.domNodeCount).toBe(100)
    engine.stop()
  })
})

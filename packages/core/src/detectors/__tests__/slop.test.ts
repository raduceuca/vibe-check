import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { createSlopDetector } from '../slop.js'
import { buildSlopReport } from '../slopReport.js'
import { SLOP_CRITERIA_COUNT, SLOP_RULES } from '../slopRules.js'
import { resetIssueCounter } from '../createIssue.js'
import type { VibeIssue } from '../../types.js'

type Fixture = () => void

const html = (markup: string): Fixture => () => {
  document.body.innerHTML = markup
}

const card = (id: string, text: string): string =>
  `<div id="${id}" style="border:1px solid #ddd;border-radius:12px;background:#fff">${text}</div>`

const shadowed = (id: string, text: string, shadow = '0 4px 12px rgba(0,0,0,0.08)'): string =>
  `<div id="${id}" style="border-radius:12px;box-shadow:${shadow}">${text}</div>`

const feature = (title: string): string =>
  `<div><svg viewBox="0 0 10 10"></svg><h3>${title}</h3><p>A short line about ${title}.</p></div>`

const dash = '\u2014'

const POSITIVE: Record<string, Fixture> = {
  'eyebrow-label': html(`
    <section>
      <p id="k1" style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase">Introducing</p>
      <h2 style="font-size:32px">The platform</h2>
      <p id="k2" style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase">Features</p>
      <h2 style="font-size:32px">What it does</h2>
    </section>
  `),
  'italic-headline': html(`
    <h1 id="hero" style="color:rgb(0,0,0);font-style:normal">Ship faster with <em id="accent" style="font-style:italic">clarity</em> today</h1>
  `),
  'numbered-sections': html(`
    <p id="n1">01</p><h2>Approach</h2>
    <p id="n2">02 / Build</p><h2>Build</h2>
    <h3 id="n3">03 / Ship</h3>
  `),
  'card-everywhere': html([
    card('c1', 'Ship the weekly plan without a standup.'),
    card('c2', 'Keep the notes next to the work itself.'),
    card('c3', 'See who is waiting on a review today.'),
    card('c4', 'Close the loop before the day ends.'),
    card('c5', 'Leave a trail the next person can read.'),
    card('c6', 'Stop copying the same status into chat.'),
  ].join('')),
  'cta-arrow': html(`
    <a id="a1" href="#a">Continue →</a>
    <a id="a2" href="#b">Open docs ↗</a>
    <button id="a3" type="button">Start now →</button>
  `),
  'purple-gradient': html(`
    <section id="grad" style="background-image:linear-gradient(90deg,#6366f1,#a855f7)"><h2>Platform</h2></section>
  `),
  'emoji-bullets': html(`
    <ul id="feats">
      <li>🚀 Fast deploys for the whole team</li>
      <li>✨ Clean reviews every Friday</li>
      <li>🔒 Locked down by default here</li>
    </ul>
  `),
  'generic-hero': html(`
    <section><h1 id="hero">Unlock your workflow</h1><p>Tools for the team.</p></section>
  `),
  'em-dash-heavy': html(`
    <p id="copy">Pause${dash} again${dash} and again${dash} then once more${dash} and a fifth${dash} stop.</p>
  `),
  'three-column-features': html(`
    <div id="grid" style="display:grid;grid-template-columns:100px 100.4px 99.8px">
      ${feature('Fast')}${feature('Clear')}${feature('Quiet')}
    </div>
  `),
  'uniform-chrome': html([
    shadowed('s1', 'Ship the weekly plan without a standup.'),
    shadowed('s2', 'Keep the notes next to the work itself.'),
    shadowed('s3', 'See who is waiting on a review today.'),
    shadowed('s4', 'Close the loop before the day ends.'),
    shadowed('s5', 'Leave a trail the next person can read.'),
    shadowed('s6', 'Stop copying the same status into chat.'),
    shadowed('s7', 'Write the decision where the work is.'),
    shadowed('s8', 'Drop the extra box around this note.'),
  ].join('')),
  'inter-only': () => {
    document.body.style.fontFamily = 'Inter, system-ui, sans-serif'
    document.body.innerHTML = '<h1 id="hello" style="font-family: Inter, system-ui, sans-serif">Hello there</h1>'
  },
  'trusted-by-placeholders': html(`
    <section>
      <p id="trust">Trusted by teams</p>
      <img alt="logo" src="https://placehold.co/80x40">
      <img alt="logo 2" src="https://placehold.co/80x40">
      <img alt="" src="https://picsum.photos/80/40">
      <img alt="partner" src="/logo-4.png">
    </section>
  `),
}

const NEGATIVE: Record<string, Fixture> = {
  'eyebrow-label': html(`
    <section>
      <p style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase">Introducing</p>
      <h2 style="font-size:32px">The platform</h2>
      <p style="font-size:16px">A normal sentence above the next heading.</p>
      <h2 style="font-size:32px">What it does</h2>
    </section>
  `),
  'italic-headline': html(`
    <h1 style="font-style:italic">The whole title is italic on purpose</h1>
  `),
  'numbered-sections': html(`
    <ol><li>Mix the glaze</li><li>Throw the mug</li><li>Fire the kiln</li></ol>
    <p>01</p><h2>Only one numbered label</h2>
  `),
  'card-everywhere': html([
    card('c1', 'Ship the weekly plan without a standup.'),
    card('c2', 'Keep the notes next to the work itself.'),
  ].join('')),
  'cta-arrow': html(`<a href="#a">Continue →</a><a href="#b">Read the notes</a>`),
  'purple-gradient': html(`
    <section style="background-image:linear-gradient(90deg,#1d4ed8,#60a5fa)"><h2>Blue</h2></section>
    <section style="background-image:linear-gradient(90deg,#6d28d9,#a855f7)"><h2>Purple</h2></section>
  `),
  'emoji-bullets': html(`
    <ul>
      <li>🚀 One emoji is just a sentence opener here</li>
      <li>Fast deploys for the whole team</li>
      <li>Clean reviews every Friday</li>
    </ul>
  `),
  'generic-hero': html(`
    <section><h1>Mugs that hold the heat</h1><p>Stoneware for long calls.</p></section>
    <section><h2>Unlock your workflow</h2><p>This sits lower on the page.</p></section>
  `),
  'em-dash-heavy': html(`<p>One pause${dash} and then a normal sentence.</p>`),
  'three-column-features': html(`
    <div style="display:grid;grid-template-columns:1fr 1fr">
      ${feature('Fast')}${feature('Clear')}
    </div>
  `),
  'uniform-chrome': html([
    shadowed('s1', 'Ship the weekly plan without a standup.', '0 1px 2px rgba(0,0,0,0.08)'),
    shadowed('s2', 'Keep the notes next to the work itself.', '0 8px 24px rgba(0,0,0,0.16)'),
    shadowed('s3', 'See who is waiting on a review today.'),
  ].join('')),
  'inter-only': () => {
    document.body.style.fontFamily = 'Inter, system-ui, sans-serif'
    document.body.innerHTML = '<h1 id="hello" style="font-family: Fraunces, serif">Hello there</h1>'
  },
  'trusted-by-placeholders': html(`
    <section>
      <p>Trusted by teams</p>
      <img alt="Stripe" src="/logos/stripe.svg">
      <img alt="Notion" src="/logos/notion.svg">
      <img alt="Vercel" src="/logos/vercel.svg">
      <img alt="Linear" src="/logos/linear.svg">
    </section>
  `),
}

describe('slop rules', () => {
  beforeEach(() => {
    document.body.innerHTML = ''
    document.body.removeAttribute('style')
  })

  afterEach(() => {
    document.body.innerHTML = ''
    document.body.removeAttribute('style')
  })

  it('covers every rule with a positive and a negative fixture', () => {
    const ids = SLOP_RULES.map((rule) => rule.id).sort()
    expect(Object.keys(POSITIVE).sort()).toEqual(ids)
    expect(Object.keys(NEGATIVE).sort()).toEqual(ids)
  })

  it('gives every rule an id, an https source, a severity, and a fix', () => {
    const ids = new Set<string>()
    for (const rule of SLOP_RULES) {
      expect(rule.id.length).toBeGreaterThan(0)
      expect(ids.has(rule.id)).toBe(false)
      ids.add(rule.id)
      expect(rule.description.length).toBeGreaterThan(20)
      expect(rule.source.startsWith('https://')).toBe(true)
      expect(rule.sources[0]).toBe(rule.source)
      expect(rule.fix.length).toBeGreaterThan(20)
      expect(rule.caveat.length).toBeGreaterThan(10)
      expect(['info', 'warning', 'error', 'critical']).toContain(rule.severity)
    }
    expect(SLOP_CRITERIA_COUNT).toBe(SLOP_RULES.length)
  })

  it.each(SLOP_RULES.map((rule) => rule.id))('%s flags its positive fixture with a selector and text', (id) => {
    POSITIVE[id]!()
    const rule = SLOP_RULES.find((item) => item.id === id)!
    const hits = rule.check()
    expect(hits.length).toBeGreaterThan(0)
    const first = hits[0]!
    expect(first.text.length).toBeGreaterThan(0)
    const found = document.querySelector(first.selector)
    expect(found).not.toBeNull()
    expect(found?.textContent ?? '').toContain(first.text.slice(0, 24))
  })

  it.each(SLOP_RULES.map((rule) => rule.id))('%s stays quiet on its negative fixture', (id) => {
    NEGATIVE[id]!()
    const rule = SLOP_RULES.find((item) => item.id === id)!
    expect(rule.check()).toEqual([])
  })

  it('ignores the same tells inside the widget', () => {
    document.body.innerHTML = `
      <div data-wcgw>
        <p style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase">Introducing</p>
        <h2 style="font-size:32px">The platform</h2>
        <p style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase">Features</p>
        <h2 style="font-size:32px">What it does</h2>
        <a href="#a">Continue →</a>
        <a href="#b">Open docs ↗</a>
        <button type="button">Start now →</button>
        <p>Pause${dash} again${dash} and again${dash} then once more${dash} and a fifth${dash} stop.</p>
      </div>
    `
    for (const id of ['eyebrow-label', 'cta-arrow', 'em-dash-heavy']) {
      const rule = SLOP_RULES.find((item) => item.id === id)!
      expect(rule.check()).toEqual([])
    }
  })

  it('does not treat a normal-styled em as an italic accent', () => {
    document.body.innerHTML = '<h1 style="font-style:normal">Meet <em style="font-style:normal">Product</em> today</h1>'
    const rule = SLOP_RULES.find((item) => item.id === 'italic-headline')!
    expect(rule.check()).toEqual([])
  })

  it('accepts 01 02 03 nested inside headings', () => {
    document.body.innerHTML = `
      <h2><span id="n1">01</span> Research</h2>
      <h2><span id="n2">02</span> Build</h2>
      <h2><span id="n3">03</span> Ship</h2>
    `
    const hits = SLOP_RULES.find((item) => item.id === 'numbered-sections')!.check()
    expect(hits.map((hit) => hit.text)).toEqual(['01', '02', '03'])
  })

  it('does not treat unequal fr tracks or a six-column repeat as three equal columns', () => {
    const rule = SLOP_RULES.find((item) => item.id === 'three-column-features')!
    const cells = feature('Fast') + feature('Clear') + feature('Quiet')
    document.body.innerHTML = `<div style="display:grid;grid-template-columns:1fr 2fr 1fr">${cells}</div>`
    expect(rule.check()).toEqual([])
    document.body.innerHTML = `<div style="display:grid;grid-template-columns:repeat(3, 100px 200px)">${cells}</div>`
    expect(rule.check()).toEqual([])
  })

  it('ignores a hidden hero and still checks a later visible one', () => {
    document.body.innerHTML = `
      <div hidden><h1>Unlock your workflow</h1></div>
      <section><h1>Mugs that hold the heat</h1><p>Stoneware for long calls.</p></section>
    `
    expect(SLOP_RULES.find((item) => item.id === 'generic-hero')!.check()).toEqual([])
  })

  it('names body when the purple gradient is on the document body', () => {
    document.body.style.backgroundImage = 'linear-gradient(90deg, #6366f1, #a855f7)'
    document.body.innerHTML = '<p id="page">A page</p>'
    const hits = SLOP_RULES.find((item) => item.id === 'purple-gradient')!.check()
    expect(hits[0]?.selector).toBe('body')
  })

  it('keeps looking after a real Trusted by strip', () => {
    document.body.innerHTML = `
      <section>
        <p>Trusted by teams</p>
        <img alt="Stripe" src="/logos/stripe.svg">
        <img alt="Notion" src="/logos/notion.svg">
        <img alt="Vercel" src="/logos/vercel.svg">
        <img alt="Linear" src="/logos/linear.svg">
      </section>
      <section>
        <p id="fake">Trusted by partners</p>
        <svg></svg><svg></svg><svg></svg><svg></svg>
      </section>
    `
    const hits = SLOP_RULES.find((item) => item.id === 'trusted-by-placeholders')!.check()
    expect(hits[0]?.selector).toBe('#fake')
  })
})

describe('slop detector', () => {
  beforeEach(() => {
    resetIssueCounter()
    vi.useFakeTimers()
    document.body.innerHTML = ''
    document.body.removeAttribute('style')
  })

  afterEach(() => {
    vi.useRealTimers()
    document.body.innerHTML = ''
    document.body.removeAttribute('style')
  })

  const run = (): ReturnType<typeof createSlopDetector> => {
    const detector = createSlopDetector()
    detector.start()
    vi.advanceTimersByTime(500)
    return detector
  }

  it('is named slop', () => {
    expect(createSlopDetector().name).toBe('slop')
  })

  it('emits one issue per tell, with selector and text', () => {
    POSITIVE['eyebrow-label']!()
    const detector = run()
    const issues = detector.getIssues()
    const issue = issues.find((item) => item.evidence['check'] === 'eyebrow-label')
    expect(issue).toBeDefined()
    expect(issue?.evidence['selector']).toBe('#k1')
    expect(issue?.evidence['text']).toContain('Introducing')
    expect(issue?.evidence['source']).toContain('https://')
    expect(String(issue?.evidence['fix']).length).toBeGreaterThan(10)
    expect(issues.filter((item) => item.evidence['check'] === 'eyebrow-label')).toHaveLength(1)
    detector.stop()
  })

  it('keeps one issue per rule when several tells are on the page', () => {
    document.body.innerHTML = `
      <section>
        <p id="k1" style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase">Introducing</p>
        <h2 style="font-size:32px">The platform</h2>
        <p id="k2" style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase">Features</p>
        <h2 style="font-size:32px">What it does</h2>
        <a href="#a">Continue →</a>
        <a href="#b">Open docs ↗</a>
        <button type="button">Start now →</button>
      </section>
    `
    const detector = run()
    const checks = detector.getIssues().map((issue) => issue.evidence['check'])
    expect(checks).toContain('eyebrow-label')
    expect(checks).toContain('cta-arrow')
    expect(new Set(checks).size).toBe(checks.length)
    detector.stop()
  })

  it('stays quiet on a plain page', () => {
    document.body.innerHTML = `
      <section>
        <h1>Mugs that hold the heat</h1>
        <p>Stoneware for long calls, thrown in small batches.</p>
        <a href="#shop">Shop the spring glazes</a>
      </section>
    `
    const detector = run()
    expect(detector.getIssues()).toEqual([])
    detector.stop()
  })
})

describe('buildSlopReport', () => {
  it('scores cleanliness the same way as the other audits', () => {
    const issue = {
      id: 'slop-1',
      detector: 'slop',
      severity: 'warning',
      title: 'Small caps labels above headings',
      description: 'A short line of spaced capitals sits above a heading.',
      evidence: {
        check: 'eyebrow-label',
        selector: '#k1',
        text: 'Introducing',
        source: 'https://contralabs.com/research/frontier-design-benchmark',
        fix: 'Remove the label.',
      },
      timestamp: 1,
      acknowledged: false,
      resolved: false,
    } satisfies VibeIssue
    const report = buildSlopReport([issue])
    expect(report.schema).toBe('vibecheck.slop.v1')
    expect(report.criteria).toBe(SLOP_CRITERIA_COUNT)
    expect(report.score).toBe(Math.round(((SLOP_CRITERIA_COUNT - 1) / SLOP_CRITERIA_COUNT) * 100))
    expect(report.tells).toEqual([
      {
        id: 'eyebrow-label',
        severity: 'warning',
        description: expect.stringContaining('93%'),
        source: 'https://contralabs.com/research/frontier-design-benchmark',
        selector: '#k1',
        text: 'Introducing',
        suggestion: 'Remove the label.',
      },
    ])
  })

  it('returns a perfect score when nothing fired', () => {
    const report = buildSlopReport([])
    expect(report.score).toBe(100)
    expect(report.tells).toEqual([])
  })
})

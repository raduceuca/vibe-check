// Deterministic DOM checks. Each one returns hits or nothing. Thresholds live
// here so a single weak match stays quiet.

import type { SlopHit } from './slopDom.js'
import {
  clipText,
  firstFamily,
  fontSizePx,
  inWidget,
  isHidden,
  isInterFamily,
  isPurpleBlueGradient,
  letterSpacingEm,
  pageElements,
  paintValue,
  selectorFor,
  visibleText,
} from './slopDom.js'

const hit = (el: Element, text?: string): SlopHit => ({
  selector: selectorFor(el),
  text: clipText(text ?? visibleText(el)),
})

const isAllCaps = (text: string): boolean => {
  const letters = text.replace(/[^A-Za-z]/g, '')
  return letters.length >= 2 && letters === letters.toUpperCase()
}

export const checkEyebrowLabel = (): readonly SlopHit[] => {
  const hits: SlopHit[] = []
  for (const heading of pageElements('h1, h2, h3')) {
    const prev = heading.previousElementSibling
    if (!prev || inWidget(prev)) continue
    if (prev.closest('a, button, nav, [role="navigation"]')) continue
    const text = visibleText(prev)
    if (text.length < 2 || text.length > 36) continue
    const label = getComputedStyle(prev)
    const head = getComputedStyle(heading)
    const upper = label.textTransform === 'uppercase' || isAllCaps(text)
    if (!upper) continue
    const size = fontSizePx(label.fontSize)
    const headSize = fontSizePx(head.fontSize)
    if (size >= headSize) continue
    const tracked = letterSpacingEm(label.letterSpacing, size) >= 0.08 || size <= 13
    if (!tracked) continue
    hits.push(hit(prev, text))
  }
  return hits.length >= 2 ? hits : []
}

export const checkItalicHeadline = (): readonly SlopHit[] => {
  const h1 = pageElements('h1')[0]
  if (!h1) return []
  const full = visibleText(h1)
  if (full.length < 4) return []
  const head = getComputedStyle(h1)
  const wholeItalic = head.fontStyle === 'italic'
  for (const el of Array.from(h1.querySelectorAll('em, i, span, strong, b, mark'))) {
    if (inWidget(el)) continue
    const text = visibleText(el)
    if (text.length < 2 || text.length >= full.length) continue
    const cs = getComputedStyle(el)
    const italic = !wholeItalic && cs.fontStyle === 'italic'
    const colored = cs.color !== '' && head.color !== '' && cs.color !== head.color
    if (italic || colored) return [hit(el, text)]
  }
  return []
}

const SECTION_INDEX = /^0([1-9])(?:\s*(?:\/|\||·|-|\.)\s*\S.*)?$/

export const checkNumberedSections = (): readonly SlopHit[] => {
  const found = new Map<number, SlopHit>()
  for (const el of pageElements('p, span, div, small, h2, h3, h4')) {
    if (el.closest('ol, nav')) continue
    if (el.children.length > 2) continue
    const text = visibleText(el)
    if (text.length > 40) continue
    const match = text.match(SECTION_INDEX)
    if (!match) continue
    const nearHeading = el.nextElementSibling !== null && /^H[1-6]$/.test(el.nextElementSibling.tagName)
    const isHeading = /^H[2-4]$/.test(el.tagName)
    const insideHeading = el.parentElement !== null && /^H[1-6]$/.test(el.parentElement.tagName)
    if (!nearHeading && !isHeading && !insideHeading) continue
    const n = Number(match[1])
    if (!found.has(n)) found.set(n, hit(el, text))
  }
  if (found.has(1) && found.has(2) && found.has(3)) {
    return [found.get(1)!, found.get(2)!, found.get(3)!]
  }
  return []
}

const cardish = (el: Element): boolean => {
  if (!['DIV', 'ARTICLE', 'LI', 'SECTION'].includes(el.tagName)) return false
  if (el.closest('a, button, nav')) return false
  const text = visibleText(el)
  if (text.length < 24 || text.length > 220) return false
  if (el.querySelectorAll('*').length > 8) return false
  const cs = getComputedStyle(el)
  const radius = parseFloat(cs.borderRadius)
  if (!Number.isFinite(radius) || radius < 8) return false
  const border = parseFloat(cs.borderTopWidth)
  const hasBorder = Number.isFinite(border) && border >= 1 && cs.borderTopStyle !== 'none'
  const shadow = cs.boxShadow !== '' && cs.boxShadow !== 'none'
  return hasBorder || shadow
}

export const checkCardsEverywhere = (): readonly SlopHit[] => {
  const cards = pageElements('div, article, li, section').filter(cardish)
  const leaves = cards.filter((card) => !cards.some((other) => other !== card && card.contains(other)))
  return leaves.length >= 6 ? leaves.map((el) => hit(el)) : []
}

const ARROW_END = /(?:→|↗)\s*$/u

export const checkCtaArrows = (): readonly SlopHit[] => {
  const hits = pageElements('a, button').filter((el) => {
    const text = visibleText(el)
    return text.length > 0 && text.length <= 80 && ARROW_END.test(text)
  })
  return hits.length >= 3 ? hits.map((el) => hit(el)) : []
}

const SURFACES = new Set(['BODY', 'SECTION', 'HEADER', 'MAIN', 'FOOTER', 'DIV', 'ARTICLE'])

export const checkPurpleGradient = (): readonly SlopHit[] => {
  const hits: SlopHit[] = []
  const nodes = [document.body, ...pageElements('section, header, main, footer, div, article')]
  for (const el of nodes) {
    if (!el || inWidget(el) || el.closest('a, button')) continue
    if (!SURFACES.has(el.tagName)) continue
    if (!isPurpleBlueGradient(paintValue(el))) continue
    const text = visibleText(el)
    hits.push(hit(el, text.length > 0 ? text : 'purple gradient'))
    break
  }
  return hits
}

const EMOJI_START = /^\p{Extended_Pictographic}/u

export const checkEmojiBullets = (): readonly SlopHit[] => {
  const lists = pageElements('ul, ol')
  for (const list of lists) {
    const items = Array.from(list.children).filter((el) => el.tagName === 'LI' && !inWidget(el))
    const hits = items.filter((el) => EMOJI_START.test(visibleText(el)))
    if (hits.length >= 3) return hits.map((el) => hit(el))
  }
  for (const parent of pageElements('div, section')) {
    if (parent.querySelector(':scope > ul, :scope > ol')) continue
    const kids = Array.from(parent.children).filter((el) => !inWidget(el))
    if (kids.length < 3 || kids.length > 8) continue
    const hits = kids.filter((el) => EMOJI_START.test(visibleText(el)))
    if (hits.length >= 3 && hits.length / kids.length >= 0.6) return hits.map((el) => hit(el))
  }
  return []
}

const HERO_PHRASE = /\b(?:unlock|supercharge|seamless|elevate|unleash|revolutionize|revolutionise|next-gen|next gen|powerful solution|transformative platform)\b/i

export const checkGenericHero = (): readonly SlopHit[] => {
  const h1 = pageElements('h1')[0]
  if (!h1) return []
  const section = h1.closest('section, header')
  const scope = section && visibleText(section).length < 900 ? section : null
  const nodes: Element[] = []
  if (scope) {
    for (const el of Array.from(scope.querySelectorAll('h1, h2, p, a, button'))) {
      if (!inWidget(el)) nodes.push(el)
    }
  } else {
    nodes.push(h1)
    let sib = h1.nextElementSibling
    let steps = 0
    while (sib && steps < 4 && !/^H[1-3]$/.test(sib.tagName)) {
      if (!inWidget(sib)) nodes.push(sib)
      sib = sib.nextElementSibling
      steps += 1
    }
  }
  for (const el of nodes) {
    const text = visibleText(el)
    if (HERO_PHRASE.test(text)) return [hit(el, text)]
  }
  return []
}

const EM_DASH = '\u2014'

export const checkEmDashHeavy = (): readonly SlopHit[] => {
  if (!document.body) return []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  let count = 0
  let sample: Element | null = null
  let sampleText = ''
  while (walker.nextNode()) {
    const node = walker.currentNode
    const parent = node.parentElement
    if (!parent || inWidget(parent) || isHidden(parent) || parent.closest('pre, code, script, style, textarea')) continue
    const text = node.textContent ?? ''
    let n = 0
    for (let i = 0; i < text.length; i += 1) if (text.charCodeAt(i) === EM_DASH.charCodeAt(0)) n += 1
    if (n === 0) continue
    if (sample === null) {
      sample = parent
      sampleText = text
    }
    count += n
  }
  return count >= 5 && sample ? [hit(sample, sampleText)] : []
}

const hasIcon = (el: Element): boolean =>
  el.querySelector('svg, img') !== null || EMOJI_START.test(visibleText(el))

const hasHeading = (el: Element): boolean => el.querySelector('h2, h3, h4') !== null

const tracksLookEqual = (parts: readonly string[]): boolean => {
  if (parts.length !== 3) return false
  if (parts[0] === parts[1] && parts[1] === parts[2]) return true
  // 1fr and 2fr are proportions. The one-pixel slack is only for resolved px
  // tracks, where equal columns round a fraction apart.
  if (!parts.every((part) => part.endsWith('px'))) return false
  const nums = parts.map((part) => parseFloat(part))
  if (nums.some((n) => !Number.isFinite(n))) return false
  const max = Math.max(nums[0]!, nums[1]!, nums[2]!)
  const min = Math.min(nums[0]!, nums[1]!, nums[2]!)
  return max - min <= 1
}

const equalThreeTracks = (el: Element): boolean => {
  const cs = getComputedStyle(el)
  const inline = el.getAttribute('style') ?? ''
  const inlineDisplay = /display:\s*inline-grid/i.test(inline)
    ? 'inline-grid'
    : /display:\s*grid/i.test(inline) ? 'grid' : ''
  const display = cs.display === 'grid' || cs.display === 'inline-grid' ? cs.display : inlineDisplay
  if (display !== 'grid' && display !== 'inline-grid') return false
  // repeat(3, 1fr) is three columns. repeat(3, 100px 200px) is six.
  if (/grid-template-columns:\s*repeat\(\s*3\s*,\s*(?:minmax\([^)]*\)|[\d.]+[a-z%]*)\s*\)/i.test(inline)) return true
  if (/grid-template-columns:\s*(?:1fr\s+){2}1fr\b/i.test(inline)) return true
  const inlineCols = inline.match(/grid-template-columns:\s*([^;]+)/i)?.[1] ?? ''
  const inlineParts = inlineCols.trim().split(/\s+/).filter((part) => part.length > 0)
  if (tracksLookEqual(inlineParts)) return true
  const parts = cs.gridTemplateColumns.split(/\s+/).filter((part) => part.length > 0 && part !== '/')
  return tracksLookEqual(parts)
}

export const checkThreeColumnFeatures = (): readonly SlopHit[] => {
  for (const grid of pageElements('div, section, ul')) {
    if (grid.closest('nav, header')) continue
    if (!equalThreeTracks(grid)) continue
    const kids = Array.from(grid.children).filter((el) => !inWidget(el))
    if (kids.length !== 3) continue
    if (!kids.every((el) => hasIcon(el) && hasHeading(el))) continue
    return kids.map((el) => hit(el))
  }
  return []
}

export const checkUniformChrome = (): readonly SlopHit[] => {
  const groups = new Map<string, Element[]>()
  for (const el of pageElements('div, article, li, section')) {
    if (el.closest('a, button, nav')) continue
    const text = visibleText(el)
    if (text.length < 24 || text.length > 220) continue
    if (el.querySelectorAll('*').length > 8) continue
    const cs = getComputedStyle(el)
    const radius = parseFloat(cs.borderRadius)
    if (!Number.isFinite(radius) || radius <= 0) continue
    if (cs.boxShadow === '' || cs.boxShadow === 'none') continue
    const key = `${cs.borderRadius}|${cs.boxShadow}`
    const list = groups.get(key)
    if (list) list.push(el)
    else groups.set(key, [el])
  }
  let best: readonly Element[] = []
  for (const list of groups.values()) if (list.length > best.length) best = list
  return best.length >= 8 ? best.map((el) => hit(el)) : []
}

export const checkInterOnly = (): readonly SlopHit[] => {
  if (!document.body) return []
  const bodyFamily = firstFamily(getComputedStyle(document.body).fontFamily)
  if (!isInterFamily(bodyFamily)) return []
  const headings = pageElements('h1, h2, h3')
  if (headings.length === 0) return []
  const allInter = headings.every((el) => {
    const family = firstFamily(getComputedStyle(el).fontFamily)
    return family === '' || isInterFamily(family)
  })
  if (!allInter) return []
  const first = headings[0]!
  return [hit(first, visibleText(first) || 'Inter')]
}

const TRUSTED = /^trusted by\b/i
const GENERIC_ALT = /^(logo|placeholder|client|company|brand|partner|image)(\s*\d+)?$/i
const PLACEHOLDER_SRC = /placeholder|placehold\.co|picsum|dummyimage|via\.placeholder|placekitten|fakeimg|unsplash\.com\/random/i

const isPlaceholderLogo = (el: Element): boolean => {
  const name = el.localName
  if (name === 'img') {
    const alt = (el.getAttribute('alt') ?? '').trim()
    const src = el.getAttribute('src') ?? ''
    return alt === '' || GENERIC_ALT.test(alt) || PLACEHOLDER_SRC.test(src)
  }
  if (name === 'svg') {
    const label = (el.getAttribute('aria-label') ?? el.querySelector('title')?.textContent ?? '').trim()
    return label === '' || GENERIC_ALT.test(label)
  }
  return false
}

export const checkTrustedByPlaceholders = (): readonly SlopHit[] => {
  const labels = pageElements('p, h2, h3, span, figcaption, div').filter((el) => {
    const text = visibleText(el)
    return text.length > 0 && text.length < 60 && TRUSTED.test(text) && el.querySelectorAll('*').length < 4
  })
  for (const label of labels) {
    const region = label.closest('section, footer, header') ?? label.parentElement
    if (!region) continue
    const logos = Array.from(region.querySelectorAll('img, svg')).filter((el) => !inWidget(el) && !isHidden(el))
    const placeholders = logos.filter(isPlaceholderLogo)
    if (logos.length < 4 || placeholders.length < 3) continue
    return [hit(label, visibleText(label))]
  }
  return []
}

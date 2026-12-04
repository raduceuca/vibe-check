// DOM helpers for the slop rules. Read-only. The widget renders under
// [data-wcgw], including the annotation layer, so it is never part of the page.

const WIDGET = '[data-wcgw]'

export interface SlopHit {
  readonly selector: string
  readonly text: string
}

export const inWidget = (el: Element): boolean => el.closest(WIDGET) !== null

// Hidden copy is not a tell. Walk ancestors because a display:none parent hides
// its children even when the child's own display is not none.
export const isHidden = (el: Element): boolean => {
  let node: Element | null = el
  while (node) {
    if (node.hasAttribute('hidden') || node.getAttribute('aria-hidden') === 'true') return true
    const style = getComputedStyle(node)
    if (style.display === 'none' || style.visibility === 'hidden') return true
    node = node.parentElement
  }
  return false
}

const textOf = (node: Node, root: Element): string => {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? ''
  if (node.nodeType !== Node.ELEMENT_NODE) return ''
  const el = node as Element
  if (el !== root && (inWidget(el) || isHidden(el))) return ''
  let out = ''
  for (const child of el.childNodes) out += textOf(child, root)
  return out
}

export const visibleText = (el: Element): string =>
  textOf(el, el).replace(/\s+/g, ' ').trim()

export const clipText = (text: string, max = 140): string => {
  const clean = text.replace(/"/g, "'").replace(/\s+/g, ' ').trim()
  return clean.length > max ? `${clean.slice(0, max - 3)}...` : clean
}

export const selectorFor = (el: Element): string => {
  if (el.id) {
    const id = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(el.id) : el.id
    return `#${id}`
  }
  if (el === document.body) return 'body'
  const parts: string[] = []
  let node: Element | null = el
  while (node && node !== document.body && node.parentElement && parts.length < 4) {
    let part = node.tagName.toLowerCase()
    const parent: Element = node.parentElement
    const siblings = Array.from(parent.children).filter((child) => child.tagName === node!.tagName)
    if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(node) + 1})`
    parts.unshift(part)
    node = node.parentElement
  }
  return parts.join(' > ')
}

export const fontSizePx = (value: string): number => {
  const v = value.trim()
  if (v.endsWith('px')) return parseFloat(v)
  if (v.endsWith('rem') || v.endsWith('em')) return parseFloat(v) * 16
  const n = parseFloat(v)
  return Number.isFinite(n) && n > 0 ? n : 16
}

export const letterSpacingEm = (value: string, sizePx: number): number => {
  const v = value.trim()
  if (v === '' || v === 'normal') return 0
  if (v.endsWith('em')) return parseFloat(v)
  if (v.endsWith('px')) return sizePx > 0 ? parseFloat(v) / sizePx : 0
  return 0
}

export const firstFamily = (stack: string): string => {
  const raw = stack.split(',')[0]?.trim().replace(/^["']|["']$/g, '') ?? ''
  return raw.toLowerCase()
}

export const isInterFamily = (name: string): boolean => name === 'inter' || name === 'inter var'

// CSS Color 3 keywords, not framework palette tokens. Computed styles usually
// arrive as rgb(); these names only matter when a gradient string still says
// the keyword. CSS indigo is a purple, so it must not count as a blue stop.
const NAMED_RGB: Readonly<Record<string, readonly [number, number, number]>> = {
  blue: [0, 0, 255],
  indigo: [75, 0, 130],
  purple: [128, 0, 128],
  violet: [238, 130, 238],
  blueviolet: [138, 43, 226],
  mediumslateblue: [123, 104, 238],
  mediumpurple: [147, 112, 219],
  slateblue: [106, 90, 205],
  darkviolet: [148, 0, 211],
  rebeccapurple: [102, 51, 153],
}

export const rgbToHsl = (
  r: number,
  g: number,
  b: number,
): { readonly h: number; readonly s: number; readonly l: number } => {
  const R = r / 255
  const G = g / 255
  const B = b / 255
  const max = Math.max(R, G, B)
  const min = Math.min(R, G, B)
  const l = (max + min) / 2
  const d = max - min
  if (d === 0) return { h: 0, s: 0, l }
  const s = d / (1 - Math.abs(2 * l - 1))
  let h = 0
  if (max === R) h = 60 * (((G - B) / d) % 6)
  else if (max === G) h = 60 * ((B - R) / d + 2)
  else h = 60 * ((R - G) / d + 4)
  if (h < 0) h += 360
  return { h, s, l }
}

const parseRgb = (token: string): readonly [number, number, number] | null => {
  const named = NAMED_RGB[token.toLowerCase()]
  if (named) return named
  const hex = token.match(/^#([0-9a-f]{3,8})$/i)
  if (hex) {
    let h = hex[1] ?? ''
    if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((c) => c + c).join('')
    if (h.length >= 6) {
      return [
        parseInt(h.slice(0, 2), 16),
        parseInt(h.slice(2, 4), 16),
        parseInt(h.slice(4, 6), 16),
      ]
    }
  }
  const rgb = token.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
  if (!rgb) return null
  return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])]
}

const huesIn = (gradient: string): readonly number[] => {
  const tokens: string[] = []
  const re = /#(?:[0-9a-f]{3,8})\b|rgba?\([^)]+\)|hsla?\([^)]+\)|\b(?:blue|indigo|purple|violet|blueviolet|mediumslateblue|mediumpurple|slateblue|darkviolet|rebeccapurple)\b/gi
  for (const match of gradient.matchAll(re)) tokens.push(match[0])
  const hues: number[] = []
  for (const token of tokens) {
    const hslMatch = token.match(/hsla?\(\s*([\d.]+)(?:deg)?[,\s]+([\d.]+)%[,\s]+([\d.]+)%/i)
    if (hslMatch) {
      const s = Number(hslMatch[2]) / 100
      if (s > 0.35) hues.push(Number(hslMatch[1]))
      continue
    }
    const rgb = parseRgb(token)
    if (!rgb) continue
    const hsl = rgbToHsl(rgb[0], rgb[1], rgb[2])
    if (hsl.s > 0.35) hues.push(hsl.h)
  }
  return hues
}

const extractGradients = (value: string): readonly string[] => {
  const out: string[] = []
  const re = /(?:linear|radial|conic)-gradient\(/gi
  for (const match of value.matchAll(re)) {
    const start = match.index ?? 0
    let i = start + match[0].length
    let depth = 1
    while (i < value.length && depth > 0) {
      const ch = value[i]
      if (ch === '(') depth += 1
      else if (ch === ')') depth -= 1
      i += 1
    }
    out.push(value.slice(start, i))
  }
  return out
}

/** True when one gradient mixes a saturated blue stop with a saturated purple stop. */
export const isPurpleBlueGradient = (value: string): boolean => {
  for (const gradient of extractGradients(value)) {
    const hues = huesIn(gradient)
    const blue = hues.filter((h) => h >= 205 && h <= 252)
    const purple = hues.filter((h) => h >= 258 && h <= 315)
    for (const b of blue) {
      for (const p of purple) {
        if (Math.abs(p - b) >= 12) return true
      }
    }
  }
  return false
}

export const paintValue = (el: Element): string => {
  const image = getComputedStyle(el).backgroundImage
  if (image && image !== 'none') return image
  // An explicit computed `none` won the cascade. Do not resurrect an inline
  // gradient that a stylesheet overrode. Empty means the engine did not resolve
  // a value, which is when the inline declaration is the only signal.
  if (image === 'none') return ''
  return el.getAttribute('style') ?? ''
}

export const pageElements = (selector: string): readonly Element[] =>
  Array.from(document.querySelectorAll(selector)).filter((el) => !inWidget(el) && !isHidden(el))

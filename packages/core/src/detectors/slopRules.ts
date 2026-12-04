// AI-slop rules. Each rule is data plus a check so a new tell is a new entry.
// The checks are original. Taste Skill (MIT, Leonxlnx) and Hallmark (MIT,
// Nutlope and contributors) are cited by URL and are not vendored.
// Figures quoted from Contra Labs are theirs, not measurements of this page.

import type { Severity } from '../types.js'
import type { SlopHit } from './slopDom.js'
import {
  checkCardsEverywhere,
  checkCtaArrows,
  checkEmDashHeavy,
  checkEmojiBullets,
  checkEyebrowLabel,
  checkGenericHero,
  checkInterOnly,
  checkItalicHeadline,
  checkNumberedSections,
  checkPurpleGradient,
  checkThreeColumnFeatures,
  checkTrustedByPlaceholders,
  checkUniformChrome,
} from './slopChecks.js'

const CONTRA = 'https://contralabs.com/research/frontier-design-benchmark'
const TASTE = 'https://github.com/Leonxlnx/taste-skill/blob/main/skills/taste-skill/SKILL.md'
const TASTE_WEB = 'https://github.com/Leonxlnx/taste-skill/blob/main/skills/imagegen-frontend-web/SKILL.md'
const TASTE_MOBILE = 'https://github.com/Leonxlnx/taste-skill/blob/main/skills/imagegen-frontend-mobile/SKILL.md'
const TASTE_STITCH = 'https://github.com/Leonxlnx/taste-skill/blob/main/skills/stitch-skill/SKILL.md'
const HALLMARK = 'https://github.com/Nutlope/hallmark/blob/main/skills/hallmark/SKILL.md'

export interface SlopRule {
  readonly id: string
  readonly title: string
  readonly description: string
  /** Primary published source. */
  readonly source: string
  /** Primary source plus every other citation for this rule. */
  readonly sources: readonly string[]
  readonly severity: Severity
  /** Fix written for a coding agent. */
  readonly fix: string
  readonly vibeTitle: string
  readonly vibeExplanation: string
  /** Known false-positive case. The check stays conservative because of this. */
  readonly caveat: string
  readonly check: () => readonly SlopHit[]
}

export const SLOP_RULES: readonly SlopRule[] = [
  {
    id: 'eyebrow-label',
    title: 'Small caps labels above headings',
    description: 'A short line of spaced capitals sits above a heading and repeats the heading. Contra Labs reports this on at least half the sections of 93% of AI pages, against 11% of human pages. That figure is theirs.',
    source: CONTRA,
    sources: [CONTRA, HALLMARK],
    severity: 'warning',
    fix: 'Remove the label. Let the heading name the section. If a label carries a real category the heading does not, set it in sentence case at body size, with normal letter spacing.',
    vibeTitle: 'Tiny labels repeat the headings',
    vibeExplanation: 'Short all-caps lines sit above the headings and say the same thing again.',
    caveat: 'Needs two or more short uppercase labels directly above headings. One kicker, a logo, and nav links do not match.',
    check: checkEyebrowLabel,
  },
  {
    id: 'italic-headline',
    title: 'Accent word inside the headline',
    description: 'One word in the main headline is italic, or a different color from the rest. Contra Labs names italic type and highlighted spans in titles as an AI pattern. Hallmark forbids one italic word inside a roman heading.',
    source: CONTRA,
    sources: [CONTRA, HALLMARK],
    severity: 'warning',
    fix: 'Set the whole headline in one style and one color. Make emphasis with a line break or a second line, not a colored or italic word.',
    vibeTitle: 'One word in the headline is dressed up',
    vibeExplanation: 'A single word in the title is italic or a different color. It reads as a default, not as emphasis.',
    caveat: 'Only the first h1 is checked. A headline that is entirely italic does not match. A colored link that is only part of the title will match.',
    check: checkItalicHeadline,
  },
  {
    id: 'numbered-sections',
    title: 'Numbered sections',
    description: 'Main sections are indexed 01, 02, 03. Contra Labs found this on no human page in their training set, and on 17% of AI pages. That figure is theirs.',
    source: CONTRA,
    sources: [CONTRA],
    severity: 'info',
    fix: 'Drop the index numbers. If the order matters, use a real list with a reason, not a decorative 01 / 02 / 03.',
    vibeTitle: 'Sections are numbered 01, 02, 03',
    vibeExplanation: 'The page stamps an index on each section. The numbers are decoration.',
    caveat: 'An ordered list does not match. The check needs the labels 01, 02, and 03, each beside or inside a heading. A real step guide that prints those labels will match.',
    check: checkNumberedSections,
  },
  {
    id: 'card-everywhere',
    title: 'Content wrapped in cards',
    description: 'Most of the content sits in its own bordered or filled box. Contra Labs calls this out as an AI pattern, especially on Gemini and Muse pages.',
    source: CONTRA,
    sources: [CONTRA],
    severity: 'warning',
    fix: 'Let sections sit on the page. Keep a box only where the boundary is the point, such as a price, a dialog, or a selected item.',
    vibeTitle: 'Everything sits in a card',
    vibeExplanation: 'The page puts each block in its own rounded box. The boxes are doing no work.',
    caveat: 'Needs at least six small rounded boxes with a border or a shadow. A dashboard or a product grid of real cards can match. Two or three cards do not.',
    check: checkCardsEverywhere,
  },
  {
    id: 'cta-arrow',
    title: 'Arrows stuck on links and buttons',
    description: 'Contra Labs can tell a lab by its arrows. Claude models put a horizontal arrow on links and buttons. GPT models use a diagonal arrow. They file this as a model quirk, not as one of the four slop patterns. Hallmark also bans arrows glued to link text.',
    source: CONTRA,
    sources: [CONTRA, HALLMARK],
    severity: 'info',
    fix: 'Remove the arrow character from the label. The control should read as a link from its placement, not from a trailing glyph.',
    vibeTitle: 'Arrows stuck on the buttons',
    vibeExplanation: 'Several links end with an arrow character. The arrow is a habit, not a label.',
    caveat: 'One or two arrows do not match. The check needs three or more links or buttons whose label ends in an arrow. Many human sites use a single arrow.',
    check: checkCtaArrows,
  },
  {
    id: 'purple-gradient',
    title: 'Default purple gradient',
    description: 'A surface uses the default purple-to-blue gradient. Hallmark says never a purple-to-blue gradient. Taste Skill calls the same look the AI purple and blue glow.',
    source: HALLMARK,
    sources: [HALLMARK, TASTE],
    severity: 'warning',
    fix: 'Pick one accent that belongs to this product. If a gradient stays, keep it in one hue, or use a neutral field. Do not mix blue and purple unless the brand really is that pair.',
    vibeTitle: 'Default purple gradient',
    vibeExplanation: 'A background fades from blue to purple. It is the stock AI palette.',
    caveat: 'A purple brand color on its own does not match, and neither does a blue-only gradient. Buttons are ignored. A real indigo-to-violet brand gradient on a section will match.',
    check: checkPurpleGradient,
  },
  {
    id: 'emoji-bullets',
    title: 'Emoji bullets in a feature list',
    description: 'A feature list uses emoji as the bullets. Hallmark says never an emoji as an icon. Taste Skill bans emoji as a default.',
    source: HALLMARK,
    sources: [HALLMARK, TASTE_STITCH],
    severity: 'warning',
    fix: 'Use a real icon, or no icon. Write the feature in words. Leave a single emoji alone when it is part of a sentence rather than a bullet.',
    vibeTitle: 'Emoji used as bullets',
    vibeExplanation: 'A feature list starts each item with an emoji instead of a real icon or no icon.',
    caveat: 'Needs three or more items in the same list whose text starts with an emoji. One emoji in a sentence does not match. A list that is genuinely about emoji will match.',
    check: checkEmojiBullets,
  },
  {
    id: 'generic-hero',
    title: 'Generic hero copy',
    description: 'The hero uses a stock line such as Unlock, Supercharge, Seamless, or Elevate. Taste Skill bans this class of copy, including elevate, seamless, unleash, revolutionize, and next-gen. The mobile notes add unlock.',
    source: TASTE,
    sources: [TASTE, TASTE_WEB, TASTE_MOBILE],
    severity: 'warning',
    fix: 'Say what the product does, in the words a customer would use. Cut the stock verb. Do not replace it with a synonym from the same list.',
    vibeTitle: 'The hero says nothing specific',
    vibeExplanation: 'The opening line uses a stock verb. It could sit on any product page.',
    caveat: 'Only the first h1 and the copy in its section are checked. The same words later on the page do not match. A product that is literally named Elevate will match.',
    check: checkGenericHero,
  },
  {
    id: 'em-dash-heavy',
    title: 'Em dashes piled up in the copy',
    description: 'The visible copy is thick with em dashes. Taste Skill forbids the em dash in generated headlines, body, captions, and buttons. This check waits for five or more so a normal sentence stays quiet.',
    source: TASTE,
    sources: [TASTE],
    severity: 'info',
    fix: 'Rewrite the sentences. Use a period, a comma, or parentheses. Leave at most one em dash if the voice truly needs a pause.',
    vibeTitle: 'The copy leans on em dashes',
    vibeExplanation: 'Em dashes show up again and again. The sentences are doing the pause for the writer.',
    caveat: 'Editorial sites use em dashes on purpose. Fewer than five in the visible copy does not match, and code blocks are ignored. A long essay can still match.',
    check: checkEmDashHeavy,
  },
  {
    id: 'three-column-features',
    title: 'Three equal feature columns with icons',
    description: 'A row of three equal columns, each an icon plus a heading. Taste Skill names three equal feature cards as a default, and its stitch notes ban three-column equal card layouts.',
    source: TASTE,
    sources: [TASTE, TASTE_STITCH],
    severity: 'info',
    fix: 'Break the symmetry. Use a different count, drop the icons, or make one feature the point and let the others be smaller.',
    vibeTitle: 'Three identical feature columns',
    vibeExplanation: 'Three equal columns, each an icon and a heading. The row is a template.',
    caveat: 'Many human marketing sites use this layout. The check requires exactly three equal columns, and an icon plus a heading in every cell. A text-only grid, an uneven grid, and a header do not match. A deliberate three-feature row will match.',
    check: checkThreeColumnFeatures,
  },
  {
    id: 'uniform-chrome',
    title: 'Same radius and shadow on every box',
    description: 'The same corner radius and the same shadow repeat across the page. Taste Skill flags oversized radii on everything as a stock look. This check is the stricter case: one exact pair, many times.',
    source: TASTE_MOBILE,
    sources: [TASTE_MOBILE, TASTE],
    severity: 'info',
    fix: 'Keep one radius for controls if you want it. Vary the shadow, or drop it, on everything that is not a control. A box with no shadow is allowed to be square.',
    vibeTitle: 'Every box has the same shadow',
    vibeExplanation: 'Corners and shadows match across the page. Nothing is allowed its own edge.',
    caveat: 'A tight design system shares one radius and one shadow, and eight matching boxes will fire this. Buttons and inputs are ignored. Fewer than eight do not match.',
    check: checkUniformChrome,
  },
  {
    id: 'inter-only',
    title: 'Inter is the only typeface',
    description: 'Body and headings both resolve to Inter, with no second family. Taste Skill says not to default to Inter. Inter is fine when it is a choice next to another face, not the whole page.',
    source: TASTE,
    sources: [TASTE, TASTE_STITCH],
    severity: 'info',
    fix: 'Set headings in a second family that fits the product, or pick one family that is not the default. Inter for UI chrome next to a display face is a pass.',
    vibeTitle: 'The page is set only in Inter',
    vibeExplanation: 'Body and headings are both Inter. The type has no second voice.',
    caveat: 'Inter on the body with a different heading face does not match. A site that chooses Inter for everything, on purpose, will match. System font stacks do not match.',
    check: checkInterOnly,
  },
  {
    id: 'trusted-by-placeholders',
    title: 'Trusted by strip with placeholder logos',
    description: 'A Trusted by line sits over a row of placeholder logos. Taste Skill calls out the trusted-by ticker of unreadable logos. Hallmark says never an invented logo wall.',
    source: TASTE_WEB,
    sources: [TASTE_WEB, HALLMARK],
    severity: 'warning',
    fix: 'Use real customers, with their names in the alt text and real files. If you do not have them yet, delete the strip. Do not invent logos.',
    vibeTitle: 'Trusted by, with fake logos',
    vibeExplanation: 'A Trusted by line sits on logos that are placeholders, not customers.',
    caveat: 'The words Trusted by alone do not match. At least four logos have to be present and at least three have to look like placeholders (empty or generic alt, or a placeholder image host). A real logo wall with distinct company names does not match. An SVG with no accessible name can match.',
    check: checkTrustedByPlaceholders,
  },
]

export const SLOP_CRITERIA_COUNT = SLOP_RULES.length

export const slopRuleById = (id: string): SlopRule | undefined =>
  SLOP_RULES.find((rule) => rule.id === id)

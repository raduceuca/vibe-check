// ── Site-wide constants ──────────────────────────────────────────────────────
// Single source for the absolute origin (used by canonicals, OpenGraph, JSON-LD,
// sitemap, robots, llms.txt) and the shared top-nav links.

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://vibecheck.wcgw.fun'
).replace(/\/$/, '')

export const SITE_NAME = 'VibeCheck'

export const GITHUB_URL = 'https://github.com/raduceuca/vibe-check'

// Microsoft Clarity project. Empty string turns analytics and the cookie banner
// off. Production builds only, so local dev clicks never reach the dashboard.
export const CLARITY_PROJECT_ID: string = 'zfbl3vtff9'

export const CLARITY_ENABLED =
  CLARITY_PROJECT_ID !== '' && process.env.NODE_ENV === 'production'

// Google Tag Manager Web container. Production builds only, with Consent Mode v2.
export const GTM_CONTAINER_ID: string = 'GTM-NTF6W82N'

export const GTM_ENABLED =
  GTM_CONTAINER_ID !== '' && process.env.NODE_ENV === 'production'

// Absolute URL for a site-relative path.
export const absoluteUrl = (path: string): string =>
  `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`

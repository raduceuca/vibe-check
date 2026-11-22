import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CONSENT_KEY, clarityTag, decide, gtmTag, readConsent } from '@/lib/consent'

const store = new Map<string, string>()
const clarity = vi.fn()
const gtag = vi.fn()

beforeEach(() => {
  store.clear()
  clarity.mockReset()
  gtag.mockReset()
  vi.stubGlobal('window', {
    clarity,
    gtag,
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value) },
    },
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('consent', () => {
  it('reads no answer until one is stored', () => {
    expect(readConsent()).toBeNull()
    store.set(CONSENT_KEY, 'maybe')
    expect(readConsent()).toBeNull()
  })

  it('stores a yes and grants analytics, never ads', () => {
    decide('yes')
    expect(readConsent()).toBe('yes')
    expect(clarity).toHaveBeenCalledWith('consentv2', {
      ad_Storage: 'denied',
      analytics_Storage: 'granted',
    })
    expect(gtag).toHaveBeenCalledWith('consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'granted',
    })
  })

  it('stores a no and denies analytics', () => {
    decide('no')
    expect(readConsent()).toBe('no')
    expect(clarity).toHaveBeenCalledWith('consentv2', {
      ad_Storage: 'denied',
      analytics_Storage: 'denied',
    })
    expect(gtag).toHaveBeenCalledWith('consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied',
    })
  })

  it('survives blocked storage', () => {
    vi.stubGlobal('window', {
      clarity,
      gtag,
      localStorage: {
        getItem: () => { throw new Error('blocked') },
        setItem: () => { throw new Error('blocked') },
      },
    })
    expect(readConsent()).toBeNull()
    expect(() => decide('yes')).not.toThrow()
    expect(clarity).toHaveBeenCalledOnce()
    expect(gtag).toHaveBeenCalledOnce()
  })

  it('builds guarded Clarity and GTM tags with Consent Mode v2', () => {
    const tag = clarityTag('abc123')
    expect(tag.startsWith('if(!window.clarity)')).toBe(true)
    expect(tag).toContain('"abc123"')
    expect(tag).toContain(JSON.stringify(CONSENT_KEY))
    expect(tag).toContain('ad_Storage:"denied"')

    const gtm = gtmTag('GTM-TEST123')
    expect(gtm).toContain('"GTM-TEST123"')
    expect(gtm).toContain('googletagmanager.com/gtm.js?id=')
    expect(gtm).toContain(JSON.stringify(CONSENT_KEY))
    expect(gtm).toContain('ad_storage:"denied"')
  })
})

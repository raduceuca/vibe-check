'use client'

import { useEffect, useState } from 'react'
import { decide, readConsent, type ConsentAnswer } from '@/lib/consent'

// Shown only while GTM is on and the visitor has not answered yet. Ads stay
// denied either way; this only grants or keeps analytics storage.
export const ConsentBanner = () => {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setOpen(readConsent() === null)
  }, [])

  if (!open) return null

  const choose = (answer: ConsentAnswer): void => {
    decide(answer)
    setOpen(false)
  }

  return (
    <div
      role="dialog"
      aria-label="Analytics cookies"
      style={{
        position: 'fixed',
        zIndex: 50,
        right: 16,
        bottom: 16,
        left: 16,
        maxWidth: 420,
        marginLeft: 'auto',
        padding: '14px 16px',
        background: '#ffffff',
        color: '#111112',
        border: '1px solid #e3e3e6',
        borderRadius: 12,
        boxShadow: '0 12px 40px rgba(17, 17, 18, 0.12)',
        fontFamily: 'var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif',
        fontSize: 14,
        lineHeight: 1.45,
      }}
    >
      <p style={{ margin: '0 0 12px' }}>
        Analytics stay off until you allow them. Ads stay off either way.
      </p>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={() => choose('yes')}
          style={{
            minHeight: 36,
            padding: '0 12px',
            border: 'none',
            borderRadius: 8,
            background: '#111112',
            color: '#ffffff',
            font: 'inherit',
            cursor: 'pointer',
          }}
        >
          Allow analytics
        </button>
        <button
          type="button"
          onClick={() => choose('no')}
          style={{
            minHeight: 36,
            padding: '0 12px',
            border: '1px solid #e3e3e6',
            borderRadius: 8,
            background: '#ffffff',
            color: '#111112',
            font: 'inherit',
            cursor: 'pointer',
          }}
        >
          No thanks
        </button>
      </div>
    </div>
  )
}

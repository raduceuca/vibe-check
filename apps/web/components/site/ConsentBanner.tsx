'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { decide, readConsent, type ConsentAnswer } from '@/lib/consent'
import { CONSENT_COPY } from '@/lib/privacyCopy'

const REPLY_MS = 2000

// Hidden in the server HTML; script shows it when no answer is stored, so
// without JavaScript it never appears (and Clarity never runs). Lives in the
// root layout, so it persists across client-side navigation. One delegated
// listener handles its buttons and any `data-consent="open"` trigger.
export const ConsentBanner = () => {
  const [open, setOpen] = useState(false)
  const [reply, setReply] = useState<string | null>(null)
  const firstButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (readConsent() === null) setOpen(true)

    let timer: ReturnType<typeof setTimeout> | undefined
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element
        ? event.target.closest<HTMLElement>('[data-consent]')
        : null
      const action = target?.dataset.consent
      if (!action) return

      clearTimeout(timer)
      if (action === 'open') {
        setReply(null)
        setOpen(true)
        requestAnimationFrame(() => firstButton.current?.focus())
        return
      }
      if (action !== 'yes' && action !== 'no') return

      const answer: ConsentAnswer = action
      decide(answer)
      setReply(answer === 'yes' ? CONSENT_COPY.replyYes : CONSENT_COPY.replyNo)
      timer = setTimeout(() => {
        setOpen(false)
        setReply(null)
      }, REPLY_MS)
    }

    document.addEventListener('click', onClick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('click', onClick)
    }
  }, [])

  return (
    <section
      className="vc-consent"
      aria-label={CONSENT_COPY.label}
      hidden={!open}
    >
      {reply === null ? (
        <>
          <p className="vc-consent-title">{CONSENT_COPY.title}</p>
          <p className="vc-consent-body">
            {CONSENT_COPY.body}{' '}
            <Link href="/privacy">{CONSENT_COPY.privacyLink}</Link>
          </p>
          <div className="vc-consent-actions">
            <button ref={firstButton} type="button" className="vc-btn vc-btn-outline" data-consent="yes">
              {CONSENT_COPY.yes}
            </button>
            <button type="button" className="vc-btn vc-btn-outline" data-consent="no">
              {CONSENT_COPY.no}
            </button>
          </div>
        </>
      ) : null}
      <p className="vc-consent-reply" aria-live="polite">
        {reply}
      </p>
    </section>
  )
}

// A text button that reopens the banner, for footers and the privacy page.
export const ConsentReopen = ({
  className,
  children,
}: {
  readonly className?: string
  readonly children: string
}) => (
  <button type="button" className={className} data-consent="open">
    {children}
  </button>
)

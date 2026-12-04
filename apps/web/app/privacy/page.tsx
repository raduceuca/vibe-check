import type { Metadata } from 'next'
import { SiteShell } from '@/components/site/SiteShell'
import { ConsentReopen } from '@/components/site/ConsentBanner'
import { CLARITY_ENABLED, GITHUB_URL } from '@/lib/site'
import { PRIVACY_COPY } from '@/lib/privacyCopy'

export const metadata: Metadata = {
  title: PRIVACY_COPY.title,
  description: PRIVACY_COPY.description,
  alternates: { canonical: '/privacy' },
}

const PrivacyPage = () => (
  <SiteShell variant="topbar" install="scan" footer>
    <main id="main" className="vc-wrap vc-privacy">
      <h1 className="vc-hero-head">{PRIVACY_COPY.title}</h1>
      <p className="vc-lede">{PRIVACY_COPY.lede}</p>
      <p className="vc-privacy-updated">{PRIVACY_COPY.updated}</p>

      {PRIVACY_COPY.sections.map((section) => (
        <section key={section.heading}>
          <h2>{section.heading}</h2>
          {section.body.map((paragraph) => (
            <p key={paragraph} className="vc-p">{paragraph}</p>
          ))}
          {'link' in section ? (
            <p className="vc-p">
              <a href={section.link.href} target="_blank" rel="noreferrer">
                {section.link.label}
              </a>
            </p>
          ) : null}
        </section>
      ))}

      {CLARITY_ENABLED ? (
        <section>
          <h2>{PRIVACY_COPY.change.heading}</h2>
          <p className="vc-p">{PRIVACY_COPY.change.body}</p>
          <ConsentReopen className="vc-btn vc-btn-outline">
            {PRIVACY_COPY.change.button}
          </ConsentReopen>
        </section>
      ) : null}

      <section>
        <h2>{PRIVACY_COPY.contact.heading}</h2>
        <p className="vc-p">
          {PRIVACY_COPY.contact.body}{' '}
          <a href={`${GITHUB_URL}/issues`} target="_blank" rel="noreferrer">
            {PRIVACY_COPY.contact.link}
          </a>
        </p>
      </section>
    </main>
  </SiteShell>
)

export default PrivacyPage

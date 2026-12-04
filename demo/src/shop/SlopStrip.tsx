// VIBECHECK-FAULT: slop
// A stock landing strip on purpose, so the slop audit has something to catch.
export const SlopStrip = () => (
  <section
    id="slop-strip"
    style={{
      margin: '48px auto',
      maxWidth: 960,
      padding: '28px 20px 36px',
      backgroundImage: 'linear-gradient(90deg, #6366f1, #a855f7)',
      color: '#fff',
    }}
  >
    <p style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', margin: '0 0 6px' }}>
      Introducing
    </p>
    <h2 style={{ fontSize: 32, margin: '0 0 18px' }}>The platform</h2>
    <p style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', margin: '18px 0 6px' }}>
      Features
    </p>
    <h2 style={{ fontSize: 32, margin: '0 0 12px' }}>What it does</h2>
    <p style={{ fontSize: 11, letterSpacing: '0.14em', textTransform: 'uppercase', margin: '18px 0 6px' }}>
      Proof
    </p>
    <h2 style={{ fontSize: 32, margin: '0 0 16px' }}>Why teams switch</h2>

    <p id="n1" style={{ margin: '8px 0 0' }}>01</p>
    <h3 style={{ margin: '0 0 8px' }}>Approach</h3>
    <p id="n2" style={{ margin: '8px 0 0' }}>02 / Build</p>
    <h3 style={{ margin: '0 0 8px' }}>Build</h3>
    <h3 id="n3" style={{ margin: '8px 0 16px' }}>03 / Ship</h3>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, marginBottom: 16 }}>
      {['Fast', 'Clear', 'Quiet'].map((title) => (
        <div key={title}>
          <svg viewBox="0 0 10 10" width="16" height="16" aria-hidden="true">
            <circle cx="5" cy="5" r="4" fill="currentColor" />
          </svg>
          <h3 style={{ margin: '6px 0' }}>{title}</h3>
          <p style={{ margin: 0 }}>A short line about {title}.</p>
        </div>
      ))}
    </div>

    <ul style={{ margin: '0 0 16px', paddingLeft: 18 }}>
      <li>🚀 Fast deploys for the whole team</li>
      <li>✨ Clean reviews every Friday</li>
      <li>🔒 Locked down by default here</li>
    </ul>

    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
      {[
        'Ship the weekly plan without a standup.',
        'Keep the notes next to the work itself.',
        'See who is waiting on a review today.',
        'Close the loop before the day ends.',
        'Leave a trail the next person can read.',
        'Stop copying the same status into chat.',
        'Write the decision where the work is.',
        'Drop the extra box around this note.',
      ].map((text) => (
        <div
          key={text}
          style={{
            border: '1px solid rgba(255,255,255,0.45)',
            borderRadius: 12,
            boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
            background: 'rgba(255,255,255,0.12)',
            padding: 12,
          }}
        >
          {text}
        </div>
      ))}
    </div>

    <p style={{ margin: '0 0 16px' }}>
      Pause{'\u2014'} again{'\u2014'} and again{'\u2014'} then once more{'\u2014'} and a fifth{'\u2014'} stop.
    </p>

    <p style={{ margin: '0 0 8px' }}>Trusted by teams</p>
    <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
      <img alt="logo" src="https://placehold.co/80x40" width="80" height="40" />
      <img alt="logo 2" src="https://placehold.co/80x40" width="80" height="40" />
      <img alt="" src="https://picsum.photos/80/40" width="80" height="40" />
      <img alt="partner" src="/logo-4.png" width="80" height="40" />
    </div>

    <div style={{ display: 'flex', gap: 8 }}>
      <a href="#slop-strip">Continue →</a>
      <a href="#slop-strip">Open docs ↗</a>
      <button type="button">Start now →</button>
    </div>
  </section>
)

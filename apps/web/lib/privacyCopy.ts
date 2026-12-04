// Copy for the cookie banner and the /privacy page.

export const CONSENT_COPY = {
  label: 'Cookie consent',
  title: 'We vibe-check this site too.',
  body:
    'Microsoft Clarity records clicks, scrolls and mouse movement here, so we can see where the page trips people up. It sets cookies only if you say yes.',
  privacyLink: 'Privacy',
  yes: 'Allow cookies',
  no: 'No cookies',
  replyYes: 'Thanks. Try not to rage-click anything.',
  replyNo: 'Fair. Clarity forgets you on every page.',
  reopen: 'Cookies',
} as const

export const PRIVACY_COPY = {
  title: 'Privacy',
  description:
    'What vibecheck.wcgw.fun records, which cookies it sets, and how to change your answer.',
  updated: 'Updated 18 November 2026',
  lede:
    'This site records how people use it, with Microsoft Clarity. The VibeCheck package you install records nothing about you.',
  sections: [
    {
      heading: 'Microsoft Clarity',
      body: [
        'Clarity records clicks, taps, scrolls, mouse movement, the pages you visit, your browser and device, and a rough location from your IP address. We use it to see where pages confuse people.',
        'Until you say yes, it runs without cookies, so each page view stands alone. If you say yes, it sets two first-party cookies, _clck and _clsk, so your visits join up. Ad storage is always off.',
      ],
      link: { label: 'Microsoft privacy statement', href: 'https://privacy.microsoft.com/privacystatement' },
    },
    {
      heading: 'The widget on this site',
      body: [
        'The VibeCheck panel on the home page measures the page in your browser. No hub is set up here, so its readings stay in your tab.',
      ],
    },
    {
      heading: 'The scanner',
      body: [
        'When you scan a URL, we keep its hostname and scores on the public leaderboard. Nothing about you is stored with it.',
      ],
    },
    {
      heading: 'Hosting',
      body: [
        'Cloudflare serves this site and processes request data, such as your IP address, to deliver and protect it.',
      ],
    },
  ],
  change: {
    heading: 'Change your answer',
    body: 'Your answer lives in your browser. Change it any time.',
    button: 'Open cookie settings',
  },
  contact: {
    heading: 'Questions',
    body: 'Radu Ceuca runs this site. For questions,',
    link: 'open an issue on GitHub.',
  },
} as const

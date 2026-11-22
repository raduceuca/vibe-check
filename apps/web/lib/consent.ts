// ── Cookie consent for Microsoft Clarity ─────────────────────────────────────
// One localStorage key holds the visitor's answer. Clarity always records, in
// its cookieless mode until a yes; ads are never allowed. Consent API v2 keys
// are camel-cased exactly as Microsoft documents them.

export type ConsentAnswer = 'yes' | 'no'

export const CONSENT_KEY = 'vc-consent'

declare global {
  interface Window {
    clarity?: (...args: unknown[]) => void
    gtag?: (...args: unknown[]) => void
  }
}

export const consentSignal = (answer: ConsentAnswer | null) => ({
  ad_Storage: 'denied',
  analytics_Storage: answer === 'yes' ? 'granted' : 'denied',
})

export const gtmConsentSignal = (answer: ConsentAnswer | null) => ({
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: answer === 'yes' ? 'granted' : 'denied',
})

export const readConsent = (): ConsentAnswer | null => {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY)
    return value === 'yes' || value === 'no' ? value : null
  } catch {
    return null
  }
}

export const decide = (answer: ConsentAnswer): void => {
  try {
    window.localStorage.setItem(CONSENT_KEY, answer)
  } catch {
    // Storage blocked: the answer holds for this page only.
  }
  window.clarity?.('consentv2', consentSignal(answer))
  window.gtag?.('consent', 'update', gtmConsentSignal(answer))
}

// The standard Clarity tag for <head>, then the stored answer. Anything but a
// stored yes sends `denied`: outside the EEA/UK/CH Clarity would otherwise set
// cookies before the visitor answers.
export const clarityTag = (projectId: string): string => `if(!window.clarity){
(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script",${JSON.stringify(projectId)});
var s=null;try{s=localStorage.getItem(${JSON.stringify(CONSENT_KEY)})}catch(e){}
window.clarity("consentv2",{ad_Storage:"denied",analytics_Storage:s==="yes"?"granted":"denied"});
}`

// Google Tag Manager for <head> with Consent Mode v2 default-denied until stored yes.
export const gtmTag = (containerId: string): string => `if(!window.__vcGtmLoaded){
window.__vcGtmLoaded=true;
window.dataLayer=window.dataLayer||[];
window.gtag=window.gtag||function(){window.dataLayer.push(arguments)};
var s=null;try{s=localStorage.getItem(${JSON.stringify(CONSENT_KEY)})}catch(e){}
window.gtag("consent","default",{ad_storage:"denied",ad_user_data:"denied",ad_personalization:"denied",analytics_storage:s==="yes"?"granted":"denied"});
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({"gtm.start":new Date().getTime(),event:"gtm.js"});
var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!="dataLayer"?"&l="+l:"";
j.async=true;j.src="https://www.googletagmanager.com/gtm.js?id="+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,"script","dataLayer",${JSON.stringify(containerId)});
}`

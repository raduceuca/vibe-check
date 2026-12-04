import type { VibeIssue } from './index.js'

const evidenceString = (issue: VibeIssue, key: string): string => {
  const value = issue.evidence[key]
  return typeof value === 'string' ? value : ''
}

const detectorIdentity = (issue: VibeIssue): string => {
  if (
    issue.detector === 'seo' ||
    issue.detector === 'aeo' ||
    issue.detector === 'web-essentials' ||
    issue.detector === 'slop'
  ) {
    return evidenceString(issue, 'check')
  }
  if (issue.detector === 'duplicate-requests') {
    return `${evidenceString(issue, 'method').toUpperCase()}:${evidenceString(issue, 'url')}`
  }
  if (issue.detector === 'unoptimized-images' || issue.detector === 'large-images') {
    return evidenceString(issue, 'src')
  }
  if (issue.detector === 'resource-bloat') return evidenceString(issue, 'url')
  if (issue.detector === 'long-task-attribution') return evidenceString(issue, 'sourceURL')
  if (issue.detector === 'heavy-library') return evidenceString(issue, 'packageName')
  if (issue.detector === 'console-spam') return evidenceString(issue, 'method')
  return issue.detector
}

/**
 * Page-independent identity of an issue: `<detector>|<what it is about>` (the
 * check id, METHOD:url, image src, script URL, package, console method...).
 * Two issues with the same identity describe the same problem, so a detector
 * keeps at most one open issue per identity and updates it in place.
 * getStableIssueKey() adds the project and normalized page URL to this.
 */
export const getIssueIdentity = (issue: VibeIssue): string =>
  `${issue.detector}|${detectorIdentity(issue)}`

export const normalizePageUrl = (input: string): string => {
  try {
    const url = new URL(input)
    return `${url.origin}${url.pathname}`
  } catch {
    return input.split(/[?#]/, 1)[0] ?? input
  }
}

export const getStableIssueKey = (
  projectId: string,
  pageUrl: string,
  issue: VibeIssue,
): string => [
  projectId,
  normalizePageUrl(pageUrl),
  issue.detector,
  detectorIdentity(issue),
].map(encodeURIComponent).join('|')

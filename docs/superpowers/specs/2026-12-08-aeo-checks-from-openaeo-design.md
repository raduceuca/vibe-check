# AEO checks from OpenAEO

**Date:** 2026-12-08
**Status:** Approved direction, implementation pending

## Why

Jam published two free repositories on AI search visibility (AEO):

- [`wespreadjam/openaeo`](https://github.com/wespreadjam/openaeo) at `c2ceed6`: an agent skill for an AEO audit, with a stdlib site checker (`skills/openaeo/scripts/site_check.py`) and notes from 29 audited companies (`knowledge/`).
- [`wespreadjam/aeo-resources`](https://github.com/wespreadjam/aeo-resources) at `ec518a2`: a reading list and a 90-day plan.

Most of OpenAEO is about asking ChatGPT, Perplexity and Claude buyer questions and scoring the answers. That stays out. The part VibeCheck should own is OpenAEO's site check: can an engine reach the site, read it without JavaScript, and tell what it is. Today a user has to run a separate script for that. With this spec, every site VibeCheck is installed on gets the same checks, as ordinary findings an agent can be sent and VibeCheck can verify.

The checks run at three reaches:

| Reach | Runs in | Covers |
| --- | --- | --- |
| A. This page | the widget, same origin | the page open in the browser (changes 1–10) |
| B. Whole site | the widget, same origin | up to 20 pages from the site's sitemap (change 11) |
| C. Live site | the public `/scan`, not the package | the live site as AI crawlers see it, CDN included (change 12) |

VibeCheck stays local: the widget and the hub never send a request beyond the dev server and `127.0.0.1`. Anything that needs the live site belongs to `/scan`, the free tool on the VibeCheck site, and the two don't share a code path for fetching.

## What we ran

`site_check.py standup.wcgw.fun --crawl 40` (the Standup site, Astro on Cloudflare Pages), plus the script's manual checks with `curl`.

| Check | Standup result | VibeCheck today |
| --- | --- | --- |
| robots.txt for 16 AI crawlers | none blocked | checks 13 bots, misses 7 search bots, only `Disallow: /` |
| Fetch as 13 crawler user agents | all 200, no challenge | not checked (change 12) |
| Crawl of 40 sitemap pages | all 12 sitemap pages clean: 200, indexable, self-canonical, text in HTML | current page only (change 11) |
| Readable text in raw HTML | 15,426 chars on `/` | `content-requires-js` |
| JSON-LD types | Organization, SoftwareApplication, Offer, WebSite, FAQPage | present and valid only |
| Canonical | set and self-referencing on all 12 pages | present only |
| `noindex` meta or `X-Robots-Tag` | none | meta tag only |
| llms.txt | present, 43 lines | `llms-txt-missing` |
| Sitemap `lastmod` | **12 of 12 URLs share one date, the build date** | not checked |
| Price as plain text | no pricing page; Offer schema has `price: 0` | not checked |
| Markdown view, `/.well-known/mcp.json` | both present | covered |

The one real Standup finding is the sitemap dates. OpenAEO's script records it (`distinct_lastmod_dates: 1`) but doesn't list it as a problem, and VibeCheck doesn't look. Everything else passed, so the rest of this spec comes from OpenAEO's checklist (`knowledge/playbooks/common-findings-checklist.md`, `knowledge/method/site-readiness.md`) rather than from Standup failing.

## Changes

Ranked by how often OpenAEO saw the problem in its 29 audits and how cheaply VibeCheck can detect it. Changes 1–10 are reach A, 11 is reach B, 12 is reach C.

### 1. Fix `ai-crawlers-blocked` (aeo)

Today it lists training bots and search bots together, misses the bots that fetch pages while an engine answers, and only counts `Disallow: /`.

- **Bot list.** Search and user bots: `OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, `Claude-User`, `Googlebot`, `Bingbot`, `DuckAssistBot`, `MistralAI-User`. Grounding: `Google-Extended`. Training: `GPTBot`, `ClaudeBot`, `CCBot`, `Bytespider`, `cohere-ai`, `Meta-ExternalAgent`, `Amazonbot`, `Applebot-Extended`. Keep `claude-web` and `anthropic-ai` as aliases so old robots files still match.
- **Training bots are not a finding.** Blocking them is a choice. Only search, user and grounding bots produce the warning.
- **Google-Extended gets its own sentence.** It also controls Gemini grounding, so blocking it can take the site out of Gemini's citations. In one OpenAEO audit, a marketing site that blocked it got 0 Gemini citations and 40 from ChatGPT.
- **Check the current page's path, not just `/`.** Apply RFC 9309: a bot with its own group ignores `*`; the longest matching `Allow` or `Disallow` wins. A `Disallow: /docs/` for `OAI-SearchBot` fires on `/docs/*` pages only.

Finding detail names each blocked bot and the engine it feeds, for example `OAI-SearchBot (ChatGPT search)`.

### 2. `noindex` reads the `X-Robots-Tag` header too (seo)

OpenAEO lists crawl problems that robots.txt doesn't show as the third most common finding (13 of 29). An `X-Robots-Tag: noindex` header hides a page just as well as the meta tag, and nothing on the page shows it.

- Add `headers` (lowercased name to value) to `ProbeResult` in `utils/probe.ts`.
- The existing `noindex` check also fires on the page's own response header. Same check id, same severity. `detail` says which source: `meta` or `X-Robots-Tag`.

### 3. `canonical-elsewhere` (seo, info)

Today we only check that a canonical exists. A canonical that points at a different page tells engines to cite that page instead.

- Fires when the canonical's path differs from the current path, after removing the trailing slash and the query string.
- Compares paths only on `localhost`, `127.0.0.1` and `*.localhost`, since a dev server's canonical always points at the production host.
- Off localhost, a different host also fires (a staging or old domain in the canonical).

### 4. `content-requires-js` also checks the h1 (aeo)

The 200-character threshold misses pages that render a shell with a footer but build the main content in the browser.

- Also fire when the rendered `<h1>` text, whitespace-collapsed, isn't in the raw HTML text. Uses the raw HTML the check already fetches.
- Match `aria-label` on the raw h1 too, so letter-split animated headings that keep a label still pass.
- Same id and severity; `detail` says which trigger fired.

### 5. `price-requires-js` (aeo, warning)

When a price can't be read without JavaScript, engines quote old prices from third-party pages (OpenAEO finding 9, 6 of 29).

- Fires when the rendered page shows a price (currency symbol or ISO code next to a number, for example `$49`, `€12/mo`, `29 USD`) and the raw HTML text has none.
- Reuses the raw HTML from the `content-requires-js` probe through `probeCache`.
- `detail` lists up to three prices seen in the browser.

### 6. `sitemap-dates-uniform` (seo, info)

The Standup finding. Every page "updated today" makes `lastmod` useless as a freshness signal.

- Fires when the sitemap has 5 or more URLs with `lastmod` and all of them share one calendar date.
- Description says what to do: set each URL's `lastmod` from the last commit or content change for that page, or drop `lastmod`.
- Reads `/sitemap.xml` from the existing sitemap probe. A sitemap index is followed one level, first child only.

### 7. `page-not-in-sitemap` (seo, info)

Single-page apps leave routes out of the sitemap. OpenAEO found 9 of one site's most distinctive pages missing this way. The overlay knows the current route, which a crawler doesn't.

- Fires when the current path isn't in the sitemap (same normalization as check 3; a sitemap index is followed one level, every child, up to 10).
- Skipped when the page has `noindex` or a canonical pointing elsewhere, since leaving it out is then correct.

### 8. `broken-internal-links` (seo, warning)

Engines keep citing dead URLs, and a site's own dead links are where many come from (OpenAEO finding 10).

- `HEAD` every same-origin `<a href>` on the page, up to 25, deduplicated, through `probeCache`. Fall back to `GET` when `HEAD` returns 405.
- Fires on 404 and 410. Redirects pass.
- `detail` lists the dead paths.

### 9. `identity-schema-missing` (aeo, info)

Engines learn what a site is from the homepage title, meta description and structured data (`site-readiness.md`, "Site identity").

- Runs on `/` only.
- Fires when the JSON-LD has no `Organization` and no `SoftwareApplication`, `Product` or `WebApplication`.
- Doesn't replace `structured-data-missing`; that one still fires when there's no JSON-LD at all.

### 10. Copy: `llms-txt-missing`

The current text says llms.txt makes LLMs "read it accurately instead of scraping". OpenAEO found it cited in about 0.2% of answers across its data. New text:

> No /llms.txt. Coding agents read it to learn how to use your product. It does little for chat answers on its own, but it's cheap: a title, a one-line summary and links to your key pages.

### 11. Site sweep (reach B)

A builder looks at a few pages in dev. Engines read all of them. OpenAEO's crawl takes pages from the sitemap and checks each one; VibeCheck can do the same from the page it's installed on, without leaving the dev server.

- **Which pages.** Read the sitemap (index followed one level). Rewrite each URL's origin to the current origin, so a sitemap that lists production URLs still sweeps the dev server. Take up to 20 pages, OpenAEO's order: pricing, docs, blog, compare and product pages first, one per section in turn; legal, careers and about last.
- **When.** Once per session after the page audits finish, in idle time, one request at a time. Results are cached in `probeCache` and rerun on `recheck()`.
- **Per page.** Reuse the reach-A checks that work on raw HTML: status not 200, `noindex` (meta or header), canonical elsewhere, `content-requires-js`, `price-requires-js`. Plus internal links that 404, collected across all swept pages.
- **Findings.** One finding per check, not per page, so 12 pages without a canonical is one issue. `detail` lists the paths, worst first. The issue verifies as fixed when a fresh sweep no longer lists any path.
- Skipped when the site has no sitemap. `sitemap-missing` already covers that.

### 12. Live site, in `/scan` (reach C)

Some of the worst AEO failures only exist on the live site. Cloudflare's "Block AI bots" setting and its managed robots.txt, Vercel deployment protection and WAF rules never show up on `localhost`. OpenAEO counts crawler problems robots.txt doesn't show as the third most common finding (13 of 29).

The package doesn't test this; it stays local. The public `/scan` does, since it already fetches a live URL on the server (`apps/web/lib/scan/fetchTarget.ts`, behind the SSRF guard in `ssrf.ts`).

- **What `/scan` fetches.** The scanned URL, once as a browser and once as each search and user bot from change 1 (10 user agents). Plus the live `robots.txt`, evaluated with the same parser as change 1, so a CDN-managed robots file is read as engines read it.
- **Checks.**
  - `crawler-blocked` (fail): a bot gets 403, 429 or a challenge page ("just a moment", captcha) where the browser gets 200. The fix text says to check the CDN's bot settings, not robots.txt.
  - `ai-crawlers-blocked`: the same rule as change 1, on the live robots.txt.
- **Caveat on the result.** OpenAEO's own, sharper here: `/scan` sends each bot's user agent from a cloud IP, and CDNs verify real bots by IP and often treat cloud IPs as suspect. The result says "check that verified AI crawlers get this page", never "this crawler is blocked".
- **Cost.** 11 extra requests per scan, run in parallel within the scan's existing timeout. A bot fetch that times out counts as unknown, not blocked.

## Out of scope

- **Answer collection and scoring.** Asking engines buyer questions, share of voice, wrong facts in answers. That's what OpenAEO and Jam do. It needs accounts on each engine and costs money per run.
- **Server logs, Search Console, Bing Webmaster Tools, third-party profiles.** Not reachable from the page.
- **Content quality.** "First two sentences answer the question", fact density, honest comparison pages. Useful advice, but not something a detector can call a defect without false positives.
- **hreflang.** Rare in our users' apps. Revisit if someone asks.
- **Descriptions that disagree** (meta, `og:description`, JSON-LD, llms.txt summary). A real problem, but needs a similarity threshold we can't justify yet. Next candidate after this spec.

## Implementation notes

- Changes 1–10 live in the existing `seo.ts` and `aeo.ts` detectors, as DOM checks or `ProbeCheck`s. No new detector.
- Change 11 is one new detector, `site-sweep`, in core. It reuses the raw-HTML check functions from changes 2–5, so a page check and a sweep check can't disagree. Move those functions to a shared `detectors/rawHtmlChecks.ts`.
- The public `/scan` (`apps/web/lib/scan/checks.ts`) has its own copies of the SEO and AEO checks. Make it import the same raw-HTML functions so the site and the package report the same thing.
- Change 12 lives only in `apps/web/lib/scan/`. The robots parser and bot list from change 1 are pure functions in core, imported by `/scan`; the fetching stays in `/scan` and never moves into a package.
- `AEO_CRITERIA_COUNT` goes from 9 to 11 (checks 5 and 9). `SEO_CRITERIA_COUNT` counts DOM checks itself (so `canonical-elsewhere` is included); change its `+ 2` to `+ 5` for the three new probe checks. The header half of `noindex` runs as a probe but reports under the existing check and adds no criterion.
- Every new probe returns `'unreachable'` on a network error, never `'pass'`.
- Tests in the co-located `__tests__/`: one passing and one failing fixture per check, plus robots.txt cases for group precedence, path matching and `Allow` overrides.
- Each finding's description says what to change, so an agent can act on it without reading this spec.

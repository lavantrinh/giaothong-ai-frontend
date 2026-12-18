# Transportation Integrity Remediation

This is a remediation record, not a production-readiness claim. Existing pages
and source lookup capabilities remain in place. Missing data is not replaced by
invented facts.

## Security Dependency Changes

The installed npm lockfiles are authoritative for exact transitive versions.
No framework major upgrade or audit-forced downgrade was performed.

| Package or advisory chain | Original | Remediation | Application surface |
| --- | --- | --- | --- |
| Next.js | 16.2.11 | 16.3.8, same major; fixed published advisory range | App Router, image handling, social images |
| eslint-config-next | 16.2.11 | 16.3.8, matched framework | Development lint tooling |
| Axios | 1.18.1 | 1.20.0, same major | ODPT, GTFS, GBFS, geocoding downloads |
| adm-zip | 0.6.0 | 0.6.1, same minor line | Bounded in-memory GTFS archive parsing |
| Engine.IO | 6.6.9 | 6.6.11, same minor line | Socket.IO transport |
| qs | affected 6.x lock | 6.16.0 | Express query/body parsing |
| sharp / postcss | affected framework transitives | Fixed framework dependency tree | Image/CSS processing |
| fast-uri, hono, ip-address, js-yaml, nanoid, undici, brace-expansion | affected lock entries | Refreshed to versions permitted by existing ranges | Build and tooling dependency chains |
| shadcn | 4.14.1 | 4.21.1; correctly classified as development CLI/CSS tooling | Existing generated components and CSS unchanged |
| braces / micromatch / fast-glob / ts-morph / registry / Next lint chains | affected development trees | Compatible fixed release not advertised; retained and disclosed | Development/code-generation only |

Production audits were clear after these changes. The full development audit
still reports the unresolved glob/code-generation chains. Do not run affected
generators against untrusted registries or glob patterns. `npm audit fix --force`
proposed framework/tool downgrades and was deliberately not used. Re-run audits
before deployment because registry advisories change over time.

## Evidence Boundary

Input and structured context are runtime validated with Zod. Tools have a
server-owned per-intent allowlist and strict argument schemas. Evidence is
created internally with explicit source/type/ID/retrieval time/source time/
validity/freshness/confidence/payload fields. Only trusted, typed normalized
route evidence can enter route rendering. Ferry catalogues remain catalogues.

Gemini receives evidence metadata, not raw user/history/source-notice instructions.
It may return only referenced evidence IDs and an explanatory code. Any prose,
invented facts, unknown references, malformed response, timeout or missing key
falls back to deterministic evidence rendering. Gemini does not execute tools
or author schedules, status, availability, access or booking claims.

Translations use localized structured status summaries and preserve exact
original source notices. An unverified free-form translation is not displayed
as authoritative. This deliberately retains an explicit translation-unavailable
state instead of risking altered times, causes or cancellations.

## Freshness and Time Policy

- Japan transport service dates use Asia/Tokyo. Clock-only source times require
  an explicit valid service date. GTFS extended hours up to 47:59 are supported.
- ISO instants require a timezone offset or Z. Invalid dates, leap-day rollover
  and invalid month lengths are rejected rather than normalized by Date.parse.
- Realtime reports are fresh for at most five minutes, stale after five, and
  expired after thirty or their explicit source expiry. A timestamp more than
  sixty seconds in the future is unknown. These are conservative application
  policies, not provider SLAs; cache TTL is never proof of source freshness.
- Missing timestamps remain null/unknown. Retrieval time is separate from source
  time. Unknown never becomes normal, enabled, zero, false, or "just now".
- Automatic composed transfers require two minutes plus any explicit walking
  allowance. Same-time connections are supported by the shared validator only
  when a caller explicitly requests zero minimum transfer time. Missing times
  or incompatible stop identities cannot prove a connection.

## Route and Simulation Integrity

Verification requires known source, valid service date, validated calendar,
feasible segment times, compatible chronological transfers, and fresh required
realtime status. Unknown source status/calendars prevent verification. Static
schedule verification is not a guarantee that a vehicle will operate or that
booking/access is available. Incomplete source schedules remain visible and
are labeled incomplete instead of being presented as verified journeys.

Flex preserves trip IDs, service/calendar bounds, exceptions, feed validity,
stop sequence and pickup/dropoff rules. Disconnected trips are never pooled.
Missed-train simulations enforce the missed departure threshold, consider all
recorded stops, and reject cancellation, stale status, invalid calendars and
impossible chronology. Simulations re-query source data and do not mutate live
state. Selected route IDs and ordinary conversation context are separate from
simulation context. Only request-relevant saved places are transmitted.

## API and Performance Controls

Public API requests are limited to 60 per minute/IP; expensive route/chat/
coverage/translation groups are limited to 20. JSON bodies are limited to
100 KiB and prompts to 2,000 characters. Tool/result counts are bounded.
Request deadlines are 25 seconds, Gemini deadlines eight seconds, ODPT/GBFS
timeouts fifteen seconds, and GTFS downloads twenty seconds. ODPT observes
client cancellation; shared cache downloads remain bounded background work.

Downloads are capped at 20 MiB. GTFS archives allow at most 30 entries, 20 MiB
per declared entry and 60 MiB total declared expansion; duplicate/traversal
entries are rejected and patched ZIP parsing is used. Concurrent GBFS lookups
share one in-flight discovery/information/status load. Mode filters avoid
unnecessary provider searches. Errors are JSON envelopes without stack traces,
keys, prompts or saved-place logs. Limits need deployment sizing and a shared
rate-limit store for multi-instance production.

## UI Reliability

Shared socket state prevents client navigation from resetting a connected
badge to Connecting. Theme persists in the browser. Native dialogs provide
Escape/focus trapping/restoration. Non-functional microphone controls are
hidden; unsupported speech playback is disabled. Lookup reliability states use
all seven locale dictionaries. Original Japanese source notices/proper names
remain source text, not fabricated translations. Map positions are explicitly
station-derived estimates; a delay over five minutes is not a suspension.

## Validation Commands

```text
npm audit --omit=dev
npm --prefix backend audit
npx tsc --noEmit
npm run lint
npm --prefix backend run check
npm --prefix backend test
npm --prefix backend run test:contracts
npm --prefix backend run test:http
npm --prefix backend run test:client-secrets
npm run build
npm run test:browser
```

Feed contracts are read-only and opt-in, with explicit skips for missing
credentials/configuration or an unproven route pair. A configured failing feed
does not silently pass. In this Windows environment the Chromium CDN download
timed out; persistent browser tests run with installed Edge using
`PLAYWRIGHT_BROWSER_CHANNEL=msedge`. Test fixtures are isolated to browser/unit
tests and are never injected into actual transport source state.

## Remaining Limitations and Demo Gate

| Limitation/source | User impact | Route correctness | Competition acceptability |
| --- | --- | --- | --- |
| ODPT rail/bus calendar identifiers do not provide validated dated calendar facts in the current adapters | Timetable candidates may be incomplete | Prevents verified claims; does not permit invented calendars | Show as source schedule/incomplete only |
| No configured Flex feed | No real demand journey/booking demo | Unavailable, not synthesized | Demonstrate unavailable state; do not claim operation |
| No walking-network or Pathways/elevator provider | Walking/accessibility values unknown | Prevents verified walking/elevator guidance | Show explicit unknown data, not a safe-access guarantee |
| Limited transfer search and capped source catalogues | Some real journeys cannot be found | Incomplete results must not imply no transport exists | Use rehearsed source-supported cases and disclose coverage |
| Unverified attraction access and visit durations | Tourist stops cannot establish a full timed sightseeing plan | Prevents verified tourist itinerary claims | Do not promise a complete Nagoya attraction loop |
| Generated free-form notice translation is not evidence-provable | Original source text remains alongside localized status | Preserves exact facts | Explain the original-text/translation-unavailable state |
| Remaining development glob/tooling advisories | Unsafe code-generation inputs may affect developers | Does not change transport facts, but blocks blanket security sign-off | Keep tools isolated; no unrestricted production-ready claim |

Safe demo candidates are current timestamped ODPT status, source-labelled map
estimates, fresh GBFS counts/docks after contract validation, saved-place/privacy
behavior, explicit unknown accessibility, localized UI, and isolated simulation
whose actual source alternatives meet every validation requirement. Do not demo
invented schedules, unconfigured booking, certified accessible paths, stale bike
availability, earlier missed-train alternatives or a verified route without a
successful source/date/calendar/chronology preflight. No production-readiness
claim is made while unresolved tooling or source limitations remain.

## Final Validation Record

- TypeScript, ESLint, all 26 backend source syntax checks, and the Next.js
  16.3.8 production build passed.
- Unit/API suite: 101 tests, 96 passed, zero failed, five opt-in feed contracts
  skipped in the ordinary unit run.
- Explicit live contracts: ODPT, GBFS and ferry passed. Flex skipped because
  no feed is configured; the route contract skipped because the selected real
  station pair did not prove a direct journey. These are not successful route
  verification claims.
- Four persistent Edge browser regressions passed against the clean production
  server: seven locales/responsive layout, theme and dialog focus/Escape,
  Route B conversation context/privacy, and connection state across navigation.
  A hydration-readiness guard prevents pre-hydration header selections being lost.
- Both production dependency audits reported zero vulnerabilities. The full
  development audit retains nine high advisory-chain entries described above;
  no forced framework or generator downgrade was applied.
- All eight existing application pages returned HTTP 200.
- Invalid date, malformed JSON and malformed route context returned JSON 400
  envelopes without stacks. The final Shinjuku-to-Tokyo read-only query retained
  its service date and 10:00/12:00 bounds and returned `no_routes`, zero verified
  results. No successful route was fabricated.
- Configured Gemini/ODPT key values were absent from all 26 scanned production
  client JavaScript bundles; values were not printed by the scan.
- Production preview: `http://localhost:3000/my-mobility`, using the isolated
  remediated backend on port 5001. The older port-5000 process was not replaced.

Deployment still requires a canonical `NEXT_PUBLIC_SITE_URL`, appropriate
HTTPS/CORS configuration, quota sizing and a shared rate-limit store when
multiple server instances are used. Do not present the build as universally
route-verified or production-ready merely because technical gates passed.
# AI-First Mobility Architecture

## Product Surface

The home page is **AI Mobility Assistant**. Primary navigation has three sections:

- `/#chat`: questions, source-backed answers, and contextual route results.
- `/#sources`: evidence collected in the current conversation.
- `/#settings`: language plus persisted route-ranking and accessibility
  preferences used by both assistant route searches and the standalone planner.

The existing header retains language, theme, Easy Mobility and connection controls. Tourist Mode is hidden from the header. The capability-card welcome grid and unrelated flight-number suggestion are removed.

Train Status and Map remain available outside primary navigation. The `/transit`, `/mobility`, `/my-mobility`, `/commute` and `/saved-places` pages have been removed; shared transportation services remain available to the assistant and retained pages. Map is reached from a route segment in an assistant answer and preserves its service date. Station-derived positions remain estimates, not GPS; a line between endpoints is a visualization, not a proven sailing or walking path.

## Reused Architecture

| Responsibility | Existing implementation |
| --- | --- |
| ODPT HTTP, aborts, timestamps | `backend/services/odptService.js` |
| GBFS counts, flags, freshness, deduplication | `backend/services/bikeShareService.js` |
| Dated ferry GTFS | `backend/services/ferryService.js` |
| Optional GTFS-Flex | `backend/services/demandTransportService.js`, `gtfsFlexAdapter.js` |
| Source matching and contextual data | `mobilityContextService.js`, `flightContextService.js` |
| Route search and normalization | `routeSearchService.js`, `routeNormalizationService.js` |
| ODPT single-leg rail fares | `railwayFareService.js`, `lib/farePresentation.mjs` |
| Dates, calendar, chronology, freshness | `lib/transportTime.mjs`, `lib/transportStatus.mjs` |
| Intent and strict validation | `mobilityIntentService.js`, `mobilityValidation.js` |
| Allowlisted tool execution | `mobilityToolService.js` |
| Trusted evidence boundary | `mobilityEvidenceService.js` |
| Existing Gemini client | `geminiService.js` |
| API limits, deadlines, cancellation | `apiProtection.js`, `requestSafety.js` |
| Locale and conversation stores | `lib/i18n.tsx`, `lib/conversationContext.mjs` |
| Existing chat | `ChatPanel`, `ChatWindow`, `AssistantMessage` |

No second ODPT/GBFS client or parallel evidence model was introduced. The existing context adapters now offer structured results to AI tools while preserving their legacy text format for existing callers.

## Intent and Tool Flow

```mermaid
flowchart TD
  Q[User question] --> L[Explicit locale or detected language]
  L --> I[Existing deterministic intent parser]
  I --> A[Optional Gemini classification for GENERAL or incomplete routes]
  A --> V[Strict intent schema and user-span validation]
  V --> T[Deterministic allowlisted tools]
  T --> D[Configured ODPT / GBFS / GTFS adapters]
  D --> N[Normalization and source validation]
  N --> E[Trusted typed evidence]
  E --> R[Deterministic localized evidence reply]
  R --> U[Answer and expandable evidence]
```

Gemini intent assistance runs only when the deterministic parser returns `general`
or a route request is missing an endpoint. It uses a strict JSON schema, minimal
thinking, a 256-token output budget and a 3-second deadline. Extracted locations
must be substrings of the current user message; the model cannot replace an
already-detected intent, return transportation facts, or choose tools. Failure
retains the deterministic result. Gemini never executes tools directly.

Time values and before/after directions remain owned by the deterministic
parser. A model-proposed time must match the current user's parsed time and
direction; it cannot add an earliest-departure constraint to a latest-departure
request or convert an arrival deadline into a departure time. Invalid JSON,
rejected selections, truncated output and upstream failures log safe categories
without message text or raw provider errors.

Classification and source-translation deadlines pass an `AbortSignal` through
the installed Gen AI SDK. Timeout or caller cancellation closes the client
request rather than merely stopping the wait. This is client-side cancellation:
it does not guarantee that Google's remote computation or billing stops.

The deterministic planner maps validated intents to allowlisted internal tools;
it does not accept a URL or tool name from the model. Incomplete route requests
ask specifically for the missing endpoint before any route tool runs. Railway
aliases matching multiple lines are treated as ambiguous instead of selecting
one arbitrarily. Status follow-ups reuse only the latest relevant user subject.
The regression scenarios in `backend/tests/aiFirstAssistant.test.js` exercise
intent, endpoints, tool selection and clarification together without live feeds.
Gemini receives the current message only for ambiguous classification, not the
conversation history or locally stored places; the message itself may contain
personal information and is sent to the configured model provider.

| Product intent | Internal intent | Tools |
| --- | --- | --- |
| TRAIN_STATUS | `railway_status` | `getTrainStatus` |
| BUS_STATUS / bus information | `bus_information` | `searchBus` |
| FLIGHT_STATUS | `flight_information` | `searchFlight` |
| FERRY_STATUS / static catalogue | `ferry_information` | `searchFerry` |
| ROUTE_QUERY | `route_planning` | `searchRoutes`; source accessibility if requested |
| Named next-departure station | `departure_time` | `searchRailway`; `searchRoutes` when both endpoints are known |
| STATION_QUERY | `station_information` | `searchRailway` |
| ACCESSIBILITY_QUERY | `accessibility_requirements` | `getAccessibilityInformation` |
| GENERAL_MOBILITY | `general` | No factual tool until a supported intent is established |
| Bike availability | `bike_sharing` | `searchBikeShare` |

Existing departure/arrival, disruption, alternatives, demand, saved-place, tourist and explanation intents remain for compatibility. Existing `searchAlternativeRoutes`, `searchDemandTransport`, and `searchSavedPlaces` remain allowlisted, with unavailable states when their required source is absent. Simulation remains a separate, explicitly labeled flow.

Mobility preferences are stored locally in the browser and validated again by
the backend when sent with chat requests. Stored preferences provide defaults;
constraints explicitly stated in the current question take precedence. Only
preferences supported by deterministic route ranking are exposed, so the UI
does not claim to enforce a maximum walking distance or transfer buffer when
the connected sources cannot measure them consistently.

Status questions take priority over route requests even when they contain origin/destination names. Endpoint-based status lookup requires shared source railway identity; it does not guess a line from geography. Metadata aliases support Japanese/English line names. Missing or ambiguous catalogue coverage returns UNKNOWN.

For a follow-up such as `何分くらいですか？`, the most recent user-submitted railway subject is resolved across supported follow-ups, stopping at an unrelated user question. The tool runs again; assistant prose is never evidence. Delay minutes are displayed only from a numeric source field, not invented or parsed from speculative notices.

When a route request lacks one endpoint, an explicit subsequent answer such as
`from Shinjuku Station`, `từ ga Shinjuku`, or `新宿駅から` fills that field from
user text. The usual route search still resolves it against the connected
catalogue; no station or route is inferred from assistant prose.

Accessibility questions that cannot be matched to a station ask for a station
name or journey endpoints rather than treating the entire question as a station
or claiming that accessible facilities do not exist. Named-station replies
distinguish absent accessibility fields from absent facilities. In all seven
locales, unverified answers include a checklist for step-free access, elevator
operation and stroller/wheelchair spaces, with directions to the operator's
official station map, accessibility guidance or station staff. This is guidance
on what to verify, not new source evidence or confirmation of availability.
A station-name or route follow-up retains accessibility needs from the latest
relevant user turn, never facility claims from assistant prose; unrelated
questions stop that inheritance. If a selected journey is available, the
assistant keeps the accessibility intent while checking both the constrained
route and named destination station, instead of silently turning the question
into an ordinary route search. Project-curated pathways remain unverified.
Pathway matching requires a complete station alias in the query; fragments of
descriptive labels (for example, `Tokyo` in Tochomae's description) and empty
station labels cannot select a different station's sample.

Fare questions use the same route search and can reuse the selected route from
the current browser conversation. The selected ID must still appear in a fresh
server-side search; otherwise the assistant asks for a new search rather than
substituting another itinerary. Conversation state is held in the current page,
not a persistent server-side chat session. Partial station names matching
different names are clarified; identical names at physically distinct stations
cannot always be disambiguated by the current catalogue.

For eligible single-leg ODPT rail journeys on the current Tokyo date, the server
looks up `odpt:RailwayFare` by exact operator and station IDs. It deduplicates
queries and bounds them to eight per search. Adult/child and paper/IC amounts
remain separate. No commuter-pass or student-discount price is inferred, and
leg prices are not added into a transfer fare without a supported fare rule.
Source errors, query limits and unsupported travel dates are distinguished
from absent fares. A lower-cost ranking is not proof of the cheapest journey
when prices or fare rules are missing.

### Answer Grounding Rules

- **Time wording.** A bare time ("8時", "8h", "at 8am") means *arrive by*
  (`latestArrival`). A departure verb in any of the seven locales ("leave at",
  "出発", "xuất phát", "出发", "출발", "sair", "partir") means *depart after*
  (`earliestDeparture`). The reply states which interpretation was used.
  Contrast clauses ("but avoid…", "nhưng…", "sans…", "sem…") are stripped from
  endpoints. A Japanese `から` followed by a verb (`出る`, `発車`, `乗る`, `行く`,
  `来る`, `帰る`) is not a destination, but names such as `出雲市` still are.
- **Service day.** Times after midnight use the 24:00+ service-day convention
  and the Japanese holiday/calendar rules. When nothing departs after the
  requested time, the answer gives the next service day's first trains and
  reports the last departure that was missed. First/last-train answers are
  ordered by time.
- **Bus.** The bus catalogue (`backend/services/busCatalogueService.js`) merges
  each operator's patterns and stops, tolerates per-operator failures and is
  cached for 30 minutes.
  - Station names in any language are converted to their Japanese catalogue
    title, its `駅` form and any named exit (`東口`/`西口`/`南口`/`北口`),
    because the stops carry Japanese names only.
  - A route matches only through a strong match: a whole word or a whole CJK
    segment, never a bigram. Each search term counts once.
  - The route must also serve the named station: one of its stops lies within
    2 km of the station, or, for operators without stop coordinates, a stop is
    named `<station>駅…`. This stops same-named places elsewhere (for example,
    `渋谷` in Yamato) from answering a Shibuya question.
  - Replies show the route code, operator and first → last stop. Loop routes
    also show their middle stop.
  - One closing note says that these are route and stop records with no
    confirmed departure times or current operation.
  - With no match, the reply says so and lists the operators the data covers.
- **Ferry.** Romanized and Hangul port names (`Okushiri`/`오쿠시리`,
  `Esashi`/`에사시`) and island forms such as `奥尻島` map to the feed's Japanese
  names, in both `searchFerry` and route search.
  - Explicit origins and destinations must each match a port on the same
    route. A match for only one endpoint is not a journey match.
  - Parsed origin/destination roles determine direction, including
    destination-first wording such as "Ferry to Okushiri from Esashi".
    Only trips reaching the requested destination after the departure port
    are listed, and the answer heading uses that same direction. A one-place
    timetable question still lists both directions with a corridor heading.
  - Route search checks direction on each trip by stop sequence, so reverse
    sailings are found.
  - Unmatched places (for example, Esashi to Oshima or Oshima to Esashi)
    return `no_results` from `searchFerry`, with no timetable and with the
    routes the feed actually covers listed separately. Ordinary route-planning
    requests retain their `no_routes` response.
  - `node --test backend\tests\ferryAssistant.test.js` exercises matching,
    direction and the real `/api/chat` handler with a local synthetic GTFS
    feed and an ephemeral backend. It requires no live keys or model calls;
    its schedules are test data, not evidence of current ferry operation.
- **Bike-share.** Ports are chosen by proximity to the named stations. Replies
  show live bike and dock counts and the straight-line distance (not a riding
  time), attributed to GBFS. Availability is live only, so it is not confirmed
  for a future departure time.

## Evidence and Responses

The existing strict evidence envelope retains source, source type, source ID, retrieved/data timestamps, validity, freshness, confidence, kind and payload. Server-side WeakSet provenance rejects client-shaped or cloned evidence as trusted execution input.

The single shared presentation module is `lib/assistantEvidence.mjs`. Backend rendering first checks trusted evidence; frontend rendering only presents evidence returned by the API and does not confer server trust on client objects. Source timestamps, retrieval timestamps, service dates and schedule times are formatted for the selected locale in the Asia/Tokyo time zone.

Transportation claims are always rendered deterministically from validated evidence. Gemini is used for optional ambiguous-intent classification and source-text translation, not for rewriting the factual answer. Matching numbers and evidence IDs cannot establish that an AI rewrite preserves meaning.

Answers provide relevant source fields, source update time where available, source and data status. Expandable **View evidence** exposes the structured source payload and retrieval time. Current-conversation Sources has the same evidence. A bounded 30-second display timer reevaluates freshness without changing or manufacturing source facts.

Railway status answers use localized, deterministic sentences and prefer the
source's English line name when the selected language has no matching title.
Delay duration is shown only for a reported delay. Original source notices and
technical status remain in **View evidence**; longer Japanese notices can be
translated there with the existing unverified-translation label. Translation
failures are logged by category without source text, questions, or credentials.

- **VERIFIED**: the displayed source observation passed its relevant checks, or the returned journey passed the route engine. Observation verification is **not** journey verification.
- **INCOMPLETE**: catalogue/schedule or route facts lack complete feasibility proof.
- **UNKNOWN**: source fields or entity resolution do not establish the requested fact.
- **UNAVAILABLE**: required source/tool or exact journey is unavailable.
- **STALE**: required realtime information is too old; no current operational assertion.
- **SIMULATION**: hypothetical constraints, never live source operation.

Static ferry schedules preserve trip/service/stop IDs, ordered stop rows, calendar proof, feed version/hash, source Last-Modified and retrieval timestamps. They are not a weather, seat, accessibility or operational guarantee. Original notices remain labeled source text if a verified translation is unavailable.

## Multilingual Flow

The existing locale list remains authoritative: Vietnamese, English, Japanese, Simplified Chinese, Korean, Brazilian Portuguese and French. No second locale registry was added.

1. Explicit selection in the existing header/Settings wins and persists.
2. Without explicit selection, supported-script/phrase detection uses the message language.
3. Ambiguous input uses the current/configured locale, initially Japanese unless the user has explicitly selected another language.

Changing locale rerenders the same stored structured evidence; it does not request new facts or ask Gemini to translate facts independently. Detection is heuristic, not guaranteed for ambiguous or mixed-language input. Source names and notices may remain in their original language.

## Error Handling and Limits

Loading shows a localized checking message, never Normal. Malformed or oversized requests remain safe JSON errors. Source failures become UNAVAILABLE; missing status does not mean normal operation. Empty route results cannot become a successful route recommendation. A next-departure question without a station asks for the missing station rather than searching a default station. Cancellation, HTTP/download bounds, API quotas and model deadlines remain intact.

## Current Source Limits

The point-in-time discovery found bounded ODPT catalogues, available railway notices, flight fields, fresh GBFS station reports and a dated ferry GTFS feed. It did not establish verified Nagoya rail/airport routing. Rail/bus calendar identifiers alone do not prove a requested date. Flex is not configured. There is no independently verified walking-network/elevator/Pathways feed; the local 12-station pathway graph is a project-curated demonstration sample and is labeled unverified in assistant evidence. Static ferry fixtures cover one corridor on three service dates, not three distinct routes or realtime operations.

At the latest check (December 2026):
- **Bus:** the ODPT data returned only for Kokusai Kogyo Bus, Kanagawa Chuo
  Kotsu (capped at 1,000 patterns, no stop coordinates) and Tobu Bus (no stop
  coordinates). Toei Bus returned no patterns.
- **Ferry:** the GTFS feed contains one route, 江差～奥尻島航路 in Hokkaido.
  There are no Tokyo island (Izu/Ogasawara) ferries.
- **Rail:** timetables were not available for every rail operator, so some
  transfers are untimed and are labelled INCOMPLETE.

ODPT fare availability depends on the configured endpoint, credentials and
operator coverage; no particular operator or station pair is guaranteed.
Fare records do not establish an effective start date or included surcharges.
The application does not implement a general GTFS-RT ingestion pipeline,
comprehensive multi-transfer routing, or a full GTFS fare-rules engine. Gemini
does not choose or execute arbitrary tools: the existing deterministic
allowlisted planner remains responsible for source retrieval.

The deterministic intent benchmark is maintained in
`backend/tests/fixtures/assistant-evaluation.json`. Run
`npm --prefix backend run test:assistant-eval` to report mode accuracy, exact
origin/destination/time/date slot accuracy, exact time constraints, missing-field
accuracy and unnecessary clarification rate. The 40 fixed cases cover seven
locales, temporal modifiers around station names, incomplete requests, non-route
input and route follow-ups with user history. A single fixed clock is used
throughout each conversation replay. A metric with no applicable examples is
reported as `null`, not zero or a successful score.
These cases measure the declared intent and slot expectations only—not live
source coverage, factual answer accuracy, Gemini availability or route
quality—and are also enforced by the backend unit suite.

At the historical live assistant check, Tokaido notice normalization remained UNKNOWN even though the original notice included normal-operation wording. The parser now recognizes a small set of exact multilingual status phrases only if all supplied translations agree, and still requires a fresh timestamp. This change has not been verified against current live feeds. Do not promise a normal/delayed answer or a delay duration without a recognized fresh source status.

Deployment still requires canonical HTTPS/site origin configuration and production rate-limit sizing. Previous development-tool advisory limitations remain documented in `REMEDIATION.md`.

The earlier `gemini-3.6-flash` availability probe used an 8-second HTTP deadline, which Gemini rejects because caller-set deadlines must be at least 10 seconds. The backend now defaults to `gemini-3.5-flash` and uses a 10-second client timeout; the configured-model availability probe accepted a request after that correction. Assistant evidence is rendered in the requested locale without a free-form AI rewrite. No credentials or raw upstream error bodies are logged by the probe.

## Reproducible Validation

```text
npm run lint
npm run typecheck
npm run build
npm --prefix backend run check
npm --prefix backend test
npm --prefix backend run test:assistant-eval
npm --prefix backend run test:contracts
npm --prefix backend run test:http
npm run test:browser
node backend/scripts/verifyAssistant.js
```

`verifyAssistant.js` writes `docs/ai-assistant-live-check.json`. PASS verifies the assistant flow, not a VERIFIED journey. Unit/UI fixtures are not live transportation data.

The current live-check scenarios include Tokyo rail questions in Vietnamese,
Japanese and English and a multi-turn line follow-up. The script records
per-request elapsed time and evidence states; it does not calculate factual
accuracy or prove the current extent of ODPT coverage.

For an optional live classifier check, run:

```text
npm --prefix backend run test:assistant-model
```

This uses the configured Gemini key/model for three canned English prompts:
explicit endpoints with an arrival deadline, a missing origin, and a greeting.
It makes real, potentially billable model requests but needs no HTTP backend
server or transportation feed. A deterministic fallback is reported as a failed
model check, even when it happens to match the expected intent. Only the canned
prompts are sent as model content; no real conversation history is used, and
credentials are never printed.

## Assistant Quality Change Validation

- Ferry endpoint follow-up:
  - Targeted backend tests: 71 passed, including local `/api/chat` regressions.
  - Intent benchmark: 40/40; backend syntax: 32 modules passed.
  - Changed-file lint and TypeScript check passed.
  - Live API checks confirmed no journey for Esashi to Oshima, catalogue
    `no_results` for the tourist variant, and the supported reverse sailing.
    These checks do not verify realtime ferry operation.
- Earlier answer-accuracy pass (bus, ferry, time wording):
  - Backend suite: 240 tests, 234 passed, 0 failed, 6 opt-in live feed
    contracts skipped.
  - Both ferry feed contracts passed when enabled.
  - Intent benchmark: no failures.
  - Lint and TypeScript passed.
  - Browser suite: 26 passed.
  - Production build: not rerun.
- Backend suite: 201 tests, 196 passed, 0 failed and 5 opt-in live feed contracts skipped.
- Backend syntax check: 30 modules passed. Repository lint and TypeScript check passed.
- Intent benchmark: 40/40 cases passed, including 34/34 origins, 33/33 destinations, 17/17 times, 16/16 dates, 14/14 directional time constraints and 10/10 missing-field expectations. None of the 25 complete route requests had missing endpoints.
- Live classifier check: 3/3 canned English prompts were accepted and matched their expected slots, with the latest CLI run taking 1.6–1.8 seconds per prompt. This is a point-in-time smoke check, not a broad accuracy or availability guarantee.
- A local HTTP probe using the installed Gen AI SDK confirmed that caller cancellation closes the response connection. No external model was used for that cancellation probe.
- The preceding UI validation passed a production build and 25 browser tests. Those UI gates were not rerun for this backend-only follow-up.
- Full live answer-quality and transportation-source accuracy remain unverified.

## Final Validation Record

This historical record predates removal of `/transit`, `/mobility` and `/my-mobility`.

Validated on 2026-10-05 against the production frontend on port 3000 and isolated backend on port 5001:

| Gate | Observed result |
| --- | --- |
| Frontend lint | Passed; zero errors/warnings |
| `npm run typecheck` | Passed |
| `npm run build` | Passed; retained routes compile |
| Backend syntax | 27 modules passed; no separate backend compilation step exists |
| Backend unit/API suite | 127 tests: 122 passed, 0 failed, 5 opt-in live contracts skipped |
| Explicit live contracts | ODPT, GBFS, ferry passed; Flex unconfigured and unproven rail pair explicitly skipped |
| Production browser suite | 8 passed |
| Live assistant flow checks | 10 passed; correct intents/tools, evidence and deterministic locale output |
| Configured Gemini availability | HTTP 400; no accepted explanation selection in live checks; limitation, not a passed AI generation test |
| HTTP smoke checks | All eight retained pages HTTP 200; invalid JSON/date/context safe HTTP 400 |
| Rail smoke query | Shinjuku/Tokyo returned no routes, zero VERIFIED journeys |
| Client-secret scan | 25 JS bundles; zero matches for configured Gemini and both ODPT keys |

Browser coverage includes all seven language controls, dashboard fallback responsiveness, saved-dialog Escape/focus, theme persistence, selected Route B/privacy, shared connection after navigation, three-section navigation, per-item mobile overflow, same-evidence Japanese/English/Vietnamese rendering, source inspection, loading/unavailable behavior, and detected language versus explicit preference.

The integrated browser additionally submitted a real Japanese Tokaido question through ChatPanel using Enter, received ODPT/UNKNOWN evidence, then rendered the same evidence in Vietnamese. Desktop/mobile screenshots and 390px DOM checks confirmed the final navigation labels fit. The three existing source-derived static ferry fixtures and twelve invalid derivatives passed the backend engine replay tests; they remain non-realtime test artifacts.

No production-readiness, complete Nagoya routing, accessibility guarantee or live Gemini success is claimed.

## Phase 2 Demo Experience

The assistant remains the primary product surface. No transport provider, database, booking, optimization engine or independent dashboard was added. Existing adapters, intent schemas, allowlists, source validation, freshness, rate limits and timeout handling remain in place.

### Chat and Response Presentation

- Welcome and conversation composers use a multiline textarea. Enter sends, Shift+Enter inserts a newline, and IME composition does not submit prematurely.
- Send/close/retry controls have at least 44px targets. Existing theme and seven-language controls persist.
- Messages have stable UUIDs, completion/error state, optional intent and evidence, plus retry metadata for failed requests.
- Request loading uses a localized real-request message. There is no fake tool-stage sequence or streaming; answers appear after the validated response.
- Source-backed answers have a source footer and a localized status indicator. Only VERIFIED receives the positive verified styling; UNKNOWN/UNAVAILABLE/INCOMPLETE/STALE/SIMULATION remain distinct.
- Follow-up focuses the existing composer. Retry submits a new request rather than treating previous assistant/error text as evidence.
- Requests have a bounded client deadline and localized timeout/source errors. New turns scroll into view without mandatory motion; loading motion respects reduced-motion preferences.
- The welcome/input trust message says answers use available open transportation data, not that every result is accurate or realtime.

### Answer-Specific Evidence

The existing EvidencePanel is reused. A lightweight per-answer View evidence button opens a native dialog containing only that answer's source evidence. Sources navigation contains the accumulated evidence in the current conversation.

The dialog has an accessible name, native modal semantics, Escape handling, a 44px close control, previous-focus restoration and bounded mobile scrolling. It displays curated source fields, subject, source status, source/retrieved timestamps and limitations rather than raw API JSON. Multiple source observations remain associated with their own fields; a generic ODPT label is not substituted for claim-level data.

### Context and Translation

`What about the Meitetsu line?` retains the train-status intent but changes the source subject. A duration follow-up reuses only the preceding user's subject and obtains current status evidence again. Neither path uses assistant prose as source facts. Railway metadata has a five-minute cache and in-flight deduplication; realtime status uses the current socket source snapshot, not that metadata cache.

Japanese source strings in a non-Japanese answer can be translated through the existing Gemini client. `/api/chat/translate` is covered by the chat rate limiter, request schema, size limit, deadline and cancellation context. Translation output has strict fields and preserves numeric tokens, but its meaning is not verified. The original answer remains visible and the separate translation is explicitly labeled unverified. It cannot change source status, calendar, times, IDs or route integrity.

Client translation requests are bounded and deduplicated, with a small short-lived cache across language/section changes. Successful server translations have a bounded cache/in-flight mechanism. No ODPT query is repeated solely to switch presentation language. If translation fails, original source text remains visible without an extra message; failures are logged without source text. Numeric/schema checks do not prove arbitrary free-form translation semantics, so such text is never marked as verified evidence.

Route replies summarize the first available itinerary, including each leg, available times, fare and verification limits. Additional choices remain in the structured route results and the selectable route list. Estimated durations and static schedules are labeled; missing arrival times and fares are not inferred. When ODPT provides an English station title, it is retained alongside the original name and used for Latin-script locales.

### Phase 2 Measured Checks

- Production build and TypeScript passed.
- Repository lint passed with no errors/warnings.
- Backend syntax: 27 modules passed; no separate backend compilation step exists.
- Backend suite: 135 tests, 130 passed, 0 failed, 5 opt-in contracts skipped. Every existing localized suggested question selects a supported intent rather than GENERAL; Chinese/French/Portuguese status/accessibility vocabulary was corrected without changing source-verification predicates.
- Production browser suite: 13 passed, including all prior regression coverage plus evidence dialog Escape/focus/no raw JSON, translated same-evidence language changes without duplicate requests, Enter/Shift+Enter, IME-safe implementation, follow-up focus, fresh retry, stale refusal, suggested-question submission/evidence linkage and 320/375/390/430/tablet/desktop layout checks. Mobile navigation also checks individual words do not fragment; textareas use 16px input text.
- Ten live assistant checks passed their intent/tool/evidence contracts. Tokaido and accessibility were UNKNOWN; Nagoya airport routing was UNAVAILABLE; fresh flight and GBFS observations were VERIFIED.
- Eight preserved pages returned HTTP 200; invalid date/JSON/context returned safe HTTP 400. The rail smoke query still produced no source-verified journey.

The archived ten-question live check predates the Gemini timeout/model correction and does not establish source availability after that change. A subsequent model availability probe succeeded; a new full live evidence-contract run has not been recorded. Browser regression tests cover the selected-locale AI reply and localized timestamp rendering; they use explicitly labeled response fixtures.

Mobile tests use real browser viewport resizing, including a reduced-height viewport to approximate keyboard space. They do not establish physical-device keyboard behavior for every Android/iOS browser. A station-derived coordinate or endpoint line remains a visualization, not GPS accuracy or a verified walking pathway.
# Transportation Data Source Audit

This document records the data sources that are actually wired into the application. It does not infer coverage from page names. Secrets were not read or printed during the audit.

## Classification and freshness rules

- **Realtime** means the provider record carries an operational source timestamp. It does not mean the HTTP response was just downloaded.
- ODPT and GBFS timestamps are reevaluated against the shared policy: fresh for 5 minutes, stale through 30 minutes, then expired.
- Scheduled and static records are never promoted to realtime. Route segments are verified only when their service date, calendar, times, and required realtime evidence pass deterministic validation.
- `retrievedAt` records when this server downloaded a response; `sourceTimestamp` or `dataTimestamp` records when the provider says the data was updated.
- A missing or invalid provider timestamp produces `unknown`, not `normal`.

## Source matrix

| Source | Endpoint/version used | Authentication | Data used | Time semantics and local cache | Failure/rate behavior | Audit result |
|---|---|---|---|---|---|---|
| ODPT Challenge JSON API | `https://api-challenge.odpt.org/api/v4/{resource}`; override with `ODPT_API_BASE_URL` | Server-only `acl:consumerKey` from `ODPT_API_CONSUMER_KEY` | See resource matrix below | `dc:date` is preserved as source time; `dct:valid` is used as an expiry when present. Static catalog caches are service-specific. `odpt:Train` is not cached. Train information is polled every 30 seconds by default. | 15 s timeout, 20 MiB response limit, at most two redirects. Missing credentials, denied access, rate limiting, and upstream failure now have distinct error codes. Upstream quota values were not available from a machine-readable official page and are therefore **UNVERIFIED**. | **PARTIAL**: response shape, provenance, timeout, and stale classification are enforced. Live coverage depends on the configured key/operator access. |
| ODPT production ferry GTFS | Default `https://api.odpt.org/api/v4/files/odpt/OkushiriIslandFerry/Okushiri_Esashi_Ferry_Route.zip`; override with `ODPT_FERRY_FEED_URL` | `ODPT_FERRY_API_CONSUMER_KEY`, falling back to `ODPT_API_CONSUMER_KEY` | `agency`, `routes`, `trips`, `stop_times`, `stops`, `calendar`, `calendar_dates`, `feed_info` | Static schedule. Requested feed date defaults to `20260101`. Six-hour memory cache. Provenance includes retrieval time, feed info, SHA-256, and HTTP Last-Modified when present. | 20 s timeout, ZIP entry/size/path checks. Missing key returns not-configured; 401/403 returns access-denied; other failures return upstream error. Provider quota is **UNVERIFIED**. | **WORKING in code / configured-source contract optional**: local parsing and service-calendar tests exist; live contract requires production credentials. |
| Public ODPT-hosted GBFS | Discovery: `api-public.odpt.org/api/v4/gbfs/{docomo-cycle-tokyo,docomo-cycle,hellocycling}/gbfs.json` | None | Discovery, `station_information`, `station_status` | Feed `last_updated` and station `last_reported` are preserved. 30 s memory cache. Counts and rent/return flags are nulled unless the evidence remains fresh. | 15 s timeout; concurrent downloads share one in-flight request. Provider quota is **UNVERIFIED**. | **WORKING**: public contract test exists and validates number/boolean/timestamp semantics when feed contracts are enabled. Exact producer GBFS version is discovered at runtime and is not hardcoded. |
| Optional GTFS-Flex | URL from `DEMAND_TRANSPORT_GTFS_URL`; no default feed | Feed-specific URL authentication only; no credential is added by this app | Core GTFS files plus `location_groups`, `locations`, `booking_rules`, and optional `locations.geojson` | Static/scheduled. Five-minute memory cache. The adapter validates service calendars. Provider version/update time is currently absent unless present in the parsed payload, so update metadata remains **PARTIAL**. | 20 s timeout and ZIP safety limits. Missing URL returns explicit `unavailable` with no invented routes. | **PARTIAL**: parser and deterministic routing exist; no source is configured by default and live contract coverage is skipped without a URL. |
| Google Gemini | Google Gen AI SDK, model from `GEMINI_MODEL` (`gemini-3.5-flash` default) | Server-only `GEMINI_API_KEY` | Ambiguous-intent refinement and optional source-text translation | No operational facts originate from Gemini. Intent classification receives the user message; translation receives selected source text. SDK timeout is 10 s; classification and translation have shorter application deadlines. | Missing key, timeout, or malformed classification uses deterministic intent. Translations are labeled unverified and displayed alongside the original. Provider quotas vary by account/model and are **UNVERIFIED** here. | **OPTIONAL**: Gemini cannot promote evidence freshness or verification; current live model availability is unverified. |
| OpenStreetMap raster tiles | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | None | Basemap only | Browser tile caching is managed by Leaflet/browser. No operational transport facts come from tiles. | OSMF requires visible attribution, valid identification, caching, no bulk/offline prefetch, and forbids bypassing limits. The app shows attribution, but production traffic capacity has not been load-tested. | **PARTIAL**: suitable for interactive development/low traffic; use a production tile provider or self-hosted tiles before material scale. |
| OpenStreetMap Nominatim | `https://nominatim.openstreetmap.org/search` with `jsonv2`, Japan country filter, and one-result limit | No secret; identifies requests with `GEOCODING_USER_AGENT` | Coordinates used for bike/coverage and map context | Results are cached for 24 hours and are derived lookup context, not transport operation status. | 10 s timeout. A contact-bearing user agent is required. Public Nominatim usage is capacity-limited; deployment traffic/policy conformance is **UNVERIFIED** until the actual user agent and request volume are reviewed. | **PARTIAL**: bounded and cached, but deployment-specific policy review remains. |
| Bundled station pathway snapshot | `backend/data/station-pathways.json` | None | Indoor nodes, pathways, and supported accessibility facts | Static bundled snapshot. Unknown accessibility values remain null. No source timestamp is fabricated. | No network failure. Coverage is limited to listed stations. | **PARTIAL**: deterministic routing is tested; not a live HokoNavi integration and must not be described as current comprehensive accessibility data. |

## ODPT resource matrix

All resources below use ODPT API v4 through the shared client and receive `source`, `retrievedAt`, `sourceTimestamp`, and freshness metadata.

| Resource | Purpose | Classification | Interpretation notes |
|---|---|---|---|
| `odpt:TrainInformation` | Operator/railway disruption notices | Realtime operational report | Status is derived only from explicit provider status or a narrowly recognized complete status phrase. Old/invalid timestamps become stale/unknown. |
| `odpt:Train` | Current train records | Realtime | Never cached by the client. ODPT does not provide GPS coordinates here; the map labels positions as station-derived. |
| `odpt:TrainTimetable` | Scheduled rail calls | Scheduled | Used with service date/calendar validation. It is not proof that a train is currently operating. |
| `odpt:RailwayFare` | Basic single-operator railway fare between two stations | Static | Queried by exact operator, origin and destination IDs for current-day direct ODPT rail results. Adult/child and paper/IC fields are kept separate; conflicting, expired or malformed records are rejected. Retrieval time is not an effective date. Access and coverage depend on the configured endpoint and key. |
| `odpt:Railway`, `odpt:Station`, `odpt:Operator`, `odpt:RailDirection` | Rail catalog and relationships | Static/catalog | Used to resolve identifiers and station sequences. Catalog cache age is not presented as live status. |
| `odpt:Airport`, `odpt:AirportTerminal` | Airport catalog | Static/catalog | Used for selection and labels only. |
| `odpt:FlightInformationArrival`, `odpt:FlightInformationDeparture` | Current flight information | Realtime when timestamped | Cached for one minute by the flight context service; evidence reuses provider timestamps. |
| `odpt:FlightSchedule` | Published flight schedule | Scheduled | Must not be described as live flight operation. |
| `odpt:Bus`, `odpt:BusroutePattern`, `odpt:BusTimetable`, `odpt:BusstopPole`, `odpt:BusroutePatternFare` | Live bus records, network catalog, schedules, stops, fares | Mixed realtime/scheduled/static | The catalog is cached for one minute. Current code explicitly states that complete dated journey feasibility may be unavailable. |

## Cache and stale-data audit

- Socket.IO may replay the last train-information payload to a newly connected client. Both the train-status page and dashboards reevaluate source freshness every 30 seconds; old payloads become stale rather than remaining normal.
- GBFS snapshots reevaluate station freshness on every returned search and remove live counts/flags when they age out.
- Route verification rejects required realtime segments unless freshness is `fresh`.
- Map rail tones reevaluate `sourceTimestamp` and use `unknown` for old records.
- Static ferry, Flex, timetable, station, railway, and pathway data is labeled scheduled/static and does not masquerade as live operation.

## Documentation and verification limits

The official ODPT developer portal was reachable but its detailed schema was client-rendered and not machine-readable in this environment. Endpoint paths, fields, and interpretation above were verified against the actual client code and optional feed-contract tests. Provider quota numbers and undocumented update guarantees remain **UNVERIFIED** rather than guessed. GTFS Schedule, GTFS Realtime, GBFS, and OSM tile-policy references were accessible and used to check classification and usage assumptions.

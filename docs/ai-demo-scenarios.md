# AI Assistant Demo Scenarios

## Demo Rules

Use the home assistant, then open View evidence. These scenarios were exercised against the configured backend on 2026-10-05; the point-in-time record is `ai-assistant-live-check.json`. Recheck before presentation. A flow-check PASS is not a VERIFIED journey or a guarantee that source operation is unchanged.

Do not promise a delay, normal service, elevator, next departure or usable alternative in advance. An accurate UNKNOWN/INCOMPLETE/UNAVAILABLE response is a supported demonstration of the trust boundary. No screenshot or test fixture should be described as realtime.

Current limitation: the configured Gemini request returned HTTP 400 and no model explanation was accepted in the live flow checks. These scenarios demonstrate validated tools plus deterministic localized evidence responses, not confirmed live Gemini generation. Resolve model/API configuration before presenting that part as operational.

## Phase 2 Primary Demo Run

The following three demo workflows passed browser/API checks. **Workflow PASS is not the VERIFIED transportation state.** Their captured source states are listed explicitly; do not claim three verified realtime train journeys from these tests.

| Demo | Question / action | Flow validation | Captured source state |
| --- | --- | --- | --- |
| 1. Realtime status and evidence | `東海道本線は今遅れていますか？`, then View evidence | TRAIN_STATUS → getTrainStatus → current ODPT → timestamp/freshness validation → localized answer; native dialog Escape/focus tested | UNKNOWN; the available notice does not produce a verified current delay under existing strict normalization |
| 2. Multilingual conversation | Ask in Japanese, switch to English/Vietnamese, then ask `How long has it been delayed?` | The same stored evidence renders equivalent facts; explicit language wins; follow-up refreshes the subject's tool evidence; source translation cache behavior tested with labeled UI fixtures | Source state remains unchanged; missing delay duration stays unknown |
| 3. Honest accessibility | `ベビーカーで利用しやすいですか？` or `Does Nagoya Station have a wheelchair-accessible elevator to this platform?` | ACCESSIBILITY_QUERY → configured station source → honest unavailable-fields response; no elevator/platform guarantee | UNKNOWN; no configured authoritative Pathways/elevator source |

For positive source-observation demonstrations, `Show flights arriving at Haneda` and `Find DOCOMO bike share stations in Tokyo` both returned fresh VERIFIED observations in the Phase 2 live check. These verify source fields/availability, not a usable complete journey. Recheck immediately before the presentation.

The three source-derived static ferry regression journeys remain accepted by the production engine and their invalid derivatives are rejected, but they are one corridor on three dates and are explicitly non-realtime fixtures. They are not substitutes for three live operational route demonstrations.

### Presentation Checklist

1. Open the assistant home; pick a localized suggested question or type a request.
2. Observe the real loading message, followed by the source/status response.
3. Open View evidence. Confirm the source subject and timestamps; no raw JSON appears.
4. Press Escape and confirm focus returns to the evidence button.
5. Change Japanese → English → Vietnamese without losing the conversation.
6. Ask a follow-up; ensure unavailable duration is not replaced by an invented number.
7. For a failed request, use Try again; it performs a new request.
8. Confirm UNKNOWN/STALE/UNAVAILABLE never use the positive verified styling.

Do not advertise live AI translation until the configured Gemini request succeeds. When it is unavailable, the visible original text and translation-unavailable message are the intended fallback. UI fixtures used to exercise successful translation are not competition source data.

## 1. Japanese Railway Status

- User question: `東海道本線は今遅れていますか？`
- Intent: TRAIN_STATUS / `railway_status`.
- Tool: `getTrainStatus`.
- Source: ODPT railway metadata and cached source TrainInformation.
- Expected evidence: resolved railway ID/name, source status fields, source/retrieved timestamps, freshness, original notice.
- Expected response: recognized fresh status only; otherwise an explicit UNKNOWN/STALE answer. At capture this was UNKNOWN with a preserved original notice, not a confirmed delay.
- Language: Japanese.
- Limitations: operator/region and recognized structured status matter. A notice string is not independently translated into invented current facts; duration is absent unless explicitly source-provided.

## 2. Same Evidence in English and Vietnamese

- User question: `Is the Tokaido Line delayed?`
- Intent: TRAIN_STATUS / `railway_status`.
- Tool: `getTrainStatus`.
- Source: the same ODPT railway/status sources.
- Expected evidence: source IDs/timestamps and normalized status, without invented delay minutes.
- Expected response: source-backed English answer. Change the existing language control to Vietnamese; the stored facts and timestamps remain identical while labels change.
- Language: English, then Vietnamese.
- Limitations: this demonstrates equivalent presentation, not independent data availability in every language. Original source notices may be untranslated. Explicit language selection overrides message detection.

## 3. Delay Follow-Up Without a Duration

- User question: after Scenario 1, `何分くらいですか？`
- Intent: TRAIN_STATUS / `railway_status`, using the last user subject.
- Tool: refreshed `getTrainStatus`, not reuse of assistant prose.
- Source: ODPT.
- Expected evidence: current source report for the previous railway; numeric duration only when supplied by the source.
- Expected response: at capture, `現在の情報源から遅延時間を確認できません。` No approximate number is created.
- Language: Japanese, or the explicitly selected language.
- Limitations: source notices may not contain a machine-verifiable duration. A railway-level report does not prove a particular train's delay.

## 4. Honest Accessibility Response

- User question: `ベビーカーで利用しやすいですか？`
- Intent: ACCESSIBILITY_QUERY / `accessibility_requirements`.
- Tool: `getAccessibilityInformation`.
- Source: current ODPT station catalogue; no configured Pathways/elevator provider.
- Expected evidence: absent accessibility fields or unresolved subject, with UNKNOWN data status.
- Expected response: `現在の情報源に確認済みのアクセシビリティ情報はありません。` No stairs/elevator suitability claim.
- Language: Japanese.
- Limitations: a station name and authoritative accessibility provider are required for stronger advice. This is a refusal/unknown demonstration, not verified accessibility.

## 5. Nagoya Airport Route Refusal

- User question: `名古屋駅から中部国際空港までどう行けばいいですか？`
- Intent: ROUTE_QUERY / `route_planning`.
- Tool: existing production `searchRoutes`.
- Source: configured ODPT/GBFS/GTFS adapters through the existing route engine.
- Expected evidence: normalized route response and explicit empty/incomplete/source-error state.
- Expected response: at capture, no source-verified journey was available, so UNAVAILABLE. No invented Meitetsu schedule, connection, fare or walking leg.
- Language: Japanese.
- Limitations: current rail/bus calendar proof and bounded catalogue coverage do not establish this route. Do not present it as a successful Nagoya itinerary.

## 6. Source-Reported Flight Fields

- User question: `Show flights arriving at Haneda`.
- Intent: FLIGHT_STATUS / `flight_information`.
- Tool: `searchFlight`, reusing the existing flight context adapter.
- Source: ODPT airport metadata and FlightInformationArrival.
- Expected evidence: actual source flight identifiers/numbers, separately labeled scheduled/actual times, source timestamp and retrieval time.
- Expected response: returned source fields only. At capture one record was fresh and source-observation VERIFIED; that is not a verified door-to-door route.
- Language: English.
- Limitations: missing actual times remain unknown; a scheduled arrival is not proof a flight landed. Flight numbers/results can change. Do not promise a particular airline record.

## 7. Static Ferry Information

- User question: `奥尻のフェリー時刻表を教えてください`.
- Intent: FERRY_STATUS / `ferry_information`.
- Tool: `searchFerry`.
- Source: configured ODPT Okushiri/Esashi GTFS ferry archive.
- Expected evidence: real route/ports and date-specific entries when a date/port is resolved.
- Expected response: source catalogue, explicitly static and INCOMPLETE as a journey; no realtime operational claim.
- Language: Japanese.
- Limitations: a ferry catalogue is not a normalized journey. A static schedule does not establish weather-related service, accessibility, capacity or booking. The separate three source-derived ferry fixtures are one corridor on different dates and are never live data.

## 8. Fresh Bike Availability

- User question: `Find DOCOMO bike share stations in Tokyo`.
- Intent: bike availability / `bike_sharing`.
- Tool: `searchBikeShare`, reusing the existing GBFS/context adapters.
- Source: configured DOCOMO Tokyo GBFS discovery/information/status feeds.
- Expected evidence: station IDs, zero/null counts, rental/return flags, timestamps and freshness.
- Expected response: station bike/dock counts only while fresh; zero is displayed as zero, missing/stale as unknown. At capture fresh source observations were VERIFIED.
- Language: English.
- Limitations: station availability does not prove a timed bike journey, ride duration, safe cycle path or available bike on arrival. Catalogue matching by name is not guaranteed geographical-nearest ordering.

## 9. Station Information

- User question: `Tell me station information for Tokyo Station`.
- Intent: STATION_QUERY / `station_information`.
- Tool: `searchRailway`.
- Source: ODPT Station catalogue.
- Expected evidence: actual station IDs, localized source titles, railway IDs and source codes when provided.
- Expected response: matching source catalogue records, labeled INCOMPLETE for journey feasibility.
- Language: English.
- Limitations: different operators can have separate station records; listing a station does not prove transfers, accessible pathways or a working route.

## Do Not Demonstrate as Established Capabilities

Operational Flex booking, guaranteed accessible paths, verified Nagoya tourist loops, reliable multimodal alternatives, inferred delay duration, next-train predictions without source fields, or GPS vehicle accuracy where only station-derived coordinates exist.

If a simulated disruption is used, keep SIMULATION separate from source operation and show an alternative only when the existing engine verifies it. Otherwise say that a verified alternative cannot currently be established.
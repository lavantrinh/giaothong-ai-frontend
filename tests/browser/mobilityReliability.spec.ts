import { expect, test } from "@playwright/test"
import { formatEvidenceDateTime, renderAssistantEvidence } from "../../lib/assistantEvidence.mjs"

test("all application routes render without document overflow on desktop and mobile", async ({ page }) => {
  const routes = ["/", "/train-status", "/map"]
  const viewports = [
    { width: 1280, height: 800 },
    { width: 390, height: 720 },
  ]

  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    for (const route of routes) {
      await page.goto(route)
      await expect(page.locator("main").first()).toBeVisible()
      const dimensions = await page.evaluate(() => ({
        documentWidth: document.documentElement.scrollWidth,
        viewportWidth: document.documentElement.clientWidth,
      }))
      expect(dimensions.documentWidth, `${route} overflows at ${viewport.width}px`).toBeLessThanOrEqual(dimensions.viewportWidth + 1)
    }
  }
})

test("removed routes return not found", async ({ request }) => {
  for (const route of ["/transit", "/mobility", "/my-mobility", "/saved-places", "/commute"]) {
    expect((await request.get(route)).status(), route).toBe(404)
  }
})

test("assistant remains interactive without repeated page reloads", async ({ page }) => {
  let navigations = 0
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) navigations += 1
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  const input = page.getByRole("textbox", { name: "Enter a transit query" })
  await input.fill("Test draft")
  await page.waitForTimeout(5000)
  expect(navigations).toBe(1)
  await expect(input).toHaveValue("Test draft")
})

test("language switching and responsive assistant support all seven locales", async ({ page }) => {
  await page.goto("/")
  for (const locale of ["vi", "en", "ja", "zh-CN", "ko", "pt-BR", "fr"]) {
    await page.locator("select[aria-label]").first().selectOption(locale)
    await expect(page.locator("html")).toHaveAttribute("lang", locale)
    await expect(page.locator("nav").getByRole("link")).toHaveCount(3)
  }
  for (const width of [1440, 768, 430, 390, 375, 320]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    expect(await page.locator("nav a").evaluateAll((anchors) => anchors.every((anchor) => anchor.scrollWidth <= anchor.clientWidth))).toBe(true)
  }
})

test("Japanese is the default until the user explicitly selects another language", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("html")).toHaveAttribute("lang", "ja")
  await expect(page.getByRole("textbox", { name: "交通情報を検索" })).toBeVisible()
  await page.locator("select[aria-label]").first().selectOption("vi")
  await page.reload()
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
})

test("theme persists through navigation", async ({ page }) => {
  await page.goto("/train-status")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("button", { name: "Switch to dark theme", exact: true }).click()
  await expect(page.locator("main").first()).toHaveClass(/dark/)
  await page.getByRole("link", { name: "AI Assistant", exact: true }).click()
  await expect(page.locator("main").first()).toHaveClass(/dark/)
})

test("existing saved places remain available to the assistant only when needed", async ({ page }) => {
  const places = [
    { id: "home", name: "Test home", type: "home", latitude: 35.6, longitude: 139.7, address: "Test origin" },
    { id: "work", name: "Test work", type: "work", latitude: 35.7, longitude: 139.8, address: "Test destination" },
  ]
  const requests: Array<Record<string, unknown>> = []
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON())
    await route.fulfill({ json: { reply: "Saved-place fixture only.", evidence: [] } })
  })
  await page.addInitScript((storedPlaces) => {
    localStorage.setItem("michiflow-saved-places:v1", JSON.stringify(storedPlaces))
  }, places)
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("Go to work")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect.poll(() => requests.length).toBe(1)
  expect(requests[0].savedPlaces).toEqual(places)
  await expect(page.getByText("Saved-place fixture only.")).toBeVisible()
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("Is the train delayed?")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect.poll(() => requests.length).toBe(2)
  expect(requests[1].savedPlaces).toEqual([])
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("michiflow-saved-places:v1") || "null"))).toEqual(places)
})

test("Route B selection is used by chat and unrelated requests disclose no saved places", async ({ page }) => {
  const from = { id: "fixture-a", name: "UI fixture origin", latitude: null, longitude: null }
  const to = { id: "fixture-b", name: "UI fixture destination", latitude: null, longitude: null }
  const access = { status: "unavailable", wheelchairAccessible: null, strollerAccessible: null, stairs: null, elevators: null, escalators: null, accessibleEntrance: null, platformAccessible: null, pathways: null, details: [], source: null, updatedAt: null }
  const make = (id: string, duration: number) => ({ id, departure: from, arrival: to, duration, transfers: 0, walkingDuration: null, estimatedCost: null, reliability: { status: "scheduled", reasons: [] }, accessibility: access, integrity: "incomplete", segments: [{ id: `${id}-segment`, mode: "railway", routeName: "UI test fixture", operator: "UI test fixture", lineId: "fixture", from, to, departureTime: "10:00", arrivalTime: "10:30", duration, realtimeStatus: { status: "scheduled", delayMinutes: null, updatedAt: null }, platform: null, accessibility: access, demandTransport: null, geometry: null, source: "UI test fixture" }] })
  const requests: Array<Record<string, unknown>> = []
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON())
    await route.fulfill({ json: requests.length === 1 ? { reply: "UI test fixture, not transportation data.", routes: { status: "partial", recommendedRouteId: "route-a", routes: [make("route-a", 20), make("route-b", 30)] } } : { reply: "UI context captured, no live simulation was performed." } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("From UI fixture origin to UI fixture destination")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect(page.getByRole("button", { name: "What-if simulation" })).toHaveCount(0)
  await page.locator('button[aria-pressed]').filter({ hasText: "30 min" }).first().click()
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("What if I miss this train?")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect.poll(() => requests.length).toBe(2)
  expect((requests[1].conversationContext as { selectedRouteId: string }).selectedRouteId).toBe("route-b")
  expect(requests[1].savedPlaces).toEqual([])
})

test("train status keeps alternative routes but hides the what-if action", async ({ page }) => {
  await page.route("**/api/train-information", async (route) => {
    await route.fulfill({ json: [{
      "odpt:railway": "odpt.Railway:Fixture.Line",
      "odpt:trainInformationStatus": "delayed",
      "dc:date": new Date().toISOString(),
    }] })
  })
  await page.route("**/api/train-status-metadata", async (route) => {
    await route.fulfill({ json: {} })
  })
  await page.route("**/api/train-status-translations", async (route) => {
    await route.fulfill({ json: { statuses: route.request().postDataJSON().statuses } })
  })
  await page.goto("/train-status")
  await page.locator("select[aria-label]").first().selectOption("en")
  await expect(page.getByRole("link", { name: "Find alternative routes" })).toBeVisible()
  await expect(page.getByRole("link", { name: "What if this line is suspended" })).toHaveCount(0)
})

test("route answer summarizes one option and the selectable list distinguishes scheduled departures", async ({ page }) => {
  const from = { id: "tokyo", name: "東京", nameEn: "Tokyo", latitude: null, longitude: null }
  const to = { id: "shinjuku", name: "新宿", nameEn: "Shinjuku", latitude: null, longitude: null }
  const access = { status: "unavailable", wheelchairAccessible: null, strollerAccessible: null, stairs: null, elevators: null, escalators: null, accessibleEntrance: null, platformAccessible: null, pathways: null, details: [], source: null, updatedAt: null }
  const make = (id: string, departureTime: string) => ({
    id, departure: from, arrival: to, duration: 14, durationEstimated: true, transfers: 0, walkingDuration: null,
    estimatedCost: null, reliability: { status: "scheduled", reasons: [] }, accessibility: access, integrity: "incomplete",
    segments: [{ id, mode: "railway", routeName: "Chuo Rapid Line", operator: "JR East", lineId: "fixture", from, to, departureTime, arrivalTime: null, duration: 14, realtimeStatus: { status: "scheduled", delayMinutes: null, updatedAt: null }, accessibility: access, source: "ODPT", serviceDate: "2026-11-22", timeBasis: "schedule" }],
  })


  const routes = [make("route-a", "10:12"), make("route-b", "10:10"), make("route-c", "10:00")]
  const result = { status: "partial", recommendedRouteId: "route-a", routes }
  const evidence = [{ sourceId: "route-fixture", source: "ODPT", kind: "normalized_routes", retrievedAt: new Date().toISOString(), payload: result }]
  let translationRequests = 0
  await page.route("**/api/chat/translate", async (route) => {
    translationRequests += 1
    await route.fulfill({ json: { locale: "vi", status: "unavailable", translations: [] } })
  })
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({ json: { reply: renderAssistantEvidence(evidence, "vi"), evidence, routes: result } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("vi")
  await page.getByRole("textbox").fill("Từ Tokyo đến Shinjuku")
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click()
  await expect(page.getByText("Tokyo → Shinjuku", { exact: true }).first()).toBeVisible()
  await expect(page.getByText("Một số nguồn dữ liệu hiện không khả dụng.")).toHaveCount(0)
  await expect(page.locator("li").filter({ hasText: /Chuo Rapid Line.*10:12/ })).toBeVisible()
  await expect(page.getByText("Giờ đến: chưa có trong nguồn")).toHaveCount(0)
  await expect(page.getByText("Các lựa chọn khác có trong danh sách hành trình.")).toHaveCount(0)
  const options = page.locator("button[aria-pressed]").filter({ hasText: "Chuo Rapid Line" })
  await expect(options).toHaveCount(3)
  await expect(options.nth(0)).toContainText("10:12")
  await expect(options.nth(1)).toContainText("10:10")
  await expect(options.nth(2)).toContainText("10:00")
  await options.nth(1).click()
  await expect(options.nth(1)).toHaveAttribute("aria-pressed", "true")
  expect(translationRequests).toBe(0)
})

test("fare details and selected route are preserved in a fare follow-up", async ({ page }) => {
  const from = { id: "a", name: "Tokyo", latitude: null, longitude: null }
  const to = { id: "b", name: "Ueno", latitude: null, longitude: null }
  const access = { status: "unavailable", wheelchairAccessible: null, strollerAccessible: null, stairs: null, elevators: null, escalators: null, accessibleEntrance: null, platformAccessible: null, pathways: null, details: [], source: null, updatedAt: null }
  const fare = { source: "ODPT", sourceId: "fixture", operatorId: "fixture", fromStation: "a", toStation: "b", sourceTimestamp: null, retrievedAt: "2026-10-09T07:34:00Z", validUntil: null, adult: { paper: 210, ic: 209 }, child: { paper: 110, ic: null } }
  const make = (id: string, duration: number) => ({
    id, departure: from, arrival: to, duration, transfers: 0, walkingDuration: null, estimatedCost: null, fare, fareLookupStatus: "available",
    reliability: { status: "scheduled", reasons: [] }, accessibility: access, integrity: "incomplete",
    segments: [{ id, mode: "railway", routeName: "Fixture line", operator: "Fixture", from, to, departureTime: "10:00", arrivalTime: "10:30", duration, realtimeStatus: { status: "scheduled", delayMinutes: null, updatedAt: null }, accessibility: access, source: "ODPT" }],
  })
  const requests: Array<Record<string, unknown>> = []
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON())
    const result = { status: "partial", recommendedRouteId: "route-a", routes: [make("route-a", 20), make("route-b", 30)] }
    await route.fulfill({ json: { reply: "Fare fixture", routes: result } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("From Tokyo to Ueno")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  const second = page.locator("button[aria-pressed]").filter({ hasText: "30 min" }).first()
  await expect(page.getByText(/Adult paper ticket/)).toBeVisible()
  await expect(page.getByText(/Adult IC card/)).toBeVisible()
  await second.click()
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("What about the child fare?")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect.poll(() => requests.length).toBe(2)
  expect((requests[1].conversationContext as { selectedRouteId: string }).selectedRouteId).toBe("route-b")
})

test("chat route results show three compact departures and expand the rest on demand", async ({ page }) => {
  const from = { id: "tokyo", name: "Tokyo", latitude: null, longitude: null }
  const to = { id: "shinjuku", name: "Shinjuku", latitude: null, longitude: null }
  const access = { status: "unavailable", wheelchairAccessible: null, strollerAccessible: null, stairs: null, elevators: null, escalators: null, accessibleEntrance: null, platformAccessible: null, pathways: null, details: [], source: null, updatedAt: null }
  const routes = Array.from({ length: 8 }, (_, index) => {
    const id = `departure-${index}`
    const departureTime = `10:${String(index).padStart(2, "0")}`
    return {
      id, departure: from, arrival: to, duration: 14, transfers: 0, walkingDuration: null, estimatedCost: null,
      reliability: { status: "scheduled", reasons: [] }, accessibility: access, integrity: "incomplete",
      segments: [{ id, mode: "railway", routeName: "Chuo Rapid Line", operator: "JR East", lineId: "fixture", from, to, departureTime, arrivalTime: null, duration: 14, realtimeStatus: { status: "scheduled", delayMinutes: null, updatedAt: null }, accessibility: access, source: "ODPT", serviceDate: "2026-11-22", timeBasis: "schedule" }],
    }
  })
  const requests: Array<Record<string, unknown>> = []
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON())
    const result = { status: "partial", recommendedRouteId: routes[0].id, routes, sourceErrors: [{ mode: "bus", code: "source_unavailable" }] }
    await route.fulfill({ json: { reply: "Compact fixture", routes: result } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("From Tokyo to Shinjuku")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect(page.getByText("Some data sources are currently unavailable.")).toBeVisible()
  const compactPanel = page.locator("section").filter({ hasText: "Departure times (8)" }).last()
  await expect(compactPanel.locator('button[aria-pressed]')).toHaveCount(3)
  await page.getByRole("button", { name: "Show all 8 departures" }).click()
  await expect(compactPanel.locator('button[aria-pressed]')).toHaveCount(8)
  const lastDeparture = compactPanel.locator('button[aria-pressed]').filter({ hasText: "10:07" })
  await lastDeparture.click()
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("What about the child fare?")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect.poll(() => requests.length).toBe(2)
  expect((requests[1].conversationContext as { selectedRouteId: string }).selectedRouteId).toBe("departure-7")
})

test("failed translation leaves source text visible without an extra failure message", async ({ page }) => {
  let translationRequests = 0
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({ json: { reply: "東京", evidence: [] } })
  })
  await page.route("**/api/chat/translate", async (route) => {
    translationRequests += 1
    await route.fulfill({ json: { locale: "vi", status: "unavailable", translations: [] } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("vi")
  await page.getByRole("textbox").fill("Translation failure fixture")
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click()
  await expect(page.getByText("東京", { exact: true })).toBeVisible()
  await expect.poll(() => translationRequests).toBe(1)
  await expect(page.getByText("東京", { exact: true }).locator("..")).toHaveAttribute("aria-busy", "false")
  await expect(page.getByText("Chưa thể dịch bằng AI; giữ nguyên văn bản nguồn.")).toHaveCount(0)
})

test("shared connection remains connected after client-side navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto("/train-status")
  await page.locator("select[aria-label]").first().selectOption("en")
  await expect(page.locator("header").first()).toContainText("Connected", { timeout: 15000 })
  await page.getByRole("link", { name: "AI Assistant", exact: true }).click()
  await expect(page.getByRole("heading", { name: "AI Mobility Assistant", exact: true })).toBeVisible()
  await expect(page.locator("header").first()).toContainText("Connected")
  await expect(page.locator("header").first()).not.toContainText("Connecting")
})

test("assistant home has only three primary sections and preserves chat through section switching", async ({ page }) => {
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await expect(page.getByRole("heading", { name: "AI Mobility Assistant", exact: true })).toBeVisible()
  await expect(page.locator("nav").getByRole("link")).toHaveCount(3)
  await expect(page.locator("nav")).not.toContainText("Train status")
  await page.getByRole("link", { name: "Evidence / Sources", exact: true }).click()
  await expect(page.getByText("No evidence is available for this conversation yet.")).toBeVisible()
  await page.getByRole("link", { name: "Settings / Preferences", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Settings / Preferences", exact: true })).toBeVisible()
  await page.getByRole("link", { name: "AI Assistant", exact: true }).click()
  await expect(page.getByRole("textbox", { name: "Enter a transit query" })).toBeVisible()
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  }
})

test("mobility preferences persist and are included in assistant requests", async ({ page }) => {
  const requests: Array<Record<string, unknown>> = []
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON())
    await route.fulfill({ json: { reply: "Preference fixture only.", evidence: [] } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("link", { name: "Settings / Preferences", exact: true }).click()
  await page.getByRole("combobox", { name: "Compare by", exact: true }).selectOption("fewest_transfers")
  await page.getByRole("checkbox", { name: "Avoid stairs", exact: true }).check()
  await page.reload()
  await expect(page.getByRole("combobox", { name: "Compare by", exact: true })).toHaveValue("fewest_transfers")
  await expect(page.getByRole("checkbox", { name: "Avoid stairs", exact: true })).toBeChecked()
  await page.getByRole("link", { name: "AI Assistant", exact: true }).click()
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("From Tokyo to Ueno")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect.poll(() => requests.length).toBe(1)
  expect(requests[0].mobilityPreferences).toMatchObject({
    routePreference: "fewest_transfers",
    accessibilityPreferences: { avoidStairs: true },
  })
})

test("same UI-only evidence retains facts across Japanese English Vietnamese and exposes its source", async ({ page }) => {
  const stamp = new Date().toISOString()
  let requests = 0
  await page.route("**/api/chat", async (route) => {
    requests += 1
    await route.fulfill({ json: { reply: "UI REGRESSION FIXTURE, NOT REALTIME TRANSPORTATION DATA", evidence: [{ sourceId: "UI-ONLY-EVIDENCE", source: "ODPT", sourceType: "realtime", kind: "railway_status", retrievedAt: stamp, dataTimestamp: stamp, freshness: "fresh", payload: { records: [{ "odpt:railway": "UI-ONLY-SUBJECT", "odpt:trainInformationStatus": "unknown", "dc:date": stamp, delayMinutes: null }] } }] } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("ja")
  await page.getByRole("textbox", { name: "交通情報を検索" }).fill("UI fixture only")
  await page.getByRole("button", { name: "送信", exact: true }).click()
  await expect(page.getByText("運行状況は確認できません", { exact: false })).toBeVisible()
  await page.locator("select[aria-label]").first().selectOption("en")
  await expect(page.getByText("has an undetermined service status", { exact: false })).toBeVisible()
  const evidenceButton = page.getByRole("button", { name: "View evidence", exact: true })
  await evidenceButton.click()
  await expect(page.getByRole("dialog")).toBeVisible()
  await expect(page.getByRole("dialog")).toContainText("UNKNOWN")
  await expect(page.getByRole("dialog")).toContainText(formatEvidenceDateTime(stamp, "en"))
  await expect(page.getByRole("dialog").locator("pre")).toHaveCount(0)
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(evidenceButton).toBeFocused()
  await page.locator("select[aria-label]").first().selectOption("vi")
  await expect(page.getByText("chưa thể xác định tình trạng hoạt động", { exact: false })).toBeVisible()
  expect(requests).toBe(1)
  await page.getByRole("link", { name: "Nguồn dữ liệu", exact: true }).click()
  await expect(page.getByRole("tabpanel")).toContainText("UNKNOWN")
  await expect(page.getByRole("tabpanel")).toContainText(formatEvidenceDateTime(stamp, "vi"))
  await expect(page.getByRole("tabpanel")).toContainText("UI-ONLY-SUBJECT")
  await page.getByRole("link", { name: "Trợ lý AI", exact: true }).click()
  await expect(page.getByText("UI fixture only", { exact: true })).toBeVisible()
})

test("validated AI replies use the requested locale while source timestamps stay localized", async ({ page }) => {
  const stamp = new Date().toISOString()
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({ json: {
      reply: "The Yamanote Line is reporting delays.",
      replyMode: "ai",
      evidence: [{
        sourceId: "UI-AI-REPLY",
        source: "ODPT",
        sourceType: "realtime",
        kind: "railway_status",
        retrievedAt: stamp,
        dataTimestamp: stamp,
        freshness: "fresh",
        payload: { records: [{ lineTitle: { en: "Yamanote Line" }, "odpt:trainInformationStatus": "delayed", "dc:date": stamp }] },
      }],
    } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("UI naturalized reply")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect(page.getByText("The Yamanote Line is reporting delays.", { exact: false })).toBeVisible()
  await page.locator("select[aria-label]").first().selectOption("vi")
  await expect(page.getByText("Chậm trễ", { exact: false })).toBeVisible()
  await page.getByRole("button", { name: "Xem nguồn", exact: true }).click()
  await expect(page.getByRole("dialog")).toContainText(formatEvidenceDateTime(stamp, "vi"))
})

test("accessibility clarification shows next steps and stays unknown across locale changes", async ({ page }) => {
  let requests = 0
  await page.route("**/api/chat", async (route) => {
    requests += 1
    await route.fulfill({ json: {
      reply: "UI ACCESSIBILITY CLARIFICATION FIXTURE",
      replyMode: "evidence",
      evidence: [{
        sourceId: "UI-ACCESSIBILITY-CLARIFICATION",
        source: "ODPT",
        kind: "accessibility",
        retrievedAt: new Date().toISOString(),
        payload: { status: "needs_information", missingFields: ["station"], station: null },
      }],
    } })
  })
  await page.goto("/")
  await page.getByRole("textbox", { name: "交通情報を検索" }).fill("ベビーカーの利用に関する情報はありますか？")
  await page.getByRole("button", { name: "送信", exact: true }).click()
  await expect(page.getByRole("tabpanel")).toContainText("利用する駅名、または出発駅と到着駅を教えてください。")
  await expect(page.getByRole("tabpanel")).toContainText("エレベーター")
  await expect(page.getByRole("tabpanel")).toContainText("公式駅構内図")
  await expect(page.locator('[data-data-status="UNKNOWN"]')).toBeVisible()
  await expect(page.getByText("情報源に接続できません。もう一度お試しください。", { exact: true })).toHaveCount(0)
  await page.locator("select[aria-label]").first().selectOption("en")
  await expect(page.getByRole("tabpanel")).toContainText("station name, or your origin and destination")
  await expect(page.getByRole("tabpanel")).toContainText("official station map")
  await expect(page.locator('[data-data-status="UNKNOWN"]')).toBeVisible()
  expect(requests).toBe(1)
})

test("loading and unavailable states do not imply normal operation", async ({ page }) => {
  let release: (() => void) | undefined
  const waitForResponse = new Promise<void>((resolve) => { release = resolve })
  await page.route("**/api/chat", async (route) => {
    await waitForResponse
    await route.fulfill({ json: { reply: "UI ONLY unavailable fixture", evidence: [{ sourceId: "UI-ONLY-UNAVAILABLE", source: "unavailable", sourceType: "unavailable", kind: "railway_status", retrievedAt: new Date().toISOString(), dataTimestamp: null, freshness: "unknown", payload: { status: "unavailable" } }] } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("textbox", { name: "Enter a transit query" }).fill("UI only unavailable source")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect(page.getByText("Checking the latest transportation information...", { exact: true })).toBeVisible()
  await expect(page.getByText("Normal", { exact: true })).toHaveCount(0)
  release?.()
  await expect(page.getByText("Transportation source information cannot currently be verified.", { exact: false })).toBeVisible()
})

test("message language is detected until an explicit selection overrides it", async ({ page }) => {
  const requestedLocales: string[] = []
  await page.route("**/api/chat", async (route) => {
    requestedLocales.push(route.request().postDataJSON().locale)
    await route.fulfill({ json: { reply: "UI LANGUAGE REGRESSION FIXTURE ONLY" } })
  })
  await page.goto("/")
  await page.getByRole("textbox").fill("Is the Tokaido Line delayed?")
  await page.getByRole("button", { name: /^(?:Gửi tin nhắn|Send message|送信)$/ }).click()
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
  await expect.poll(() => requestedLocales.length).toBe(1)
  expect(requestedLocales[0]).toBe("en")
  await page.locator("select[aria-label]").first().selectOption("vi")
  await page.getByRole("textbox").fill("東海道本線は今遅れていますか？")
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click()
  await expect.poll(() => requestedLocales.length).toBe(2)
  expect(requestedLocales[1]).toBe("vi")
  await expect(page.locator("html")).toHaveAttribute("lang", "vi")
})

test("railway answers show natural summaries and retain source notices", async ({ page }) => {
  const stamp = new Date().toISOString()
  let translations = 0
  await page.route("**/api/chat", async (route) => {
    const message = route.request().postDataJSON().message as string
    const delayed = message.includes("delayed")
    await route.fulfill({ json: { reply: "UI FIXTURE", evidence: [{ sourceId: "UI-RAIL", source: "ODPT", kind: "railway_status", sourceType: "realtime", retrievedAt: stamp, dataTimestamp: stamp, payload: { records: [{ lineTitle: { ja: "山手線", en: "Yamanote Line", "zh-CN": "山手线" }, "odpt:trainInformationStatus": delayed ? "delayed" : "normal", "odpt:trainInformationText": { ja: delayed ? "信号確認のため遅延" : "平常運転" }, "dc:date": stamp, delayMinutes: null }] } }] } })
  })
  await page.route("**/api/chat/translate", async (route) => {
    translations += 1
    await route.fulfill({ json: { locale: "vi", status: "available", translations: [{ original: "信号確認のため遅延", translated: "Chậm trễ do kiểm tra tín hiệu" }] } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("vi")
  const input = page.getByRole("textbox", { name: "Nhập yêu cầu tra cứu" })
  await input.fill("Tuyến Yamanote hiện có bị trễ không?")
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click()
  await expect(page.getByText("Theo ODPT, tuyến Yamanote đang hoạt động bình thường.", { exact: false })).toBeVisible()
  await expect(page.getByText("Nguồn không cung cấp số phút trễ đã xác minh.")).toHaveCount(0)
  await expect(page.getByText("平常運転")).toHaveCount(0)
  await page.getByRole("button", { name: "Xem nguồn", exact: true }).last().click()
  await expect(page.getByRole("dialog")).toContainText("平常運転")
  expect(translations).toBe(0)
  await page.keyboard.press("Escape")
  await page.locator("select[aria-label]").first().selectOption("zh-CN")
  await expect(page.getByText("山手线运行正常", { exact: false })).toBeVisible()
  await expect(page.getByText("AI 翻译暂不可用", { exact: false })).toHaveCount(0)
  expect(translations).toBe(0)
  await page.locator("select[aria-label]").first().selectOption("vi")
  await input.fill("delayed fixture")
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click()
  await expect(page.getByText("Nguồn không cung cấp số phút trễ đã xác minh.")).toBeVisible()
  await page.getByRole("button", { name: "Xem nguồn", exact: true }).last().click()
  await expect(page.getByRole("dialog")).toContainText("信号確認のため遅延")
  await expect(page.getByRole("dialog")).toContainText("Chậm trễ do kiểm tra tín hiệu")
  await expect(page.getByRole("dialog")).toContainText("Bản dịch AI chưa được kiểm chứng")
})

test("Japanese source text uses AI translation for the selected language without status promotion or duplicate requests", async ({ page }) => {
  const stamp = new Date().toISOString()
  const locales: string[] = []
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({ json: { reply: "UI TRANSLATION FIXTURE ONLY", evidence: [{ sourceId: "UI-ONLY-TRANSLATION", source: "ODPT", kind: "railway_status", sourceType: "realtime", retrievedAt: stamp, dataTimestamp: stamp, freshness: "fresh", payload: { records: [{ lineTitle: { ja: "東京線" }, "odpt:trainInformationStatus": "unknown", "dc:date": stamp }] } }] } })
  })
  await page.route("**/api/chat/translate", async (route) => {
    const request = route.request().postDataJSON()
    locales.push(request.locale)
    await route.fulfill({ json: { locale: request.locale, status: "available", translationVerified: false, translations: [{ original: "東京線", translated: request.locale === "vi" ? "Tuyến Tokyo" : "Tokyo Line" }] } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("ja")
  await page.getByRole("textbox").fill("UI translation fixture only")
  await page.getByRole("button", { name: "送信", exact: true }).click()
  await expect(page.getByText("東京線の運行状況は確認できません", { exact: false })).toBeVisible()
  await expect(page.getByRole("button", { name: "根拠を見る", exact: true })).toBeVisible()
  expect(locales).toEqual([])
  await page.locator("select[aria-label]").first().selectOption("vi")
  await expect(page.getByText("Tuyến Tokyo", { exact: false })).toBeVisible()
  await expect(page.getByText("東京線 chưa thể xác định tình trạng hoạt động", { exact: false })).toBeVisible()
  await expect(page.getByText("Bản dịch AI chưa được kiểm chứng", { exact: false })).toBeVisible()
  await expect(page.locator('[data-data-status="UNKNOWN"]')).toBeVisible()
  await expect(page.locator("details")).toHaveCount(0)
  await page.locator("select[aria-label]").first().selectOption("en")
  await expect(page.getByText("Tokyo Line", { exact: false })).toBeVisible()
  expect(locales).toEqual(["vi", "en"])
  await page.locator("select[aria-label]").first().selectOption("vi")
  await expect(page.getByText("Tuyến Tokyo", { exact: false })).toBeVisible()
  expect(locales).toEqual(["vi", "en"])
})

test("multiline composer sends Enter, keeps Shift+Enter and fits mobile keyboard-sized viewports", async ({ page }) => {
  const requests: string[] = []
  const errors: string[] = []
  page.on("pageerror", (error) => errors.push(error.message))
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON().message)
    await route.fulfill({ json: { reply: "UI KEYBOARD FIXTURE ONLY" } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  const composer = page.getByRole("textbox", { name: "Enter a transit query" })
  await composer.fill("First fixture line")
  await composer.press("Shift+Enter")
  await composer.press("End")
  await composer.press("b")
  await expect(composer).toHaveValue("First fixture line\nb")
  expect(requests).toEqual([])
  await composer.press("Enter")
  await expect.poll(() => requests.length).toBe(1)
  expect(requests[0]).toBe("First fixture line\nb")
  await expect(page.getByText("UI KEYBOARD FIXTURE ONLY", { exact: false })).toBeVisible()
  for (const width of [320, 375, 390, 430, 768, 1440]) {
    await page.setViewportSize({ width, height: width < 500 ? 530 : 900 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const box = await composer.boundingBox()
    expect(box?.x).toBeGreaterThanOrEqual(0)
    expect((box?.y || 0) + (box?.height || 0)).toBeLessThanOrEqual(width < 500 ? 530 : 900)
    expect(await page.locator("nav a span").evaluateAll((spans) => spans.every((span) => {
      const node = span.firstChild
      if (!node) return true
      const text = node.textContent || ""
      return text.split(" ").filter(Boolean).every((word) => {
        const range = document.createRange()
        const start = text.indexOf(word)
        range.setStart(node, start)
        range.setEnd(node, start + word.length)
        return range.getClientRects().length <= 1
      })
    }))).toBe(true)
  }
  await page.getByRole("button", { name: "Ask a follow-up", exact: true }).click()
  await expect(composer).toBeFocused()
  expect(errors).toEqual([])
})

test("failed requests expose retry without fabricated facts and retry executes a fresh request", async ({ page }) => {
  let calls = 0
  await page.route("**/api/chat", async (route) => {
    calls += 1
    await route.fulfill(calls === 1 ? { status: 502, json: { error: "UI_ONLY_SOURCE_UNAVAILABLE" } } : { json: { reply: "UI RETRY FIXTURE ONLY, no live transportation fact" } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("textbox").fill("UI retry fixture")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect(page.getByText("Unable to connect to the data source. Please try again.", { exact: false })).toBeVisible()
  await expect(page.locator('[data-data-status="UNAVAILABLE"]')).toBeVisible()
  await expect(page.locator('[data-data-status="VERIFIED"]')).toHaveCount(0)
  await page.getByRole("button", { name: "Try again", exact: true }).click()
  await expect(page.getByText("UI RETRY FIXTURE ONLY", { exact: false })).toBeVisible()
  expect(calls).toBe(2)
})

test("stale evidence stays stale in the response and mobile evidence dialog", async ({ page }) => {
  const stamp = "2020-01-01T00:00:00Z"
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({ json: { reply: "UI STALE FIXTURE ONLY", evidence: [{ sourceId: "UI-STALE-EVIDENCE", source: "ODPT", sourceType: "realtime", kind: "railway_status", retrievedAt: new Date().toISOString(), dataTimestamp: stamp, payload: { records: [{ "odpt:railway": "UI source line", "odpt:trainInformationStatus": "normal", "dc:date": stamp }] } }] } })
  })
  await page.setViewportSize({ width: 320, height: 640 })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("textbox").fill("UI stale fixture")
  await page.getByRole("button", { name: "Send message", exact: true }).click()
  await expect(page.locator('[data-data-status="STALE"]')).toBeVisible()
  await expect(page.locator('[data-data-status="VERIFIED"]')).toHaveCount(0)
  await page.getByRole("button", { name: "View evidence", exact: true }).click()
  const dialog = page.getByRole("dialog")
  await expect(dialog).toContainText("STALE")
  await expect(dialog).toContainText(formatEvidenceDateTime(stamp, "en"))
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true)
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
})

test("localized suggested question starts the conversation and links its answer to source evidence", async ({ page }) => {
  const stamp = new Date().toISOString()
  const questions: string[] = []
  await page.route("**/api/chat", async (route) => {
    questions.push(route.request().postDataJSON().message)
    await route.fulfill({ json: { reply: "UI SUGGESTION FIXTURE ONLY", intent: { mode: "railway_status" }, evidence: [{ sourceId: "UI-SUGGESTION-EVIDENCE", source: "ODPT", sourceType: "realtime", kind: "railway_status", retrievedAt: stamp, dataTimestamp: stamp, payload: { records: [{ "odpt:railway": "UI suggestion source", "odpt:trainInformationStatus": "unknown", "dc:date": stamp }] } }] } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("en")
  await page.getByRole("button", { name: "Is the Yamanote Line delayed?", exact: true }).click()
  await expect(page.locator('[data-data-status="UNKNOWN"]')).toBeVisible()
  expect(questions).toEqual(["Is the Yamanote Line delayed?"])
  await expect(page.getByRole("button", { name: "Is the Yamanote Line delayed?", exact: true })).toHaveCount(0)
  await page.getByRole("button", { name: "View evidence", exact: true }).click()
  await expect(page.getByRole("dialog")).toContainText("UI suggestion source")
  await expect(page.getByRole("dialog")).toContainText(formatEvidenceDateTime(stamp, "en"))
  await page.keyboard.press("Escape")
  await expect(page.getByRole("dialog")).toHaveCount(0)
})
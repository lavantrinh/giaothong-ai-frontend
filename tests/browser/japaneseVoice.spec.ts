import { expect, test } from "@playwright/test"
import { renderAssistantEvidence } from "../../lib/assistantEvidence.mjs"

test("chat works without secure-context randomUUID and shows request errors", async ({ page }) => {
  let requests = 0
  let requestUrl = ""
  await page.addInitScript(() => {
    Object.defineProperty(window.crypto, "randomUUID", { value: undefined, configurable: true })
  })
  await page.route("**/api/chat", async (route) => {
    requests++
    requestUrl = route.request().url()
    if (requests === 1) {
      await route.fulfill({ json: { reply: "回答のテストです。", evidence: [] } })
    } else {
      await route.fulfill({ status: 503, json: { message: "unavailable" } })
    }
  })
  await page.goto("/")
  await page.getByRole("button", { name: "新宿駅から東京駅までの行き方を教えてください" }).click()
  await expect(page.getByText("回答のテストです。", { exact: true })).toBeVisible()
  if (process.env.NEXT_PUBLIC_BACKEND_URL) {
    expect(new URL(requestUrl).origin).toBe(process.env.NEXT_PUBLIC_BACKEND_URL)
  }
  await page.getByRole("textbox").last().fill("次の質問")
  await page.getByRole("textbox").last().press("Enter")
  await expect.poll(() => requests).toBe(2)
  await expect(page.getByRole("button", { name: /再試行/ })).toBeVisible()
})

test("Japanese recognition is confirmed before sending and the Japanese answer is read aloud", async ({ page }) => {
  const requests: Array<Record<string, unknown>> = []
  await page.addInitScript(() => {
    class MockRecognition {
      lang = ""
      continuous = false
      interimResults = false
      onresult: ((event: object) => void) | null = null
      onend: (() => void) | null = null
      start() {
        document.documentElement.dataset.recognitionLang = this.lang
        setTimeout(() => {
          this.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "山手線は遅れていますか" } }] })
          this.onend?.()
        }, 0)
      }
      stop() { this.onend?.() }
      abort() { this.onend?.() }
    }
    class MockUtterance {
      lang = ""
      rate = 1
      constructor(public text: string) {}
    }
    Object.defineProperty(window, "SpeechRecognition", { value: MockRecognition, configurable: true })
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: MockUtterance, configurable: true })
    Object.defineProperty(window, "speechSynthesis", { value: {
      cancel() {},
      speak(utterance: MockUtterance) {
        document.documentElement.dataset.spoken = utterance.text
        document.documentElement.dataset.spokenLang = utterance.lang
      },
    }, configurable: true })
  })
  await page.route("**/api/chat", async (route) => {
    requests.push(route.request().postDataJSON())
    await route.fulfill({ json: { reply: "現在の運行状況は確認できません。", evidence: [] } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("vi")
  await page.getByRole("button", { name: "日本語で音声質問" }).click()
  await page.getByRole("button", { name: "話す", exact: true }).click()
  const draft = page.getByRole("textbox", { name: "認識した質問（編集できます）" })
  await expect(draft).toHaveValue("山手線は遅れていますか")
  await expect(page.locator("html")).toHaveAttribute("data-recognition-lang", "ja-JP")
  await expect(page.locator("html")).toHaveAttribute("data-spoken", /認識した質問/)
  expect(requests).toHaveLength(0)
  await draft.fill("山手線の運行状況は？")
  await page.getByRole("button", { name: "確認して送信" }).click()
  await expect.poll(() => requests.length).toBe(1)
  expect(requests[0]).toMatchObject({ message: "山手線の運行状況は？", locale: "ja" })
  await expect(page.getByText("現在の運行状況は確認できません。")).toBeVisible()
  await expect(page.locator("html")).toHaveAttribute("data-spoken", "現在の運行状況は確認できません。")
  await expect(page.locator("html")).toHaveAttribute("data-spoken-lang", "ja-JP")
})

test("unsupported recognition offers a Japanese text fallback without forcing speech", async ({ page }) => {
  let request: Record<string, unknown> | undefined
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", { value: undefined, configurable: true })
    Object.defineProperty(window, "webkitSpeechRecognition", { value: undefined, configurable: true })
  })
  await page.route("**/api/chat", async (route) => {
    request = route.request().postDataJSON()
    await route.fulfill({ json: { reply: "確認できません。", evidence: [] } })
  })
  await page.goto("/")
  await page.getByRole("button", { name: "日本語で音声質問" }).click()
  await page.getByRole("button", { name: "話す", exact: true }).click()
  await expect(page.getByRole("status").filter({ hasText: "音声認識を利用できません" })).toBeVisible()
  await page.getByRole("checkbox", { name: "質問と回答を自動で読み上げる" }).uncheck()
  await page.getByRole("textbox", { name: "認識した質問（編集できます）" }).fill("東京駅への行き方")
  await page.getByRole("button", { name: "確認して送信" }).click()
  await expect.poll(() => request?.locale).toBe("ja")
  await expect(page.getByText("確認できません。", { exact: true })).toBeVisible()
})

test("Escape cancels listening and ignores late recognition results", async ({ page }) => {
  await page.addInitScript(() => {
    class MockRecognition {
      lang = ""
      continuous = false
      interimResults = false
      onresult: ((event: object) => void) | null = null
      onend: (() => void) | null = null
      start() {}
      stop() { this.onend?.() }
      abort() {
        this.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: "取消済み" } }] })
        this.onend?.()
      }
    }
    Object.defineProperty(window, "SpeechRecognition", { value: MockRecognition, configurable: true })
  })
  await page.goto("/")
  await page.getByRole("button", { name: "日本語で音声質問" }).click()
  await page.getByRole("button", { name: "話す", exact: true }).click()
  await expect(page.getByRole("button", { name: "聞き取りを終了" })).toHaveAttribute("aria-pressed", "true")
  await page.keyboard.press("Escape")
  await expect(page.getByRole("textbox", { name: "認識した質問（編集できます）" })).toHaveValue("")
  await expect(page.getByRole("status").filter({ hasText: "聞き取りと読み上げを停止しました" })).toBeVisible()
})

test("microphone denial is announced and leaves the text fallback available", async ({ page }) => {
  await page.addInitScript(() => {
    class MockRecognition {
      lang = ""
      continuous = false
      interimResults = false
      onerror: ((event: { error: string }) => void) | null = null
      onend: (() => void) | null = null
      start() { setTimeout(() => { this.onerror?.({ error: "not-allowed" }); this.onend?.() }, 0) }
      stop() {}
      abort() {}
    }
    Object.defineProperty(window, "SpeechRecognition", { value: MockRecognition, configurable: true })
  })
  await page.goto("/")
  await page.getByRole("button", { name: "日本語で音声質問" }).click()
  await page.getByRole("button", { name: "話す", exact: true }).click()
  await expect(page.getByRole("status").filter({ hasText: "マイクの使用が許可されていません" })).toBeVisible()
  await expect(page.getByRole("textbox", { name: "認識した質問（編集できます）" })).toBeEditable()
})

test("Escape while waiting suppresses automatic speech without discarding the answer", async ({ page }) => {
  await page.addInitScript(() => {
    class MockUtterance { lang = ""; rate = 1; constructor(public text: string) {} }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: MockUtterance, configurable: true })
    Object.defineProperty(window, "speechSynthesis", { value: {
      cancel() {},
      speak(utterance: MockUtterance) { document.documentElement.dataset.spoken = utterance.text },
    }, configurable: true })
  })
  let release: (() => void) | undefined
  const waitForRelease = new Promise<void>((resolve) => { release = resolve })
  let requested = false
  await page.route("**/api/chat", async (route) => {
    requested = true
    await waitForRelease
    await route.fulfill({ json: { reply: "回答のテストです。", evidence: [] } })
  })
  await page.goto("/")
  await page.getByRole("button", { name: "日本語で音声質問" }).click()
  await page.getByRole("textbox", { name: "認識した質問（編集できます）" }).fill("東京駅への行き方")
  await page.getByRole("button", { name: "確認して送信" }).click()
  await expect.poll(() => requested).toBe(true)
  await page.keyboard.press("Escape")
  release?.()
  await expect(page.getByText("回答のテストです。", { exact: true })).toBeVisible()
  await expect(page.locator("html")).not.toHaveAttribute("data-spoken")
  await page.getByRole("button", { name: "回答をもう一度聞く" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-spoken", "回答のテストです。")
})

test("voice reads the current Japanese evidence rather than a stale original reply", async ({ page }) => {
  const stamp = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  const evidence = [{ sourceId: "voice-fixture", source: "ODPT", sourceType: "realtime", kind: "railway_status", retrievedAt: stamp, dataTimestamp: stamp, payload: { records: [{ lineTitle: { ja: "山手線" }, "odpt:trainInformationStatus": "normal", "dc:date": stamp }] } }]
  const expected = renderAssistantEvidence(evidence, "ja").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/[*#_`~>|]/g, "").trim()
  await page.addInitScript(() => {
    class MockUtterance { lang = ""; rate = 1; constructor(public text: string) {} }
    Object.defineProperty(window, "SpeechSynthesisUtterance", { value: MockUtterance, configurable: true })
    Object.defineProperty(window, "speechSynthesis", { value: {
      cancel() {},
      speak(utterance: MockUtterance) { document.documentElement.dataset.spoken = utterance.text },
    }, configurable: true })
  })
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({ json: { reply: "古い回答", replyMode: "evidence", evidence } })
  })
  await page.goto("/")
  await page.locator("select[aria-label]").first().selectOption("vi")
  await page.getByRole("button", { name: "日本語で音声質問" }).click()
  await page.getByRole("textbox", { name: "認識した質問（編集できます）" }).fill("山手線の状態")
  await page.getByRole("button", { name: "確認して送信" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-spoken", expected)
  await expect(page.getByText("古い回答", { exact: true })).toHaveCount(0)
  await expect(page.locator("[lang=ja]").filter({ hasText: expected }).last()).toBeVisible()
})

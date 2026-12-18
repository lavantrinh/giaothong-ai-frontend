"use client"

import { useEffect, useRef, useState } from "react"
import { MapPin, TrainFront } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { TabsContent } from "@/components/ui/tabs"
import { locales, type Locale, useI18n } from "@/lib/i18n"
import { detectAssistantLanguage } from "@/lib/assistantLanguage.mjs"
import { getAssistantCopy, isDisplayEvidence } from "@/lib/assistantEvidence.mjs"
import { EvidencePanel, type DisplayEvidence } from "./EvidencePanel"
import { useExperienceModes } from "@/lib/experienceModeStore"
import { mobilityRoutePreferences, useMobilityPreferences } from "@/lib/mobilityPreferenceStore"
import { useRouteCopy } from "@/lib/routeI18n"
import type { MobilityConversationContext, Route, RouteSearchResponse, RouteSimulationResponse } from "@/lib/routes"
import { isRouteResponse, selectContextRoute, selectRequiredSavedPlaces } from "@/lib/conversationContext.mjs"
import { useSavedPlaces } from "@/lib/savedPlaceStore"
import { BACKEND_URL } from "@/lib/socket"
import { ChatWelcome } from "./ChatWelcome"
import { ChatWindow, type Message } from "./ChatWindow"
import { AccessibilitySettings } from "@/components/routes/AccessibilitySettings"
import { JapaneseVoiceAssistant } from "./JapaneseVoiceAssistant"

export function ChatPanel() {
  const { locale, localeNames, setLocale, explicitLocale, t } = useI18n()
  const copy = getAssistantCopy(locale)
  const routeCopy = useRouteCopy(locale)
  const { touristMode, easyMobilityMode } = useExperienceModes()
  const {
    preferences: mobilityPreferences,
    setRoutePreference,
    setAccessibilityPreferences,
  } = useMobilityPreferences()
  const { places } = useSavedPlaces()
  const [messages, setMessages] = useState<Message[]>([])
  const nextMessageId = useRef(0)
  const [input, setInput] = useState("")
  const [isReplying, setIsReplying] = useState(false)
  const [conversationContext, setConversationContext] = useState<MobilityConversationContext | null>(null)
  const [simulationContext, setSimulationContext] = useState<{ kind: "simulation"; timestamp: string } | null>(null)
  const [observedNow, setObservedNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setObservedNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])

  function selectRoute(route: Route, response: RouteSearchResponse) {
    setConversationContext({
      ...response.searchContext,
      origin: response.searchContext?.origin || route.departure.name,
      destination: response.searchContext?.destination || route.arrival.name,
      requestedDate: response.searchContext?.requestedDate || response.searchContext?.date,
      requestedTime: response.searchContext?.earliestDeparture,
      selectedRouteId: route.id,
      routeAlternatives: [route, ...response.routes.filter((candidate) => candidate.id !== route.id)].slice(0, 3),
      accessibilityPreferences: response.accessibilityPreferences,
    })
    setSimulationContext(null)
  }

  const hasStarted = messages.length > 0

  async function handleSendMessage(textToSend?: string, voiceJapanese = false) {
    const content = (textToSend ?? input).trim()
    if (!content || isReplying) return null
    const requestLocale = voiceJapanese ? "ja" : explicitLocale ? locale : detectAssistantLanguage(content, locale) as Locale

    const time = new Date().toLocaleTimeString(locale, {
      hour: "2-digit",
      minute: "2-digit",
    })

    const history = messages.filter((message) => message.status !== "error").slice(-8).map(({ role, content: previousContent }) => ({
      role,
      content: previousContent.slice(0, 2000),
    }))
    const routeContext = selectContextRoute(conversationContext)
    const userMessageId = String(nextMessageId.current++)

    setMessages((current) => [
      ...current,
      { id: userMessageId, role: "user", content, time, status: "complete", voiceJapanese },
    ])
    if (!textToSend) setInput("")
    setIsReplying(true)

    try {
      const response = await fetch(`${BACKEND_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: content,
          history,
          locale: requestLocale,
          savedPlaces: selectRequiredSavedPlaces(content, places),
          experienceModes: { touristMode, easyMobilityMode },
          mobilityPreferences,
          ...(routeContext && conversationContext ? { baseRoute: routeContext, conversationContext: { ...conversationContext, simulationContext } } : {}),
        }),
        signal: AbortSignal.timeout(30000),
      })
      const data = (await response.json()) as {
        reply?: string
        message?: string
        replyMode?: "ai" | "evidence" | "guidance"
        routes?: RouteSearchResponse | null
        itinerary?: Array<{ origin: string; destination: string; response: RouteSearchResponse }> | null
        simulation?: RouteSimulationResponse | null
        evidence?: unknown[]
        intent?: { mode: string }
      }
      const reply = data.reply

      if (!response.ok || !reply) {
        throw new Error(getAssistantCopy(requestLocale).error)
      }
      const routeResponse = isRouteResponse(data.routes) ? data.routes as RouteSearchResponse : null
      const evidence = Array.isArray(data.evidence) ? data.evidence.filter(isDisplayEvidence) as DisplayEvidence[] : undefined
      const recommended = routeResponse?.routes.find((route) => route.id === routeResponse.recommendedRouteId)
      if (recommended && routeResponse) selectRoute(recommended, routeResponse)
      if (data.simulation?.kind === "simulation") setSimulationContext({ kind: "simulation", timestamp: data.simulation.scenario.timestamp })

      const assistantMessageId = String(nextMessageId.current++)
      setMessages((current) => [
        ...current,
        {
          id: assistantMessageId,
          role: "assistant",
          status: "complete",
          voiceJapanese,
          intent: data.intent?.mode,
          content: reply,
          replyLocale: data.replyMode === "ai" ? requestLocale : undefined,
          evidence,
          routeResponse: routeResponse || undefined,
          itinerary: data.itinerary?.filter((leg) => isRouteResponse(leg.response)) || undefined,
          simulationResponse: data.simulation || undefined,
          time: new Date().toLocaleTimeString(locale, {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ])
      return { content: reply, evidence: data.replyMode === "ai" ? undefined : evidence }
    } catch (error) {
      const errorKind = error instanceof Error && error.name === "TimeoutError" ? "timeout" : "source"
      const errorMessageId = String(nextMessageId.current++)
      setMessages((current) => [
        ...current,
        {
          id: errorMessageId,
          role: "assistant",
          status: "error",
          voiceJapanese,
          retryContent: content,
          errorKind,
          content: getAssistantCopy(requestLocale).error,
              time: new Date().toLocaleTimeString(locale, {
            hour: "2-digit",
            minute: "2-digit",
          }),
        },
      ])
      return { content: errorKind === "timeout" ? getAssistantCopy(requestLocale).timeout : getAssistantCopy(requestLocale).error }
    } finally {
      setIsReplying(false)
    }
  }

  return (
    <>
    <TabsContent value="chat" className="m-0 flex min-h-0 flex-1 flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border/60 bg-background/50 px-4 md:h-18 md:px-8">
        <div>
          <h2 className="text-base font-semibold md:text-lg">{copy.productTitle}</h2>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="size-3.5 text-blue-600" aria-hidden="true" />
            ODPT · GBFS · Open Data
          </div>
        </div>
        <Badge variant="outline" className="hidden gap-1.5 border-blue-500/30 bg-blue-500/10 text-blue-700 sm:flex dark:text-blue-300">
          <TrainFront className="size-3 text-blue-600 dark:text-blue-300" aria-hidden="true" />
          MichiFlow AI
        </Badge>
      </div>

      <JapaneseVoiceAssistant isReplying={isReplying} onSend={(text) => handleSendMessage(text, true)} />
      {!hasStarted ? (
        <ChatWelcome
          input={input}
          setInput={setInput}
          isReplying={isReplying}
          easyMobilityMode={easyMobilityMode}
          onSendMessage={handleSendMessage}
        />
      ) : (
        <ChatWindow
          observedNow={observedNow}
          messages={messages}
          input={input}
          setInput={setInput}
          isReplying={isReplying}
          easyMobilityMode={easyMobilityMode}
          onSendMessage={handleSendMessage}
          onRetry={handleSendMessage}
          onRouteSelect={selectRoute}
        />
      )}
      <footer className="flex min-h-8 shrink-0 items-center justify-center border-t border-border/50 bg-background px-4 py-2 text-center text-[11px] text-muted-foreground">
        {copy.trust}
      </footer>
    </TabsContent>
    <TabsContent value="sources" className="m-0 min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8">
      <h2 className="mb-5 text-lg font-semibold">{copy.sources}</h2>
      <EvidencePanel evidence={messages.flatMap((message) => message.evidence || [])} expanded observedNow={observedNow} />
    </TabsContent>
    <TabsContent value="settings" className="m-0 min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8">
      <h2 className="mb-5 text-lg font-semibold">{copy.settings}</h2>
      <label className="flex max-w-2xl items-center justify-between gap-4 border-y border-border py-4 text-sm">
        {t.language}
        <select value={locale} onChange={(event) => setLocale(event.target.value as Locale)} aria-label={copy.settings} className="min-w-0 rounded-lg border border-border bg-background p-2">
          {locales.map((language) => <option key={language} value={language}>{localeNames[language]}</option>)}
        </select>
      </label>
      <div className="max-w-2xl py-4">
        <label className="flex items-center justify-between gap-4 text-sm">
          {routeCopy.preference}
          <select
            value={mobilityPreferences.routePreference}
            onChange={(event) => setRoutePreference(event.target.value as typeof mobilityPreferences.routePreference)}
            aria-label={routeCopy.preference}
            className="min-w-0 rounded-lg border border-border bg-background p-2"
          >
            {mobilityRoutePreferences.map((preference) => (
              <option key={preference} value={preference}>{routeCopy.preferences[preference]}</option>
            ))}
          </select>
        </label>
        <div className="mt-4">
          <AccessibilitySettings
            value={mobilityPreferences.accessibilityPreferences}
            onChange={setAccessibilityPreferences}
          />
        </div>
      </div>
    </TabsContent>
    </>
  )
}
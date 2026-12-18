"use client"

import { AlertCircle, CheckCircle2, Clock3, MessageCircle, RefreshCw, Send, Volume2 } from "lucide-react"
import { useEffect, useRef, useSyncExternalStore } from "react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useI18n, type Locale } from "@/lib/i18n"
import { useExperienceCopy } from "@/lib/experienceI18n"
import type { Route, RouteSearchResponse, RouteSimulationResponse } from "@/lib/routes"
import { RouteResultsPanel } from "@/components/routes/RouteResultsPanel"
import { SimulationComparison } from "@/components/routes/SimulationComparison"
import { AssistantMessage } from "./AssistantMessage"
import { EvidencePanel, type DisplayEvidence } from "./EvidencePanel"
import { getAnswerState, getAssistantCopy, railwayTranslationText, renderAssistantEvidence } from "@/lib/assistantEvidence.mjs"
import { useRouter } from "next/navigation"

function subscribeSpeech() { return () => {} }
function speechSnapshot() { return "speechSynthesis" in window }
function serverSpeechSnapshot() { return false }

export type Message = {
  id: string
  role: "user" | "assistant"
  content: string
  time: string
  routeResponse?: RouteSearchResponse
  itinerary?: Array<{ origin: string; destination: string; response: RouteSearchResponse }>
  simulationResponse?: RouteSimulationResponse
  evidence?: DisplayEvidence[]
  status?: "complete" | "error"
  intent?: string
  replyLocale?: Locale
  retryContent?: string
  errorKind?: "timeout" | "source"
  voiceJapanese?: boolean
}

interface ChatWindowProps {
  observedNow: number
  messages: Message[]
  input: string
  setInput: (value: string) => void
  isReplying: boolean
  easyMobilityMode?: boolean
  onSendMessage: (text?: string) => void
  onRetry?: (text: string, voiceJapanese?: boolean) => void
  onRouteSelect?: (route: Route, response: RouteSearchResponse) => void
}

export function ChatWindow({
  observedNow,
  messages,
  input,
  setInput,
  isReplying,
  easyMobilityMode = false,
  onSendMessage,
  onRetry,
  onRouteSelect,
}: ChatWindowProps) {
  const { locale, t } = useI18n()
  const copy = getAssistantCopy(locale)
  const experienceCopy = useExperienceCopy(locale)
  const router = useRouter()
  const speechAvailable = useSyncExternalStore(subscribeSpeech, speechSnapshot, serverSpeechSnapshot)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end", behavior: "auto" }) }, [messages.length, isReplying])

  function speak(content: string, voiceJapanese = false) {
    if (!("speechSynthesis" in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(content)
    utterance.lang = voiceJapanese ? "ja-JP" : ({ vi: "vi-VN", en: "en-US", ja: "ja-JP", "zh-CN": "zh-CN", ko: "ko-KR", "pt-BR": "pt-BR", fr: "fr-FR" })[locale]
    window.speechSynthesis.speak(utterance)
  }

  function openSegmentOnMap(route: Route, segmentId: string) {
    const query = new URLSearchParams({
      origin: route.departure.name,
      destination: route.arrival.name,
      routeId: route.id,
      segmentId,
    })
    if (route.segments[0]?.serviceDate) query.set("date", route.segments[0].serviceDate)
    router.push(`/map?${query.toString()}`)
  }

  return (
    <>
      <ScrollArea className="min-h-0 flex-1 bg-muted/10">
        <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 md:px-6 md:py-8">
          {messages.map((message) => {
            const isUser = message.role === "user"
            const messageCopy = message.voiceJapanese ? getAssistantCopy("ja") : copy
            const contentLocale = message.voiceJapanese ? "ja" : locale
            const content = message.status === "error" ? message.errorKind === "timeout" ? messageCopy.timeout : messageCopy.error : message.evidence?.length && message.replyLocale !== contentLocale ? renderAssistantEvidence(message.evidence, contentLocale, observedNow) : message.content
            const state = message.simulationResponse ? "SIMULATION" : message.status === "error" ? "UNAVAILABLE" : getAnswerState(message.evidence || [], observedNow)
            const StatusIcon = state === "VERIFIED" ? CheckCircle2 : state === "STALE" ? Clock3 : AlertCircle

            return (
              <div
                key={message.id}
                className={`flex ${isUser ? "justify-end" : "items-start gap-3"}`}
              >
                {!isUser && (
                  <div className="mt-1 grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
                    <MessageCircle className="size-4" aria-hidden="true" />
                  </div>
                )}
                <div className={isUser ? "max-w-[86%] md:max-w-[75%]" : "min-w-0 w-full max-w-3xl space-y-3"}>
                  <div
                    className={`px-4 py-3.5 shadow-sm md:px-5 md:py-4 ${
                      isUser
                        ? "rounded-2xl rounded-br-xs bg-blue-600 text-white shadow-blue-600/10"
                        : "w-full max-w-full rounded-lg border border-border/80 bg-card text-card-foreground"
                    }`}
                  >
                    {isUser ? (
                      <p lang={message.voiceJapanese ? "ja" : undefined} className={`whitespace-pre-wrap wrap-break-word ${easyMobilityMode ? "text-base leading-7" : "text-sm leading-6"}`}>
                        {message.content}
                      </p>
                    ) : (
                      <AssistantMessage content={content} localeOverride={message.voiceJapanese ? "ja" : undefined} translationText={!message.voiceJapanese && message.evidence?.length && message.evidence.every((item) => item.kind === "railway_status") && message.replyLocale !== locale ? railwayTranslationText(message.evidence, locale, observedNow) : content} easyMobilityMode={easyMobilityMode} />
                    )}
                    {!isUser && <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                      <span className="text-muted-foreground">{copy.source}: {[...new Set(message.evidence?.map((item) => item.source) || [])].join(" · ") || copy.unavailable}</span>
                      <span data-data-status={state} className={`inline-flex items-center gap-1.5 ${state === "VERIFIED" ? "text-emerald-700 dark:text-emerald-300" : state === "STALE" || state === "INCOMPLETE" ? "text-amber-800 dark:text-amber-300" : "text-muted-foreground"}`}><StatusIcon className="size-3.5" aria-hidden="true" />{copy.dataStates[state]}</span>
                    </div>}
                    <p
                      className={`mt-1.5 text-right text-[10px] font-medium ${
                        isUser ? "text-blue-100/80" : "text-muted-foreground/70"
                      }`}
                    >
                      {message.time}
                    </p>
                  </div>
                  {!isUser && <div className="flex flex-wrap items-center gap-1">
                    {message.evidence?.length ? <EvidencePanel evidence={message.evidence} observedNow={observedNow} /> : null}
                    {message.status === "error" && message.retryContent ? <Button type="button" variant="outline" disabled={isReplying} className="min-h-11 gap-2" onClick={() => onRetry?.(message.retryContent!, message.voiceJapanese)}><RefreshCw className="size-4" aria-hidden="true" />{copy.retry}</Button> : <Button type="button" variant="ghost" className="min-h-11 gap-2" onClick={() => inputRef.current?.focus()}><MessageCircle className="size-4" aria-hidden="true" />{copy.followup}</Button>}
                  </div>}
                  {!isUser && easyMobilityMode && (
                    <Button type="button" variant="outline" className="min-h-11 gap-2" disabled={!speechAvailable} onClick={() => speak(content, message.voiceJapanese)} aria-label={experienceCopy.speak} title={speechAvailable ? experienceCopy.speak : experienceCopy.voiceUnavailable}>
                      <Volume2 className="size-4" aria-hidden="true" />
                      {experienceCopy.speak}
                    </Button>
                  )}
                  {!isUser && message.routeResponse && (
                    <RouteResultsPanel
                      response={message.routeResponse}
                      compact
                      onSegmentSelect={openSegmentOnMap}
                      easyMobilityMode={easyMobilityMode}
                      onRouteSelect={(route) => { if (message.routeResponse) onRouteSelect?.(route, message.routeResponse) }}
                    />
                  )}
                  {!isUser && message.itinerary?.map((leg, index) => (
                    <section key={`${leg.origin}-${leg.destination}-${index}`} className="space-y-2 border-t border-border/60 pt-3">
                      <h3 className="text-sm font-semibold">{leg.origin} → {leg.destination}</h3>
                      <RouteResultsPanel response={leg.response} onSegmentSelect={openSegmentOnMap} easyMobilityMode={easyMobilityMode} onRouteSelect={(route) => onRouteSelect?.(route, leg.response)} />
                    </section>
                  ))}
                  {!isUser && message.simulationResponse && <SimulationComparison response={message.simulationResponse} />}
                </div>
              </div>
            )
          })}

          {isReplying && (
            <div role="status" aria-live="polite" className="flex items-end gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
                <MessageCircle className="size-4" aria-hidden="true" />
              </div>
              <div className="flex min-h-11 min-w-0 items-center gap-3 rounded-lg border border-border bg-card px-4 py-3">
                <div className="flex items-center gap-1.5">
                  {[0, 1, 2].map((dot) => (
                    <span
                      key={dot}
                      className="size-2 motion-safe:animate-bounce rounded-full bg-blue-600"
                      style={{ animationDelay: `${dot * 180}ms` }}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                  {copy.checking}
                </span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>
      </ScrollArea>

      <div className="shrink-0 border-t border-border/60 bg-background/80 p-4 backdrop-blur-md md:px-8 md:py-5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            onSendMessage()
          }}
          className={`mx-auto flex w-full max-w-4xl items-center gap-2 rounded-xl border border-border/80 bg-muted/30 p-2 shadow-inner focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/10 ${easyMobilityMode ? "min-h-16" : ""}`}
        >
          <textarea
            ref={inputRef}
            rows={3}
            value={input}
            maxLength={2000}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t.nextQuestionPlaceholder}
            aria-label={t.searchLabel}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault()
                event.currentTarget.form?.requestSubmit()
              }
            }}
            className={`${easyMobilityMode ? "text-lg" : "text-base"} min-h-24 max-h-40 min-w-0 flex-1 resize-none border-0 bg-transparent px-2 py-2 leading-6 outline-none`}
          />
          <Button
            type="submit"
            size="icon"
            disabled={!input.trim() || isReplying}
            className={`${easyMobilityMode ? "size-12" : "size-11"} shrink-0 self-end rounded-lg bg-primary text-primary-foreground hover:bg-blue-800 disabled:bg-muted-foreground/30`}
            title={t.sendMessage}
            aria-label={t.sendMessage}
          >
            <Send className="size-4" />
          </Button>
        </form>
      </div>
    </>
  )
}
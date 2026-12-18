"use client"

import { useEffect, useRef, useState } from "react"
import { useDarkMode } from "@/lib/themeStore"
import { sourceFreshness, statusLabels } from "@/lib/transportStatus.mjs"
import { AppHeader } from "@/components/layout/AppHeader"
import { AppSidebar } from "@/components/layout/AppSidebar"
import { TrainStatusBoard } from "@/components/transit/TrainStatusBoard"
import { useI18n } from "@/lib/i18n"
import { socketClient } from "@/lib/socket"
import {
  normalizeTrainInformation,
  type OdptTrainInformation,
  type TrainStatus,
} from "@/lib/transit"
import {
  fetchTrainInformation,
  fetchTrainStatusMetadata,
  translateTrainStatuses,
} from "@/services/trainInformationService"

type ConnectionStatus = "connecting" | "connected" | "disconnected"

export function TrainStatusPage() {
  const { locale, t } = useI18n()
  const [darkMode, setDarkMode] = useDarkMode()
  const updateSequence = useRef(0)
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting")
  const [statuses, setStatuses] = useState<TrainStatus[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const abortController = new AbortController()
    const socket = socketClient.connect()

    function handleConnect() {
      setConnectionStatus("connected")
    }

    function handleDisconnect() {
      setConnectionStatus("disconnected")
    }

    async function updateStatuses(payload: OdptTrainInformation[]) {
      const sequence = ++updateSequence.current
      const normalizedStatuses = normalizeTrainInformation(payload, locale, t)

      setStatuses(normalizedStatuses)
      setIsLoading(false)
      setError(null)

      try {
        const metadata = await fetchTrainStatusMetadata(payload, abortController.signal)
        if (sequence !== updateSequence.current || abortController.signal.aborted) return
        const localizedStatuses = normalizeTrainInformation(payload, locale, t, metadata)
        setStatuses(localizedStatuses)

        const translatedStatuses = await translateTrainStatuses(localizedStatuses, locale, abortController.signal)
        if (sequence !== updateSequence.current || abortController.signal.aborted) return
        setStatuses(translatedStatuses)
      } catch (translationError) {
        if (translationError instanceof DOMException && translationError.name === "AbortError") return
      }
    }

    function handleTrainError(payload: { message?: string }) {
      setError(payload.message || t.transitError)
      setIsLoading(false)
    }

    async function loadTrainInformation() {
      try {
        const payload = await fetchTrainInformation(abortController.signal)
        await updateStatuses(payload)
      } catch (requestError) {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return
        setError(t.transitError)
        setIsLoading(false)
      }
    }

    socket.on("connect", handleConnect)
    socket.on("disconnect", handleDisconnect)
    socket.on("connect_error", handleDisconnect)
    socket.on("train_update", updateStatuses)
    socket.on("train_error", handleTrainError)
    void loadTrainInformation()
    const timer = setInterval(() => setStatuses((current) => current.map((item) => {
      const freshness = sourceFreshness(item.sourceTimestamp)
      return freshness === "fresh" ? item : { ...item, freshness, status: freshness === "unknown" ? "unknown" : "stale", statusLabel: statusLabels[locale][freshness === "unknown" ? "unknown" : "stale"] }
    })), 30_000)

    return () => {
      abortController.abort()
      updateSequence.current += 1
      clearInterval(timer)
      socket.off("connect", handleConnect)
      socket.off("disconnect", handleDisconnect)
      socket.off("connect_error", handleDisconnect)
      socket.off("train_update", updateStatuses)
      socket.off("train_error", handleTrainError)
    }
  }, [locale, t])

  return (
    <main className={`${darkMode ? "dark " : ""}flex h-dvh overflow-hidden bg-background font-(family-name:--font-geist-sans) text-foreground`}>
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          connectionStatus={connectionStatus}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((current) => !current)}
        />
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <AppSidebar active="transit" />
          <TrainStatusBoard statuses={statuses} error={error} isLoading={isLoading} />
        </div>
      </div>
    </main>
  )
}
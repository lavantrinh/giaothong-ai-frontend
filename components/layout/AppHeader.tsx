"use client"

import { Languages, ListOrdered, MapPinned, Moon, Sun, TrainFront } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { locales, type Locale, useI18n } from "@/lib/i18n"
import { useExperienceCopy } from "@/lib/experienceI18n"
import { useExperienceModes } from "@/lib/experienceModeStore"
import { useConnectionStatus } from "@/lib/socket"
import { useSyncExternalStore } from "react"

function subscribeReady() { return () => {} }
function readySnapshot() { return true }
function serverReadySnapshot() { return false }

type ConnectionStatus = "connecting" | "connected" | "disconnected"

interface AppHeaderProps {
  connectionStatus: ConnectionStatus
  darkMode: boolean
  onToggleTheme: () => void
}

export function AppHeader({
  connectionStatus,
  darkMode,
  onToggleTheme,
}: AppHeaderProps) {
  const actualConnectionStatus = useConnectionStatus()
  const clientReady = useSyncExternalStore(subscribeReady, readySnapshot, serverReadySnapshot)
  connectionStatus = actualConnectionStatus
  const isConnected = connectionStatus === "connected"
  const { locale, localeNames, setLocale, t } = useI18n()
  const experienceCopy = useExperienceCopy(locale)
  const { touristMode, easyMobilityMode, setTouristMode, setEasyMobilityMode } = useExperienceModes()

  return (
    <header className="flex h-16 shrink-0 items-center border-b border-border/60 bg-background/80 px-4 backdrop-blur-md md:h-18 md:px-8">
      <div className="flex w-full items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground md:size-11">
            <TrainFront className="size-5 md:size-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight md:text-lg">MichiFlow</h1>
            <p className="hidden truncate text-xs text-muted-foreground sm:block">
              AI Mobility Assistant
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={`hidden size-9 rounded-xl border border-border/60 ${touristMode ? "bg-blue-600/10 text-blue-700 dark:text-blue-300" : "bg-muted/30"}`}
            onClick={() => setTouristMode(!touristMode)}
            title={experienceCopy.touristMode}
            aria-label={experienceCopy.touristMode}
            aria-pressed={touristMode}
            disabled={!clientReady}
          >
            <MapPinned className="size-4" aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={`size-9 rounded-xl border border-border/60 ${easyMobilityMode ? "bg-emerald-600/10 text-emerald-700 dark:text-emerald-300" : "bg-muted/30"}`}
            onClick={() => setEasyMobilityMode(!easyMobilityMode)}
            title={experienceCopy.easyMobilityMode}
            aria-label={experienceCopy.easyMobilityMode}
            aria-pressed={easyMobilityMode}
            disabled={!clientReady}
          >
            <ListOrdered className="size-4" aria-hidden="true" />
          </Button>
          <Badge
            variant="outline"
            className={`hidden h-8 gap-1.5 px-3 text-[11px] font-semibold transition-colors md:flex ${
              isConnected
                ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                : "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
            }`}
          >
            <span className="relative flex size-2">
              {connectionStatus === "connecting" && (
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-75" />
              )}
              <span
                className={`relative inline-flex size-2 rounded-full ${
                  isConnected ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
            </span>
            {isConnected ? t.connected : connectionStatus === "connecting" ? t.connecting : t.offline}
          </Badge>
          <label className="relative flex h-9 items-center">
            <Languages className="pointer-events-none absolute left-2.5 size-4 text-muted-foreground" aria-hidden="true" />
            <span className="sr-only">{t.language}</span>
            <select
              value={locale}
              disabled={!clientReady}
              onChange={(event) => setLocale(event.target.value as Locale)}
              className="h-9 w-9 appearance-none rounded-lg border border-border/60 bg-muted/30 py-1 pl-8 text-xs font-medium text-transparent outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring sm:w-auto sm:max-w-42 sm:pr-7 sm:text-foreground"
              aria-label={t.language}
            >
              {locales.map((item) => <option className="text-foreground" key={item} value={item}>{localeNames[item]}</option>)}
            </select>
            <span className="pointer-events-none absolute right-2 hidden text-[10px] text-muted-foreground sm:block">▼</span>
          </label>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-9 rounded-xl border border-border/60 bg-muted/30 hover:bg-muted"
            onClick={onToggleTheme}
            disabled={!clientReady}
            title={darkMode ? t.lightTheme : t.darkTheme}
            aria-label={darkMode ? t.lightTheme : t.darkTheme}
          >
            {darkMode ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </Button>
        </div>
      </div>
    </header>
  )
}
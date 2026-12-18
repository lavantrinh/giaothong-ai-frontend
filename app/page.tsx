"use client"

import { useSyncExternalStore } from "react"
import { Tabs } from "@/components/ui/tabs"
import { AppHeader } from "@/components/layout/AppHeader"
import { AppSidebar } from "@/components/layout/AppSidebar"
import { ChatPanel } from "@/components/chat/ChatPanel"
import { useConnectionStatus } from "@/lib/socket"
import { useDarkMode } from "@/lib/themeStore"

function subscribeSection(listener: () => void) {
  window.addEventListener("hashchange", listener)
  window.addEventListener("popstate", listener)
  return () => { window.removeEventListener("hashchange", listener); window.removeEventListener("popstate", listener) }
}
function sectionSnapshot(): "chat" | "sources" | "settings" {
  const hash = window.location.hash.slice(1)
  return hash === "sources" || hash === "settings" ? hash : "chat"
}
function serverSectionSnapshot() { return "chat" as const }

export default function TransitApp() {
  const [darkMode, setDarkMode] = useDarkMode()
  const connectionStatus = useConnectionStatus()
  const section = useSyncExternalStore(subscribeSection, sectionSnapshot, serverSectionSnapshot)

  return (
    <main
      className={`${darkMode ? "dark " : ""}h-dvh overflow-hidden font-(family-name:--font-geist-sans)`}
    >
      <div className="flex h-full w-full flex-col bg-background text-foreground">
        <AppHeader
          connectionStatus={connectionStatus}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((current) => !current)}
        />

        <Tabs
          value={section}
          orientation="vertical"
          className="min-h-0 flex-1 gap-0 max-md:flex-col"
        >
          <AppSidebar active={section} />

          <ChatPanel />
        </Tabs>
      </div>
    </main>
  )
}
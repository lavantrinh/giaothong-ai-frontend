"use client"

import { useEffect, useState } from "react"
import { AppHeader } from "@/components/layout/AppHeader"
import { AppSidebar } from "@/components/layout/AppSidebar"
import { MapPortal } from "@/components/map/MapPortal"
import { socketClient } from "@/lib/socket"
import { useDarkMode } from "@/lib/themeStore"

type ConnectionStatus = "connecting" | "connected" | "disconnected"

export default function TransitMapPage() {
  const [darkMode, setDarkMode] = useDarkMode()
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>("connecting")

  useEffect(() => {
    const socket = socketClient.connect()

    function handleConnect() {
      setConnectionStatus("connected")
    }

    function handleDisconnect() {
      setConnectionStatus("disconnected")
    }

    socket.on("connect", handleConnect)
    socket.on("disconnect", handleDisconnect)
    socket.on("connect_error", handleDisconnect)

    return () => {
      socket.off("connect", handleConnect)
      socket.off("disconnect", handleDisconnect)
      socket.off("connect_error", handleDisconnect)
    }
  }, [])

  return (
    <main
      className={`${darkMode ? "dark " : ""}flex h-dvh overflow-hidden bg-background font-(family-name:--font-geist-sans) text-foreground`}
    >
      <div className="flex min-w-0 flex-1 flex-col">
        <AppHeader
          connectionStatus={connectionStatus}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((current) => !current)}
        />
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <AppSidebar active="map" />
          <MapPortal darkMode={darkMode} />
        </div>
      </div>
    </main>
  )
}

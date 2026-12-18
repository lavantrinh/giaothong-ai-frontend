"use client"

import Script from "next/script"
import { usePathname } from "next/navigation"
import { useEffect, useRef, useState } from "react"

type Gtag = (...args: unknown[]) => void

declare global {
  interface Window {
    dataLayer: unknown[]
    gtag: Gtag
  }
}

export function GoogleAnalytics({ measurementId }: { measurementId?: string }) {
  const pathname = usePathname()
  const [scriptReady, setScriptReady] = useState(false)
  const lastTrackedPath = useRef<string | null>(null)

  useEffect(() => {
    if (!measurementId || !scriptReady || !pathname || !window.gtag) return

    const pagePath = `${pathname}${window.location.search}`
    if (lastTrackedPath.current === pagePath) return
    lastTrackedPath.current = pagePath

    window.gtag("event", "page_view", {
      page_path: pagePath,
      page_location: window.location.href,
      page_title: document.title,
    })
  }, [measurementId, pathname, scriptReady])

  if (!measurementId) return null
  if (!/^G-[A-Z0-9]+$/i.test(measurementId)) {
    throw new Error("NEXT_PUBLIC_GA_MEASUREMENT_ID must be a GA4 ID starting with G-.")
  }

  return (
    <>
      <Script id="google-analytics-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
function gtag(){window.dataLayer.push(arguments);}
window.gtag = gtag;
gtag('js', new Date());
gtag('config', ${JSON.stringify(measurementId)}, { send_page_view: false });`}
      </Script>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
        onReady={() => setScriptReady(true)}
      />
    </>
  )
}

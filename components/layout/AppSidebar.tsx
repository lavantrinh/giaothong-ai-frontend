"use client"

import Link from "next/link"
import { Compass, Database, Settings } from "lucide-react"
import { buttonVariants } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { getAssistantCopy } from "@/lib/assistantEvidence.mjs"

type NavKey = "chat" | "sources" | "settings" | "transit" | "map"

export function AppSidebar({ active }: { active: NavKey }) {
  const { locale, t } = useI18n()
  const copy = getAssistantCopy(locale)

  const items: { key: NavKey; href: string; label: string; icon: typeof Compass }[] = [
    { key: "chat", href: "/#chat", label: copy.assistant, icon: Compass },
    { key: "sources", href: "/#sources", label: copy.sources, icon: Database },
    { key: "settings", href: "/#settings", label: copy.settings, icon: Settings },
  ]

  return (
    <aside className="shrink-0 border-b border-border/60 bg-background/80 backdrop-blur-md md:w-64 md:border-b-0 md:border-r">
      <nav
        aria-label={t.workspace}
        className="grid max-h-32 min-h-20 grid-cols-3 gap-1 overflow-y-auto p-2 md:flex md:h-full md:max-h-none md:flex-col md:gap-1.5 md:p-4"
      >
        <div className="hidden px-3 pb-2 pt-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground/80 md:block">
          {t.workspace}
        </div>
        {items.map((item) => {
          const ItemIcon = item.icon
          const isActive = item.key === active
          return (
            <Link
              key={item.key}
              href={item.href}
              onClick={(event) => {
                if (window.location.pathname === "/" && !event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0) {
                  event.preventDefault()
                  window.location.hash = item.key
                }
              }}
              aria-current={isActive ? "page" : undefined}
              className={buttonVariants({
                variant: isActive ? "secondary" : "ghost",
                className: `h-full shrink-0 justify-center gap-2 rounded-xl px-3.5 text-sm max-md:flex-col max-md:gap-1 max-md:px-1 max-md:py-2 max-md:text-xs md:h-11 md:justify-start md:gap-3 ${
                  isActive ? "font-semibold text-blue-700 dark:text-blue-300" : "font-medium"
                }`,
              })}
            >
              <ItemIcon className="size-4" aria-hidden="true" />
              <span className="min-w-0 whitespace-normal wrap-break-word text-center leading-5 md:text-left">{item.label}</span>
            </Link>
          )
        })}
      </nav>
    </aside>
  )
}

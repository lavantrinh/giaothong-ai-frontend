"use client"

import { Database, X } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { AssistantMessage } from "@/components/chat/AssistantMessage"
import { useI18n } from "@/lib/i18n"
import { formatEvidenceDateTime, getAssistantCopy, getEvidenceFacts, getEvidenceState, isSimpleRailwayNotice } from "@/lib/assistantEvidence.mjs"

export type DisplayEvidence = { sourceId: string; source: string; sourceType: string; kind: string; retrievedAt: string; dataTimestamp: string | null; freshness: string; payload: Record<string, unknown> }

export function EvidencePanel({ evidence, expanded = false, observedNow }: { evidence: DisplayEvidence[]; expanded?: boolean; observedNow: number }) {
  const { locale } = useI18n()
  const copy = getAssistantCopy(locale)
  const [open, setOpen] = useState(false)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    const previous = document.activeElement
    dialog?.showModal()
    return () => { dialog?.close(); if (previous instanceof HTMLElement) previous.focus() }
  }, [open])
  if (!evidence.length) return <p className="text-sm text-muted-foreground">{copy.empty}</p>
  const content = (
      <div className="mt-4 space-y-5">
        {evidence.map((item) => (
          <section key={item.sourceId} className="space-y-3 border-l-2 border-border pl-3">
            <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-x-3 gap-y-2 text-xs">
              {[[copy.source, item.source], [copy.type, copy.dataTypes[item.kind] || copy.dataTypes.unknown], [copy.state, `${copy.dataStates[getEvidenceState(item, observedNow)]} (${getEvidenceState(item, observedNow)})`], [copy.updated, formatEvidenceDateTime(item.dataTimestamp, locale) || copy.unknown], [copy.retrieved, formatEvidenceDateTime(item.retrievedAt, locale)], ...getEvidenceFacts(item, locale, observedNow)].map(([label, value], index) => <div key={`${label}-${index}`} className="contents"><dt className="text-muted-foreground">{label}</dt><dd className="min-w-0 whitespace-pre-wrap wrap-break-word">{item.kind === "railway_status" && label === copy.original && !isSimpleRailwayNotice(value) ? <AssistantMessage content={value} /> : value}</dd></div>)}
            </dl>
            {getEvidenceState(item, observedNow) !== "VERIFIED" && <p className="text-xs text-muted-foreground">{item.kind === "accessibility" ? copy.accessibility : getEvidenceState(item, observedNow) === "STALE" ? copy.stale : copy.incomplete}</p>}
          </section>
        ))}
      </div>
  )
  if (expanded) return <div aria-label={copy.sources}>{content}</div>
  return <>
    <Button type="button" variant="ghost" className="min-h-11 gap-2" onClick={() => setOpen(true)}><Database className="size-4" aria-hidden="true" />{copy.viewEvidence}</Button>
    {open && <dialog ref={dialogRef} aria-modal="true" aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); setOpen(false) }} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); setOpen(false) } }} className="m-auto max-h-[85dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-lg border border-border bg-background p-5 text-foreground shadow-xl backdrop:bg-black/40">
      <header className="flex items-center justify-between gap-3 border-b border-border pb-3"><h2 id={titleId} className="text-base font-semibold">{copy.sources}</h2><Button type="button" variant="ghost" size="icon" className="size-11" onClick={() => setOpen(false)} aria-label={copy.close} title={copy.close}><X className="size-4" aria-hidden="true" /></Button></header>
      <p className="mt-4 text-xs text-muted-foreground">{copy.claim}</p>
      {content}
    </dialog>}
  </>
}
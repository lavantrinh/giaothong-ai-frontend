"use client"

import { useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Radio,
  Route,
  Search,
  TrainFront,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useI18n, type Locale } from "@/lib/i18n"
import type { TrainStatus } from "@/lib/transit"
import { statusLabels } from "@/lib/transportStatus.mjs"
import { getReliabilityCopy } from "@/lib/reliabilityI18n"
import { showSimulationActions } from "@/lib/features"

interface TrainStatusBoardProps {
  statuses: TrainStatus[]
  error: string | null
  isLoading: boolean
}

type StatusFilter = "all" | TrainStatus["status"]

const statusPriority: Record<TrainStatus["status"], number> = {
  suspended: 0,
  cancelled: 0,
  delayed: 1,
  stale: 2,
  unknown: 2,
  normal: 2,
}

function getStatusContent(status: TrainStatus["status"], normalLabel: string, delayedLabel: string, suspendedLabel: string, locale: Locale) {
  if (status === "unknown" || status === "stale") return { label: statusLabels[locale][status], icon: CircleAlert, tone: "border-border bg-muted text-muted-foreground", card: "border-border bg-card", accent: "bg-muted-foreground" }
  if (status === "suspended" || status === "cancelled") {
    return {
      label: status === "cancelled" ? statusLabels[locale].cancelled : suspendedLabel,
      icon: AlertCircle,
      tone: "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300",
      card: "border-red-500/50 bg-red-500/5 shadow-red-500/10",
      accent: "bg-red-500",
    }
  }

  if (status === "delayed") {
    return {
      label: delayedLabel,
      icon: AlertTriangle,
      tone: "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300",
      card: "border-amber-500/50 bg-amber-500/5 shadow-amber-500/10",
      accent: "bg-amber-500",
    }
  }

  return {
    label: normalLabel,
    icon: CheckCircle2,
    tone: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    card: "border-border/80 bg-card",
    accent: "bg-emerald-500",
  }
}

function getAffectedRoute(item: TrainStatus) {
  if (item.affectedRange) return item.affectedRange
  if (item.stationFrom && item.stationTo) return `${item.stationFrom} - ${item.stationTo}`
  return item.stationFrom || item.stationTo
}

function disruptionRouteHref(item: TrainStatus, whatIf: boolean) {
  const query = new URLSearchParams()
  if (item.stationFrom) query.set("origin", item.stationFrom)
  if (item.stationTo) query.set("destination", item.stationTo)
  if (item.railwayId) query.set("disruptionLineId", item.railwayId)
  if (whatIf) query.set("whatIf", "1")
  return `/map?${query.toString()}`
}

export function TrainStatusBoard({ statuses, error, isLoading }: TrainStatusBoardProps) {
  const { locale, t } = useI18n()
  const reliability = getReliabilityCopy(locale)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const boardLabels = {
    vi: { total: "Tổng số tuyến", all: "Tất cả", suspended: "Tạm dừng", cause: "Nguyên nhân", affected: "Phạm vi ảnh hưởng", updated: "Cập nhật", validUntil: "Hiệu lực đến", allLines: "Danh sách tuyến", listDescription: "Lọc theo trạng thái hoặc tra cứu nhanh theo tên tuyến, nhà vận hành, ghi chú và phạm vi ảnh hưởng.", searchLabel: "Tra cứu nhanh tuyến tàu", searchPlaceholder: "Tìm tuyến, nhà vận hành, nguyên nhân...", showing: "Đang hiển thị", noMatches: "Không tìm thấy tuyến phù hợp", noStatusMatches: "Không có tuyến trong nhóm này", line: "Tuyến", status: "Trạng thái", details: "Chi tiết", time: "Thời gian", alternatives: "Tìm tuyến thay thế", whatIf: "Nếu tuyến này tạm dừng" },
    en: { total: "Total lines", all: "All", suspended: "Suspended", cause: "Cause", affected: "Affected area", updated: "Updated", validUntil: "Valid until", allLines: "Line list", listDescription: "Filter by status or quickly search by line, operator, note, and affected area.", searchLabel: "Quick train line search", searchPlaceholder: "Search line, operator, cause...", showing: "Showing", noMatches: "No matching lines found", noStatusMatches: "No lines in this group", line: "Line", status: "Status", details: "Details", time: "Time", alternatives: "Find alternative routes", whatIf: "What if this line is suspended" },
    ja: { total: "全路線", all: "すべて", suspended: "運休", cause: "原因", affected: "影響範囲", updated: "更新", validUntil: "有効期限", allLines: "路線一覧", listDescription: "運行状況で絞り込み、路線名・事業者・内容・影響範囲をすばやく検索できます。", searchLabel: "路線を検索", searchPlaceholder: "路線、事業者、原因を検索...", showing: "表示中", noMatches: "一致する路線がありません", noStatusMatches: "このグループに路線はありません", line: "路線", status: "状況", details: "詳細", time: "時刻", alternatives: "代替ルートを探す", whatIf: "この路線が運休した場合" },
    "zh-CN": { total: "线路总数", all: "全部", suspended: "暂停运营", cause: "原因", affected: "影响范围", updated: "更新", validUntil: "有效至", allLines: "线路列表", listDescription: "按状态筛选，或按线路、运营商、说明和影响范围快速搜索。", searchLabel: "快速搜索列车线路", searchPlaceholder: "搜索线路、运营商、原因...", showing: "正在显示", noMatches: "未找到匹配线路", noStatusMatches: "该分组暂无线路", line: "线路", status: "状态", details: "详情", time: "时间", alternatives: "查找替代路线", whatIf: "如果该线路停运" },
    ko: { total: "전체 노선", all: "전체", suspended: "운행 중단", cause: "원인", affected: "영향 범위", updated: "업데이트", validUntil: "유효 기간", allLines: "노선 목록", listDescription: "상태별로 필터링하거나 노선, 운영사, 안내, 영향 범위를 빠르게 검색합니다.", searchLabel: "열차 노선 빠른 검색", searchPlaceholder: "노선, 운영사, 원인 검색...", showing: "표시 중", noMatches: "일치하는 노선이 없습니다", noStatusMatches: "이 그룹에 노선이 없습니다", line: "노선", status: "상태", details: "상세", time: "시간", alternatives: "대체 경로 찾기", whatIf: "이 노선이 운행 중단된다면" },
    "pt-BR": { total: "Total de linhas", all: "Todas", suspended: "Suspensa", cause: "Causa", affected: "Área afetada", updated: "Atualizado", validUntil: "Válido até", allLines: "Lista de linhas", listDescription: "Filtre por status ou pesquise rapidamente por linha, operador, nota e área afetada.", searchLabel: "Busca rápida de linhas", searchPlaceholder: "Buscar linha, operador, causa...", showing: "Exibindo", noMatches: "Nenhuma linha correspondente encontrada", noStatusMatches: "Nenhuma linha neste grupo", line: "Linha", status: "Status", details: "Detalhes", time: "Hora", alternatives: "Buscar rotas alternativas", whatIf: "E se esta linha fosse suspensa" },
    fr: { total: "Total des lignes", all: "Toutes", suspended: "Suspendue", cause: "Cause", affected: "Zone affectée", updated: "Mis à jour", validUntil: "Valide jusqu'à", allLines: "Liste des lignes", listDescription: "Filtrez par état ou recherchez rapidement par ligne, opérateur, note et zone affectée.", searchLabel: "Recherche rapide de ligne", searchPlaceholder: "Rechercher une ligne, un opérateur, une cause...", showing: "Affichage", noMatches: "Aucune ligne correspondante", noStatusMatches: "Aucune ligne dans ce groupe", line: "Ligne", status: "État", details: "Détails", time: "Heure", alternatives: "Trouver des itinéraires alternatifs", whatIf: "Si cette ligne était suspendue" },
  }[locale]
  const delayedCount = statuses.filter((item) => item.status === "delayed").length
  const suspendedCount = statuses.filter((item) => item.status === "suspended").length
  const normalCount = statuses.filter((item) => item.status === "normal").length
  const sortedStatuses = [...statuses].sort(
    (first, second) => statusPriority[first.status] - statusPriority[second.status]
  )
  const normalizedQuery = searchQuery.trim().toLocaleLowerCase()
  const tabs: { value: StatusFilter; label: string; count: number }[] = [
    { value: "all", label: boardLabels.all, count: statuses.length },
    { value: "normal", label: t.normal, count: normalCount },
    { value: "delayed", label: t.delayed, count: delayedCount },
    { value: "suspended", label: boardLabels.suspended, count: suspendedCount },
    { value: "cancelled", label: statusLabels[locale].cancelled, count: statuses.filter((item) => item.status === "cancelled").length },
    { value: "unknown", label: statusLabels[locale].unknown, count: statuses.filter((item) => item.status === "unknown").length },
    { value: "stale", label: statusLabels[locale].stale, count: statuses.filter((item) => item.status === "stale").length },
  ]

  function matchesSearch(item: TrainStatus) {
    if (!normalizedQuery) return true

    return [
      item.line,
      item.operator,
      item.note,
      item.statusLabel,
      item.cause,
      item.affectedRange,
      item.stationFrom,
      item.stationTo,
      item.direction,
    ]
      .join(" ")
      .toLocaleLowerCase()
      .includes(normalizedQuery)
  }

  function getFilteredStatuses(filter: StatusFilter) {
    return sortedStatuses.filter((item) => (filter === "all" || item.status === filter) && matchesSearch(item))
  }

  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-muted/20 px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <section className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-blue-600 dark:text-blue-400">
              <Radio className="size-3.5" aria-hidden="true" />
              {t.statusEyebrow}
            </div>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
              {t.statusTitle}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              {t.statusDescription}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
            {t.autoRefresh}
          </div>
        </section>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 p-4 text-sm text-destructive">
            <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Card className="border-border/70 bg-card/80">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">{boardLabels.total}</p>
              <p className="mt-2 text-2xl font-bold">{statuses.length}</p>
            </CardContent>
          </Card>
          <Card className="border-emerald-500/30 bg-emerald-500/5">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-300">{t.normal}</p>
              <p className="mt-2 text-2xl font-bold text-emerald-700 dark:text-emerald-300">{normalCount}</p>
            </CardContent>
          </Card>
          <Card className="border-amber-500/40 bg-amber-500/10">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-amber-700 dark:text-amber-300">{t.delayed}</p>
              <p className="mt-2 text-2xl font-bold text-amber-700 dark:text-amber-300">{delayedCount}</p>
            </CardContent>
          </Card>
          <Card className="border-red-500/40 bg-red-500/10">
            <CardContent className="p-4">
              <p className="text-xs font-medium text-red-700 dark:text-red-300">{boardLabels.suspended}</p>
              <p className="mt-2 text-2xl font-bold text-red-700 dark:text-red-300">{suspendedCount}</p>
            </CardContent>
          </Card>
        </section>

        {isLoading && (
          <Card className="border-border/80 bg-card">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <TrainFront className="mb-3 size-9 animate-pulse text-blue-600" aria-hidden="true" />
              <p className="text-sm font-semibold">{t.replying}</p>
            </CardContent>
          </Card>
        )}

        {!isLoading && statuses.length === 0 && !error && (
          <Card className="border-emerald-500/30 bg-emerald-500/5">
            <CardContent className="flex flex-col items-center justify-center p-12 text-center">
              <CheckCircle2 className="mb-3 size-9 text-emerald-600" aria-hidden="true" />
              <p className="text-sm font-semibold">{reliability.unknown}</p>
              <p className="mt-1 text-xs text-muted-foreground">{reliability.empty}</p>
            </CardContent>
          </Card>
        )}

        {!isLoading && statuses.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
              <div>
                <h2 className="text-lg font-bold tracking-tight">{boardLabels.allLines}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {boardLabels.listDescription}
                </p>
              </div>
              <div className="relative w-full lg:max-w-sm">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  aria-label={boardLabels.searchLabel}
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder={boardLabels.searchPlaceholder}
                  className="h-10 rounded-xl bg-background pl-9"
                />
              </div>
            </div>

            <Tabs
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as StatusFilter)}
              className="gap-4"
            >
              <TabsList className="h-auto w-full flex-wrap justify-start rounded-xl bg-background/80 p-1 shadow-sm">
                {tabs.map((tab) => (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="h-9 flex-none gap-2 rounded-lg px-3 text-xs font-semibold data-active:bg-blue-600 data-active:text-white dark:data-active:bg-blue-500"
                  >
                    <span>{tab.label}</span>
                    <Badge variant="secondary" className="h-5 rounded-md px-1.5 text-[10px] data-[slot=badge]:bg-current/10 data-[slot=badge]:text-current">
                      {tab.count}
                    </Badge>
                  </TabsTrigger>
                ))}
              </TabsList>

              {tabs.map((tab) => {
                const filteredStatuses = getFilteredStatuses(tab.value)

                return (
                  <TabsContent key={tab.value} value={tab.value} className="m-0 space-y-3">
                    <div className="flex items-center justify-between gap-3 px-1 text-xs text-muted-foreground">
                      <span>
                        {boardLabels.showing} {filteredStatuses.length}/{tab.count}
                      </span>
                      {normalizedQuery && <span className="truncate">{searchQuery.trim()}</span>}
                    </div>

                    {filteredStatuses.length === 0 ? (
                      <Card className="border-border/80 bg-card">
                        <CardContent className="flex flex-col items-center justify-center p-10 text-center">
                          <Search className="mb-3 size-8 text-muted-foreground" aria-hidden="true" />
                          <p className="text-sm font-semibold">
                            {normalizedQuery ? boardLabels.noMatches : boardLabels.noStatusMatches}
                          </p>
                        </CardContent>
                      </Card>
                    ) : (
                      <div className="overflow-hidden rounded-xl border border-border/70 bg-card/90 shadow-sm">
                        <div className="hidden grid-cols-[minmax(180px,1.1fr)_minmax(130px,0.6fr)_minmax(260px,1.7fr)_minmax(128px,0.65fr)] gap-4 border-b border-border/70 bg-muted/40 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-muted-foreground md:grid">
                          <span>{boardLabels.line}</span>
                          <span>{boardLabels.status}</span>
                          <span>{boardLabels.details}</span>
                          <span>{boardLabels.time}</span>
                        </div>
                        {filteredStatuses.map((item) => {
                          const content = getStatusContent(item.status, t.normal, t.delayed, boardLabels.suspended, locale)
                          const StatusIcon = content.icon
                          const affectedRoute = getAffectedRoute(item)

                          return (
                            <div
                              key={item.id}
                              className="relative grid gap-3 border-b border-border/60 px-4 py-3 last:border-b-0 md:grid-cols-[minmax(180px,1.1fr)_minmax(130px,0.6fr)_minmax(260px,1.7fr)_minmax(128px,0.65fr)] md:items-start md:gap-4"
                            >
                              <span className={`absolute inset-y-0 left-0 w-1 ${content.accent}`} />
                              <div className="min-w-0 pl-2 md:pl-0">
                                <span className="mb-1 block text-[10px] font-semibold uppercase text-muted-foreground md:hidden">{boardLabels.line}</span>
                                <div className="flex min-w-0 items-center gap-2">
                                  <TrainFront className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                                  <h3 className="truncate text-sm font-bold">{item.line}</h3>
                                </div>
                                <p className="mt-1 truncate text-[11px] text-muted-foreground">{item.operator}</p>
                              </div>
                              <div className="flex items-center gap-2 pl-2 md:pl-0">
                                <span className="text-[10px] font-semibold uppercase text-muted-foreground md:hidden">{boardLabels.status}</span>
                                <Badge variant="outline" className={`shrink-0 gap-1 ${content.tone}`}>
                                  <StatusIcon className="size-3" aria-hidden="true" />
                                  {item.statusLabel || content.label}
                                </Badge>
                              </div>
                              <div className="min-w-0 space-y-1 pl-2 md:pl-0">
                                <span className="mb-1 block text-[10px] font-semibold uppercase text-muted-foreground md:hidden">{boardLabels.details}</span>
                                <p className="text-xs leading-5 text-foreground/80 md:line-clamp-2">{item.note}</p>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                                  {item.cause && (
                                    <span className="flex min-w-0 items-center gap-1.5">
                                      <CircleAlert className="size-3 shrink-0" aria-hidden="true" />
                                      <span className="whitespace-normal wrap-break-word md:truncate md:whitespace-nowrap"><span className="font-medium">{boardLabels.cause}:</span> {item.cause}</span>
                                    </span>
                                  )}
                                  {affectedRoute && (
                                    <span className="flex min-w-0 items-center gap-1.5">
                                      <Route className="size-3 shrink-0" aria-hidden="true" />
                                      <span className="whitespace-normal wrap-break-word md:truncate md:whitespace-nowrap"><span className="font-medium">{boardLabels.affected}:</span> {affectedRoute}</span>
                                    </span>
                                  )}
                                </div>
                                {item.railwayId && (
                                  <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] font-semibold">
                                    {item.status !== "normal" && (
                                      <a href={disruptionRouteHref(item, false)} className="inline-flex items-center gap-1 text-blue-700 hover:underline dark:text-blue-300">
                                        <Route className="size-3" aria-hidden="true" /> {boardLabels.alternatives}
                                      </a>
                                    )}
                                    {showSimulationActions && <a href={disruptionRouteHref(item, true)} className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground hover:underline">
                                      <CircleAlert className="size-3" aria-hidden="true" /> {boardLabels.whatIf}
                                    </a>}
                                  </div>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-2 text-[11px] text-muted-foreground md:block md:space-y-1 md:pl-0">
                                <span className="basis-full text-[10px] font-semibold uppercase md:hidden">{boardLabels.time}</span>
                                <span className="flex items-center gap-1.5">
                                  <Clock3 className="size-3" aria-hidden="true" />
                                  {item.updatedAt}
                                </span>
                                {item.validUntil && (
                                  <span className="flex items-center gap-1.5">
                                    <Radio className="size-3" aria-hidden="true" />
                                    {boardLabels.validUntil} {item.validUntil}
                                  </span>
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </TabsContent>
                )
              })}
            </Tabs>
          </section>
        )}
      </div>
    </main>
  )
}
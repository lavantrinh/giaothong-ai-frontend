"use client"

import { AlertTriangle, CheckCircle2, CircleAlert, Clock3, MapPin, TrainFront, AlertCircle } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { TabsContent } from "@/components/ui/tabs"
import { useI18n } from "@/lib/i18n"
import { type TrainStatus } from "@/lib/transit"
import { getReliabilityCopy } from "@/lib/reliabilityI18n"

interface StatusPanelProps {
  statuses: TrainStatus[]
  error: string | null
  isLoading: boolean
}

export function StatusPanel({ statuses, error, isLoading }: StatusPanelProps) {
  const { locale, t } = useI18n()
  const reliability = getReliabilityCopy(locale)
  const labels = {
    vi: { loading: "Đang tải dữ liệu sự cố ODPT...", clear: "Hiện không ghi nhận sự cố", clearDescription: "ODPT chưa công bố thông tin chậm trễ hoặc gián đoạn nào.", cause: "Nguyên nhân:", affected: "Ảnh hưởng:", updated: "Cập nhật", validUntil: "Hiệu lực đến", suspended: "Tạm dừng" },
    en: { loading: "Loading ODPT incident data...", clear: "No incidents reported", clearDescription: "ODPT has not published any delays or disruptions.", cause: "Cause:", affected: "Affected:", updated: "Updated", validUntil: "Valid until", suspended: "Suspended" },
    ja: { loading: "ODPTの障害情報を読み込み中...", clear: "障害は報告されていません", clearDescription: "ODPTから遅延や運休の情報は発表されていません。", cause: "原因:", affected: "影響:", updated: "更新", validUntil: "有効期限", suspended: "運休" },
    "zh-CN": { loading: "正在加载 ODPT 故障数据...", clear: "目前没有故障记录", clearDescription: "ODPT 尚未发布晚点或中断信息。", cause: "原因：", affected: "影响：", updated: "更新", validUntil: "有效至", suspended: "暂停运营" },
    ko: { loading: "ODPT 장애 데이터를 불러오는 중...", clear: "현재 장애가 없습니다", clearDescription: "ODPT에서 지연 또는 중단 정보를 발표하지 않았습니다.", cause: "원인:", affected: "영향:", updated: "업데이트", validUntil: "유효 기간", suspended: "운행 중단" },
    "pt-BR": { loading: "Carregando dados de incidentes do ODPT...", clear: "Nenhum incidente registrado", clearDescription: "O ODPT não publicou atrasos ou interrupções.", cause: "Causa:", affected: "Afetado:", updated: "Atualizado", validUntil: "Válido até", suspended: "Suspensa" },
    fr: { loading: "Chargement des incidents ODPT...", clear: "Aucun incident signalé", clearDescription: "ODPT n'a publié aucun retard ou perturbation.", cause: "Cause :", affected: "Impact :", updated: "Mis à jour", validUntil: "Valide jusqu'à", suspended: "Suspendue" },
  }[locale]

  return (
    <TabsContent value="status" className="h-full flex-1 overflow-y-auto p-4 md:p-6 m-0">
      <div className="max-w-4xl mx-auto space-y-4">
        {/* Hiển thị lỗi nếu có từ WebSocket/API */}
        {error && (
          <div className="flex items-center gap-2 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-semibold text-muted-foreground">
            {t.statusTitle} ({statuses.length})
          </h3>
        </div>

        {isLoading && (
          <Card className="border-border/80 bg-card shadow-sm">
            <CardContent className="flex flex-col items-center justify-center p-10 text-center">
              <TrainFront className="mb-3 size-9 animate-pulse text-primary" aria-hidden="true" />
              <p className="text-sm font-semibold text-foreground">{labels.loading}</p>
            </CardContent>
          </Card>
        )}

        {!isLoading && !error && statuses.length === 0 && (
          <Card className="border-emerald-600/20 bg-emerald-500/5 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center p-10 text-center">
              <CheckCircle2 className="mb-3 size-9 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <p className="text-sm font-semibold text-foreground">{reliability.unknown}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {reliability.empty}
              </p>
            </CardContent>
          </Card>
        )}

        {!isLoading && statuses.length > 0 && <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {statuses.map((item) => {
            const isNormal = item.status === "normal"
            const isSuspended = item.status === "suspended"

            return (
              <Card
                key={item.id}
                className="overflow-hidden rounded-2xl border-border/80 bg-card shadow-sm transition-all hover:shadow-md"
              >
                <CardContent className="p-0">
                  <div className="flex items-start gap-4 p-5">
                    <div
                      className={`mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl ${
                        isNormal
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : isSuspended
                            ? "bg-red-500/10 text-red-600 dark:text-red-400"
                            : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      <TrainFront className="size-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="font-bold tracking-tight text-foreground truncate">
                            {item.line}
                          </h4>
                          {item.operator && (
                            <p className="text-[11px] font-medium text-muted-foreground truncate">
                              {item.operator}
                            </p>
                          )}
                        </div>
                        <Badge
                          variant="outline"
                          className={`h-6 shrink-0 gap-1 px-2.5 text-[10px] font-semibold ${
                            isNormal
                              ? "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                              : isSuspended
                                ? "border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-400"
                                : "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400"
                          }`}
                        >
                          {isNormal ? (
                            <CheckCircle2 className="size-3" />
                          ) : (
                            <AlertTriangle className="size-3" />
                          )}
                          {item.statusLabel || (isNormal ? t.normal : isSuspended ? labels.suspended : t.delayed)}
                        </Badge>
                      </div>
                      <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                        {item.note}
                      </p>
                      {(item.cause || item.affectedRange) && (
                        <div className="mt-3 grid gap-2 border-t border-border/50 pt-3 text-[11px] sm:grid-cols-2">
                          {item.cause && (
                            <div className="flex items-start gap-1.5">
                              <CircleAlert className="mt-0.5 size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                              <span><span className="text-muted-foreground">{labels.cause}</span> {item.cause}</span>
                            </div>
                          )}
                          {item.affectedRange && (
                            <div className="flex items-start gap-1.5">
                              <MapPin className="mt-0.5 size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                              <span><span className="text-muted-foreground">{labels.affected}</span> {item.affectedRange}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border/50 bg-muted/30 px-5 py-2.5 text-[11px] text-muted-foreground">
                    <span className="flex items-center gap-1.5">
                      <Clock3 className="size-3.5" aria-hidden="true" />
                      {labels.updated} {item.updatedAt}
                    </span>
                    {item.validUntil && <span>{labels.validUntil} {item.validUntil}</span>}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>}
      </div>
    </TabsContent>
  )
}
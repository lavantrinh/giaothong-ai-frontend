import type { Locale } from "@/lib/i18n"
import { statusLabels } from "@/lib/transportStatus.mjs"

const keys = ["error", "empty", "loading", "source", "updated", "bikes", "docks", "capacity", "renting", "noRent", "returning", "noReturn", "details", "map", "schedule", "incomplete", "verified", "locateError", "stations", "noSourceTranslation", "calendar"] as const
const values: Record<Locale, string[]> = {
  vi: ["Không thể tải dữ liệu nguồn. Vui lòng thử lại.", "Không có dữ liệu phù hợp từ nguồn hiện tại.", "Đang tải dữ liệu nguồn…", "Nguồn", "Cập nhật", "Xe khả dụng", "Chỗ trả trống", "Sức chứa", "Đang cho thuê", "Không cho thuê", "Có thể trả xe", "Không thể trả xe", "Chi tiết", "Mở bản đồ", "Lịch nguồn", "Hành trình chưa được xác minh đầy đủ", "Hành trình đã xác minh", "Không thể lấy vị trí; hãy chọn địa điểm thủ công.", "Trạm", "Bản gốc từ nguồn; chưa có bản dịch đã xác minh", "Lịch dịch vụ chưa được xác minh"],
  en: ["Unable to load source data. Please try again.", "No matching data from the current source.", "Loading source data…", "Source", "Updated", "Available bikes", "Return docks", "Capacity", "Renting enabled", "Renting disabled", "Returns enabled", "Returns disabled", "Details", "Open map", "Source schedule", "Journey not fully verified", "Verified journey", "Location unavailable; choose a place manually.", "Stations", "Original source text; verified translation unavailable", "Service calendar not verified"],
  ja: ["情報源から取得できません。再度お試しください。", "現在の情報源に一致するデータはありません。", "情報源を読み込み中…", "情報源", "更新", "貸出可能な自転車", "返却可能な場所", "収容台数", "貸出可能", "貸出不可", "返却可能", "返却不可", "詳細", "地図を開く", "情報源の時刻表", "経路は完全には確認されていません", "確認済み経路", "位置を取得できません。場所を手動で選択してください。", "拠点", "情報源の原文。確認済み翻訳はありません", "運行カレンダーは未確認です"],
  "zh-CN": ["无法加载来源数据，请重试。", "当前来源中没有匹配数据。", "正在加载来源数据…", "来源", "更新", "可用自行车", "返还车位", "容量", "可租用", "不可租用", "可归还", "不可归还", "详情", "打开地图", "来源时刻表", "行程尚未完全验证", "已验证行程", "无法获取位置，请手动选择地点。", "站点", "来源原文；暂无已验证翻译", "服务日历尚未验证"],
  ko: ["원천 데이터를 불러올 수 없습니다. 다시 시도해 주세요.", "현재 출처에 일치하는 데이터가 없습니다.", "원천 데이터를 불러오는 중…", "출처", "갱신", "이용 가능한 자전거", "반납 장소", "수용량", "대여 가능", "대여 불가", "반납 가능", "반납 불가", "상세", "지도 열기", "원천 시간표", "여정이 완전히 확인되지 않았습니다", "확인된 여정", "위치를 가져올 수 없습니다. 장소를 직접 선택해 주세요.", "대여소", "출처 원문이며 확인된 번역이 없습니다", "서비스 달력 미확인"],
  "pt-BR": ["Não foi possível carregar os dados da fonte. Tente novamente.", "Nenhum dado correspondente na fonte atual.", "Carregando dados da fonte…", "Fonte", "Atualizado", "Bicicletas disponíveis", "Vagas de devolução", "Capacidade", "Aluguel disponível", "Aluguel indisponível", "Devolução disponível", "Devolução indisponível", "Detalhes", "Abrir mapa", "Horário da fonte", "Trajeto ainda não totalmente verificado", "Trajeto verificado", "Localização indisponível; selecione um local manualmente.", "Estações", "Texto original da fonte; tradução verificada indisponível", "Calendário de serviço não verificado"],
  fr: ["Impossible de charger les données source. Réessayez.", "Aucune donnée correspondante dans la source actuelle.", "Chargement des données source…", "Source", "Mis à jour", "Vélos disponibles", "Places de retour", "Capacité", "Location disponible", "Location indisponible", "Retour disponible", "Retour indisponible", "Détails", "Ouvrir la carte", "Horaire source", "Trajet pas entièrement vérifié", "Trajet vérifié", "Position indisponible ; choisissez un lieu manuellement.", "Stations", "Texte original ; traduction vérifiée indisponible", "Calendrier de service non vérifié"],
}
export function getReliabilityCopy(locale: Locale) {
  const permissions = {
    vi: { pickup: "Lên xe", dropoff: "Xuống xe", midnight: "Sau nửa đêm", service: "Dịch vụ" },
    en: { pickup: "Boarding", dropoff: "Alighting", midnight: "After midnight", service: "Service" },
    ja: { pickup: "乗車", dropoff: "降車", midnight: "深夜", service: "サービス" },
    "zh-CN": { pickup: "上车", dropoff: "下车", midnight: "午夜后", service: "服务" },
    ko: { pickup: "승차", dropoff: "하차", midnight: "자정 이후", service: "서비스" },
    "pt-BR": { pickup: "Embarque", dropoff: "Desembarque", midnight: "Após meia-noite", service: "Serviço" },
    fr: { pickup: "Montée", dropoff: "Descente", midnight: "Après minuit", service: "Service" },
  }
  const directions = { vi: "Hướng", en: "Direction", ja: "方面", "zh-CN": "方向", ko: "방향", "pt-BR": "Direção", fr: "Direction" }
  return { ...Object.fromEntries(keys.map((key, index) => [key, values[locale][index]])) as Record<typeof keys[number], string>, ...statusLabels[locale], ...permissions[locale], direction: directions[locale] }
}
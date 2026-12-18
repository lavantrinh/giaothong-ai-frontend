import type { Locale } from "@/lib/i18n"

type NavCopy = {
  mobility: string
  map: string
  statusBoard: string
  savedPlaces: string
  commute: string
}

const copies: Record<Locale, NavCopy> = {
  vi: { mobility: "Phương tiện", map: "Bản đồ", statusBoard: "Bảng trạng thái", savedPlaces: "Địa điểm đã lưu", commute: "Đi làm hằng ngày" },
  en: { mobility: "Mobility", map: "Map", statusBoard: "Status board", savedPlaces: "Saved places", commute: "Daily commute" },
  ja: { mobility: "交通手段", map: "地図", statusBoard: "運行状況ボード", savedPlaces: "保存した場所", commute: "毎日の通勤" },
  "zh-CN": { mobility: "交通方式", map: "地图", statusBoard: "运行状态看板", savedPlaces: "已保存地点", commute: "日常通勤" },
  ko: { mobility: "교통수단", map: "지도", statusBoard: "운행 현황판", savedPlaces: "저장한 장소", commute: "일일 출퇴근" },
  "pt-BR": { mobility: "Transportes", map: "Mapa", statusBoard: "Painel de status", savedPlaces: "Locais salvos", commute: "Deslocamento diário" },
  fr: { mobility: "Transports", map: "Carte", statusBoard: "Tableau de statut", savedPlaces: "Lieux enregistrés", commute: "Trajet quotidien" },
}

export function useNavCopy(locale: Locale) {
  return copies[locale]
}

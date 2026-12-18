export const locales = ["vi", "en", "ja", "zh-CN", "ko", "pt-BR", "fr"] as const
export type Locale = (typeof locales)[number]
export const LOCALE_COOKIE_KEY = "transit-locale"

export const brandSlogans: Record<Locale, string> = {
  vi: "Dữ liệu mở. Hành trình rõ ràng hơn tại Tokyo.",
  en: "Open data. Clearer journeys across Tokyo.",
  ja: "オープンデータで、東京の移動をもっとわかりやすく。",
  "zh-CN": "开放数据，让东京出行更加清晰。",
  ko: "오픈 데이터로 도쿄의 이동을 더 명확하게.",
  "pt-BR": "Dados abertos. Jornadas mais claras por Tóquio.",
  fr: "Données ouvertes. Des trajets plus clairs à Tokyo.",
}

export type SeoPageKey = "home" | "map" | "trainStatus"

type SeoPage = { title: string; description: string }

type LocaleSeo = {
  openGraphLocale: string
  languageTag: string
  pages: Record<SeoPageKey, SeoPage>
}

const seoCopy: Record<Locale, LocaleSeo> = {
  vi: {
    openGraphLocale: "vi_VN",
    languageTag: "vi-VN",
    pages: {
      home: { title: "Giao thông công cộng Tokyo", description: "Tra cứu tuyến tàu, xe buýt và tình trạng vận hành tại Tokyo bằng dữ liệu mở ODPT." },
      map: { title: "Bản đồ giao thông Tokyo", description: "Xem ga tàu, điểm dừng xe buýt và trạm xe đạp trên bản đồ Tokyo với dữ liệu vị trí trực tiếp." },
      trainStatus: { title: "Trạng thái vận hành tàu Tokyo", description: "Theo dõi các tuyến tàu Tokyo đang hoạt động, chậm trễ hoặc tạm dừng với thông tin từ ODPT." },
    },
  },
  en: {
    openGraphLocale: "en_US",
    languageTag: "en",
    pages: {
      home: { title: "Tokyo public transit", description: "Find Tokyo train and bus routes and service status with ODPT open data." },
      map: { title: "Tokyo transit map", description: "Explore Tokyo train stations, bus stops, and bike-share stations with live location data." },
      trainStatus: { title: "Tokyo train service status", description: "Check which Tokyo train lines are running normally, delayed, or suspended with ODPT updates." },
    },
  },
  ja: {
    openGraphLocale: "ja_JP",
    languageTag: "ja",
    pages: {
      home: { title: "東京の公共交通", description: "ODPTのオープンデータで東京の鉄道路線、バス路線、運行状況を検索できます。" },
      map: { title: "東京の交通マップ", description: "東京の駅、バス停、シェアサイクル拠点をリアルタイムの位置情報とともに確認できます。" },
      trainStatus: { title: "東京の鉄道運行状況", description: "ODPTの情報で東京の鉄道路線の平常運転、遅延、運休を確認できます。" },
    },
  },
  "zh-CN": {
    openGraphLocale: "zh_CN",
    languageTag: "zh-CN",
    pages: {
      home: { title: "东京公共交通", description: "使用 ODPT 开放数据查询东京列车、公交线路及运行状态。" },
      map: { title: "东京交通地图", description: "通过实时位置数据查看东京车站、公交站和共享单车站点。" },
      trainStatus: { title: "东京列车运行状态", description: "通过 ODPT 更新查看东京线路的正常运行、延误或暂停状态。" },
    },
  },
  ko: {
    openGraphLocale: "ko_KR",
    languageTag: "ko",
    pages: {
      home: { title: "도쿄 대중교통", description: "ODPT 오픈 데이터로 도쿄의 열차와 버스 노선 및 운행 상태를 확인하세요." },
      map: { title: "도쿄 교통 지도", description: "실시간 위치 데이터로 도쿄의 역, 버스 정류장, 공유 자전거 거점을 확인하세요." },
      trainStatus: { title: "도쿄 열차 운행 상태", description: "ODPT 업데이트로 도쿄 노선의 정상 운행, 지연, 운휴 상태를 확인하세요." },
    },
  },
  "pt-BR": {
    openGraphLocale: "pt_BR",
    languageTag: "pt-BR",
    pages: {
      home: { title: "Transporte público de Tóquio", description: "Consulte linhas de trem, ônibus e status operacional em Tóquio com dados abertos do ODPT." },
      map: { title: "Mapa de transporte de Tóquio", description: "Veja estações de trem, pontos de ônibus e bicicletas compartilhadas em Tóquio com localização em tempo real." },
      trainStatus: { title: "Status dos trens de Tóquio", description: "Acompanhe linhas de trem normais, atrasadas ou suspensas em Tóquio com atualizações do ODPT." },
    },
  },
  fr: {
    openGraphLocale: "fr_FR",
    languageTag: "fr",
    pages: {
      home: { title: "Transports publics de Tokyo", description: "Consultez les lignes de train, de bus et leur état à Tokyo grâce aux données ouvertes ODPT." },
      map: { title: "Carte des transports de Tokyo", description: "Explorez les gares, arrêts de bus et stations de vélos en libre-service de Tokyo avec leur position en temps réel." },
      trainStatus: { title: "État des trains à Tokyo", description: "Suivez les lignes de train normales, retardées ou suspendues à Tokyo grâce aux mises à jour ODPT." },
    },
  },
}

export function getSeoPageKey(pathname: string): SeoPageKey {
  const path = pathname.replace(/\/+$/, "") || "/"
  if (path === "/map") return "map"
  if (path === "/train-status") return "trainStatus"
  return "home"
}

export function getLocalizedSeo(locale: Locale, pathname: string) {
  const content = seoCopy[locale]
  return {
    ...content.pages[getSeoPageKey(pathname)],
    openGraphLocale: content.openGraphLocale,
    languageTag: content.languageTag,
  }
}
"use client"

import { createContext, useContext, useEffect, useSyncExternalStore } from "react"
import { usePathname } from "next/navigation"
import { LOCALE_COOKIE_KEY, brandSlogans, locales, type Locale } from "@/lib/seo-copy"
import { getLocalizedSeo } from "@/lib/seo-copy"

export { locales }
export type { Locale }

const localeNames: Record<Locale, string> = {
  vi: "Tiếng Việt",
  en: "English",
  ja: "日本語",
  "zh-CN": "简体中文",
  ko: "한국어",
  "pt-BR": "Português (Brasil)",
  fr: "Français",
}

const vi = {
  localeName: "Tiếng Việt",
  headerSubtitle: "Trợ lý AI thông minh tra cứu lịch trình và giao thông công cộng khu vực Tokyo",
  connected: "Đã kết nối",
  connecting: "Đang kết nối",
  offline: "Ngoại tuyến",
  lightTheme: "Chuyển sang giao diện sáng",
  darkTheme: "Chuyển sang giao diện tối",
  language: "Ngôn ngữ",
  workspace: "Không gian làm việc",
  aiSearch: "Tra cứu AI",
  trainStatus: "Trạng thái tàu",
  autoRefresh: "Dữ liệu tự động làm mới mỗi 30 giây",
  assistantTitle: "Trợ lý hành trình AI",
  assistantSubtitle: "Nhật Bản · Phản hồi dựa trên dữ liệu thời gian thực",
  welcomeTitle: "Xin chào, tôi có thể giúp gì cho hành trình của bạn?",
  welcomeDescription: "Trợ lý AI tích hợp dữ liệu giao thông công cộng Nhật Bản theo thời gian thực.",
  voiceSearch: "Tìm kiếm bằng giọng nói",
  searchPlaceholder: "Nhập yêu cầu tra cứu tuyến đường...",
  nextQuestionPlaceholder: "Nhập câu hỏi tiếp theo...",
  searchLabel: "Nhập yêu cầu tra cứu",
  sendMessage: "Gửi tin nhắn",
  replying: "Gemini đang tổng hợp dữ liệu...",
  suggestions: ["Từ Shinjuku đến Yokohama đi thế nào?", "Tuyến Yamanote hiện có bị chậm không?", "Cách đổi tàu đi sân bay Narita", "Tra cứu lịch trình tàu đêm nay tại Tokyo"],
  capabilities: [
    ["Tàu điện & Tàu ngầm", "Tra cứu lộ trình JR, Meitetsu, Subway."],
    ["Xe buýt đô thị", "Cập nhật các tuyến buýt trung tâm."],
    ["Phà & Đường thủy", "Thông tin di chuyển vịnh và đảo."],
    ["Dữ liệu thời gian thực", "Cảnh báo sự cố, chậm trễ ODPT."],
  ],
  statusEyebrow: "Bảng tin ODPT trực tiếp",
  statusTitle: "Trạng thái vận hành thời gian thực",
  statusDescription: "Tự động cập nhật hoạt động và sự cố trên các tuyến tàu",
  normalSummary: (normal: number, total: number) => `${normal}/${total} tuyến hoạt động bình thường`,
  normal: "Bình thường",
  delayed: "Chậm trễ",
  updated: "Cập nhật",
  statusFooter: "Dữ liệu vận hành thời gian thực được đồng bộ trực tiếp từ hệ thống ODPT Nhật Bản.",
  transitError: "Không thể cập nhật dữ liệu ODPT.",
  geminiError: "Gemini không thể trả lời.",
  connectionError: "Không thể kết nối tới trợ lý Gemini. Vui lòng thử lại.",
  justNow: "vừa xong",
  atTime: (time: string) => `lúc ${time}`,
  unknownLine: "Tuyến chưa xác định",
  unknownOperator: "Nhà vận hành ODPT",
  noDetails: "ODPT chưa cung cấp ghi chú chi tiết.",
  seedNotes: ["Các chuyến đang vận hành đúng lịch trình.", "Chậm khoảng 10 phút do kiểm tra tín hiệu tại Kariya.", "Các chuyến đang vận hành đúng lịch trình."],
  seedTimes: ["1 phút trước", "2 phút trước", "4 phút trước"],
}

export type Messages = typeof vi

const dictionaries: Record<Locale, Messages> = {
  vi,
  en: {
    ...vi, localeName: "English", headerSubtitle: "Smart AI Assistant for Tokyo Public Transit and Timetable Lookup", connected: "Connected", connecting: "Connecting", offline: "Offline", lightTheme: "Switch to light theme", darkTheme: "Switch to dark theme", language: "Language", workspace: "Workspace", aiSearch: "AI search", trainStatus: "Train status", autoRefresh: "Data refreshes automatically every 30 seconds", assistantTitle: "AI journey assistant", assistantSubtitle: "Japan · Responses based on real-time data", welcomeTitle: "Hello, how can I help with your journey?", welcomeDescription: "An AI assistant with real-time Japanese public transit data.", voiceSearch: "Voice search", searchPlaceholder: "Enter a route query...", nextQuestionPlaceholder: "Ask a follow-up question...", searchLabel: "Enter a transit query", sendMessage: "Send message", replying: "Gemini is compiling the data...", suggestions: ["How do I get from Shinjuku to Yokohama?", "Is the Yamanote Line delayed?", "How do I transfer for Narita Airport?", "Find tonight's train schedule in Tokyo"], capabilities: [["Rail & Subway", "Search JR, Meitetsu, and subway routes."], ["City buses", "Updates for central bus routes."], ["Ferries & Waterways", "Travel information for bays and islands."], ["Real-time data", "ODPT disruption and delay alerts."]], statusEyebrow: "ODPT Live Board", statusTitle: "Real-time service status", statusDescription: "Automatic updates on train operations and disruptions", normalSummary: (normal, total) => `${normal}/${total} lines operating normally`, normal: "Normal", delayed: "Delayed", updated: "Updated", statusFooter: "Real-time service data is synchronized directly from Japan's ODPT system.", transitError: "Unable to update ODPT data.", geminiError: "Gemini could not respond.", connectionError: "Unable to connect to the Gemini assistant. Please try again.", justNow: "just now", atTime: (time) => `at ${time}`, unknownLine: "Unknown line", unknownOperator: "ODPT operator", noDetails: "No detailed note is available from ODPT.", seedNotes: ["Services are operating on schedule.", "About 10 minutes late due to a signal inspection at Kariya.", "Services are operating on schedule."], seedTimes: ["1 minute ago", "2 minutes ago", "4 minutes ago"],
  },
  ja: {
    ...vi, localeName: "日本語", headerSubtitle: "東京エリアの公共交通・時刻表検索AIアシスタント", connected: "接続済み", connecting: "接続中", offline: "オフライン", lightTheme: "ライトモードに切り替え", darkTheme: "ダークモードに切り替え", language: "言語", workspace: "ワークスペース", aiSearch: "AI検索", trainStatus: "運行状況", autoRefresh: "データは30秒ごとに自動更新されます", assistantTitle: "AI旅程アシスタント", assistantSubtitle: "日本・リアルタイムデータに基づく回答", welcomeTitle: "こんにちは。移動のお手伝いをします。", welcomeDescription: "日本の公共交通リアルタイムデータを活用するAIアシスタントです。", voiceSearch: "音声検索", searchPlaceholder: "経路を入力してください...", nextQuestionPlaceholder: "続けて質問してください...", searchLabel: "交通情報を検索", sendMessage: "送信", replying: "Geminiがデータを整理しています...", suggestions: ["新宿から横浜への行き方は？", "山手線に遅れはありますか？", "成田空港への乗り換え方法", "今夜の東京の時刻表を調べる"], capabilities: [["鉄道・地下鉄", "JR、名鉄、地下鉄の経路検索。"], ["路線バス", "都心のバス路線を更新。"], ["フェリー・水上交通", "湾岸・島への移動情報。"], ["リアルタイムデータ", "ODPTの障害・遅延情報。"]], statusEyebrow: "ODPT運行情報", statusTitle: "リアルタイム運行状況", statusDescription: "各路線の運行状況と障害を自動更新", normalSummary: (normal, total) => `${total}路線中${normal}路線が平常運転`, normal: "平常運転", delayed: "遅延", updated: "更新", statusFooter: "リアルタイム運行データは日本のODPTシステムから直接同期されています。", transitError: "ODPTデータを更新できません。", geminiError: "Geminiから回答を取得できませんでした。", connectionError: "Geminiアシスタントに接続できません。もう一度お試しください。", justNow: "たった今", atTime: (time) => `${time}`, unknownLine: "不明な路線", unknownOperator: "ODPT事業者", noDetails: "ODPTから詳細情報は提供されていません。", seedNotes: ["平常どおり運行しています。", "刈谷駅での信号確認のため約10分遅れています。", "平常どおり運行しています。"], seedTimes: ["1分前", "2分前", "4分前"],
  },
  "zh-CN": {
    ...vi, localeName: "简体中文", headerSubtitle: "东京地区公共交通与时刻表智能AI助手", connected: "已连接", connecting: "连接中", offline: "离线", lightTheme: "切换到浅色模式", darkTheme: "切换到深色模式", language: "语言", workspace: "工作区", aiSearch: "AI 查询", trainStatus: "列车状态", autoRefresh: "数据每30秒自动刷新", assistantTitle: "AI 行程助手", assistantSubtitle: "日本 · 基于实时数据回复", welcomeTitle: "您好，我能为您的行程做些什么？", welcomeDescription: "集成日本公共交通实时数据的 AI 助手。", voiceSearch: "语音搜索", searchPlaceholder: "输入路线查询...", nextQuestionPlaceholder: "输入后续问题...", searchLabel: "输入交通查询", sendMessage: "发送消息", replying: "Gemini 正在整理数据...", suggestions: ["如何从新宿前往横滨？", "山手线目前晚点吗？", "如何换乘前往成田机场？", "查询今晚东京的列车时刻"], capabilities: [["铁路与地铁", "查询 JR、名铁和地铁路线。"], ["城市公交", "更新市中心公交线路。"], ["渡轮与水运", "提供海湾和岛屿出行信息。"], ["实时数据", "ODPT 故障和晚点提醒。"]], statusEyebrow: "ODPT 实时看板", statusTitle: "实时运行状态", statusDescription: "自动更新各列车线路的运行与故障信息", normalSummary: (normal, total) => `${normal}/${total} 条线路正常运行`, normal: "正常", delayed: "晚点", updated: "更新于", statusFooter: "实时运行数据直接同步自日本 ODPT 系统。", transitError: "无法更新 ODPT 数据。", geminiError: "Gemini 无法回复。", connectionError: "无法连接 Gemini 助手，请重试。", justNow: "刚刚", atTime: (time) => `${time}`, unknownLine: "未知线路", unknownOperator: "ODPT 运营商", noDetails: "ODPT 暂未提供详细说明。", seedNotes: ["列车正点运行。", "因刈谷站信号检查，晚点约10分钟。", "列车正点运行。"], seedTimes: ["1分钟前", "2分钟前", "4分钟前"],
  },
  ko: {
    ...vi, localeName: "한국어", headerSubtitle: "도쿄 지역 대중교통 및 시간표 검색을 위한 스마트 AI 어시스턴트", connected: "연결됨", connecting: "연결 중", offline: "오프라인", lightTheme: "라이트 모드로 전환", darkTheme: "다크 모드로 전환", language: "언어", workspace: "작업 공간", aiSearch: "AI 검색", trainStatus: "열차 상태", autoRefresh: "데이터는 30초마다 자동 새로고침됩니다", assistantTitle: "AI 여정 도우미", assistantSubtitle: "일본 · 실시간 데이터 기반 응답", welcomeTitle: "안녕하세요. 여정을 어떻게 도와드릴까요?", welcomeDescription: "일본 대중교통 실시간 데이터를 활용하는 AI 도우미입니다.", voiceSearch: "음성 검색", searchPlaceholder: "경로를 입력하세요...", nextQuestionPlaceholder: "다음 질문을 입력하세요...", searchLabel: "교통 검색어 입력", sendMessage: "메시지 보내기", replying: "Gemini가 데이터를 정리하고 있습니다...", suggestions: ["신주쿠에서 요코하마까지 어떻게 가나요?", "야마노테선이 지연 중인가요?", "나리타 공항 환승 방법", "오늘 밤 도쿄 열차 시간표 검색"], capabilities: [["철도 및 지하철", "JR, 메이테츠, 지하철 경로 검색."], ["시내버스", "도심 버스 노선 업데이트."], ["페리 및 수상 교통", "만과 섬 이동 정보."], ["실시간 데이터", "ODPT 장애 및 지연 알림."]], statusEyebrow: "ODPT 실시간 현황", statusTitle: "실시간 운행 상태", statusDescription: "열차 노선 운행 및 장애 자동 업데이트", normalSummary: (normal, total) => `${total}개 노선 중 ${normal}개 정상 운행`, normal: "정상", delayed: "지연", updated: "업데이트", statusFooter: "실시간 운행 데이터는 일본 ODPT 시스템에서 직접 동기화됩니다.", transitError: "ODPT 데이터를 업데이트할 수 없습니다.", geminiError: "Gemini가 응답하지 못했습니다.", connectionError: "Gemini 도우미에 연결할 수 없습니다. 다시 시도해 주세요.", justNow: "방금", atTime: (time) => `${time}`, unknownLine: "알 수 없는 노선", unknownOperator: "ODPT 운영사", noDetails: "ODPT에서 상세 정보를 제공하지 않았습니다.", seedNotes: ["열차가 정상 운행 중입니다.", "가리야역 신호 점검으로 약 10분 지연 중입니다.", "열차가 정상 운행 중입니다."], seedTimes: ["1분 전", "2분 전", "4분 전"],
  },
  "pt-BR": {
    ...vi, localeName: "Português (Brasil)", headerSubtitle: "Assistente de IA inteligente para consulta de transporte público e horários na região de Tóquio", connected: "Conectado", connecting: "Conectando", offline: "Offline", lightTheme: "Mudar para o tema claro", darkTheme: "Mudar para o tema escuro", language: "Idioma", workspace: "Área de trabalho", aiSearch: "Busca com IA", trainStatus: "Status dos trens", autoRefresh: "Os dados são atualizados automaticamente a cada 30 segundos", assistantTitle: "Assistente de viagem com IA", assistantSubtitle: "Japão · Respostas baseadas em dados em tempo real", welcomeTitle: "Olá, como posso ajudar na sua viagem?", welcomeDescription: "Assistente de IA com dados em tempo real do transporte público japonês.", voiceSearch: "Busca por voz", searchPlaceholder: "Digite uma consulta de rota...", nextQuestionPlaceholder: "Digite a próxima pergunta...", searchLabel: "Digite uma consulta de transporte", sendMessage: "Enviar mensagem", replying: "O Gemini está compilando os dados...", suggestions: ["Como ir de Shinjuku a Yokohama?", "A Linha Yamanote está atrasada?", "Como fazer baldeação para o Aeroporto de Narita?", "Consultar os horários de trem em Tóquio hoje à noite"], capabilities: [["Trens e metrô", "Consulte rotas da JR, Meitetsu e metrô."], ["Ônibus urbanos", "Atualizações das linhas de ônibus centrais."], ["Balsas e hidrovias", "Informações para baías e ilhas."], ["Dados em tempo real", "Alertas de interrupções e atrasos do ODPT."]], statusEyebrow: "Painel ODPT ao vivo", statusTitle: "Status operacional em tempo real", statusDescription: "Atualizações automáticas de operações e interrupções", normalSummary: (normal, total) => `${normal}/${total} linhas operando normalmente`, normal: "Normal", delayed: "Atrasado", updated: "Atualizado", statusFooter: "Os dados operacionais são sincronizados diretamente do sistema ODPT do Japão.", transitError: "Não foi possível atualizar os dados do ODPT.", geminiError: "O Gemini não conseguiu responder.", connectionError: "Não foi possível conectar ao assistente Gemini. Tente novamente.", justNow: "agora", atTime: (time) => `às ${time}`, unknownLine: "Linha desconhecida", unknownOperator: "Operadora ODPT", noDetails: "O ODPT não forneceu detalhes.", seedNotes: ["Os serviços estão operando normalmente.", "Atraso de cerca de 10 minutos devido a uma inspeção de sinal em Kariya.", "Os serviços estão operando normalmente."], seedTimes: ["há 1 minuto", "há 2 minutos", "há 4 minutos"],
  },
  fr: {
    ...vi, localeName: "Français", headerSubtitle: "Assistant IA intelligent pour la recherche de transports en commun et d'horaires dans la région de Tokyo", connected: "Connecté", connecting: "Connexion", offline: "Hors ligne", lightTheme: "Passer au thème clair", darkTheme: "Passer au thème sombre", language: "Langue", workspace: "Espace de travail", aiSearch: "Recherche IA", trainStatus: "État des trains", autoRefresh: "Les données sont actualisées automatiquement toutes les 30 secondes", assistantTitle: "Assistant de voyage IA", assistantSubtitle: "Japon · Réponses basées sur les données en temps réel", welcomeTitle: "Bonjour, comment puis-je vous aider dans votre voyage ?", welcomeDescription: "Assistant IA intégrant les données en temps réel des transports publics japonais.", voiceSearch: "Recherche vocale", searchPlaceholder: "Saisissez une recherche d'itinéraire...", nextQuestionPlaceholder: "Posez une autre question...", searchLabel: "Saisissez une recherche de transport", sendMessage: "Envoyer le message", replying: "Gemini compile les données...", suggestions: ["Comment aller de Shinjuku à Yokohama ?", "La ligne Yamanote est-elle retardée ?", "Comment prendre une correspondance pour Narita ?", "Voir les horaires des trains à Tokyo ce soir"], capabilities: [["Train et métro", "Recherchez les itinéraires JR, Meitetsu et métro."], ["Bus urbains", "Mises à jour des lignes de bus centrales."], ["Ferries et voies navigables", "Informations pour les baies et les îles."], ["Données en temps réel", "Alertes ODPT de perturbation et de retard."]], statusEyebrow: "Tableau ODPT en direct", statusTitle: "État du trafic en temps réel", statusDescription: "Mise à jour automatique du trafic et des incidents", normalSummary: (normal, total) => `${normal}/${total} lignes fonctionnent normalement`, normal: "Normal", delayed: "Retardé", updated: "Mis à jour", statusFooter: "Les données de trafic sont synchronisées directement depuis le système ODPT japonais.", transitError: "Impossible de mettre à jour les données ODPT.", geminiError: "Gemini n'a pas pu répondre.", connectionError: "Impossible de joindre l'assistant Gemini. Veuillez réessayer.", justNow: "à l'instant", atTime: (time) => `à ${time}`, unknownLine: "Ligne inconnue", unknownOperator: "Opérateur ODPT", noDetails: "Aucun détail n'est fourni par ODPT.", seedNotes: ["Les services fonctionnent normalement.", "Environ 10 minutes de retard en raison d'une inspection de signal à Kariya.", "Les services fonctionnent normalement."], seedTimes: ["il y a 1 minute", "il y a 2 minutes", "il y a 4 minutes"],
  },
}

const storageKey = "transit-locale"
const explicitLocaleKey = "transit-language-explicit"
const defaultLocale: Locale = "ja"
const listeners = new Set<() => void>()

function isLocale(value: string | null): value is Locale {
  return locales.some((locale) => locale === value)
}

function getLocaleSnapshot(): Locale {
  if (typeof window === "undefined") return defaultLocale
  if (window.localStorage.getItem(explicitLocaleKey) === "1") {
    const savedLocale = window.localStorage.getItem(storageKey)
    if (isLocale(savedLocale)) return savedLocale
  }
  return defaultLocale
}

function subscribeLocale(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function persistLocale(locale: Locale) {
  window.localStorage.setItem(storageKey, locale)
  const secure = window.location.protocol === "https:" ? "; Secure" : ""
  document.cookie = `${LOCALE_COOKIE_KEY}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
}

function setStoredLocale(locale: Locale) {
  window.localStorage.setItem(explicitLocaleKey, "1")
  const secure = window.location.protocol === "https:" ? "; Secure" : ""
  document.cookie = `${explicitLocaleKey}=1; Path=/; Max-Age=31536000; SameSite=Lax${secure}`
  persistLocale(locale)
  listeners.forEach((listener) => listener())
}

function getExplicitLocaleSnapshot() { return window.localStorage.getItem("transit-language-explicit") === "1" }

type I18nContextValue = {
  locale: Locale
  localeNames: Record<Locale, string>
  setLocale: (locale: Locale) => void
  explicitLocale: boolean
  t: Messages
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children, initialLocale = defaultLocale }: { children: React.ReactNode; initialLocale?: Locale }) {
  const locale = useSyncExternalStore(subscribeLocale, getLocaleSnapshot, () => initialLocale)
  const explicitLocale = useSyncExternalStore(subscribeLocale, getExplicitLocaleSnapshot, () => false)
  const pathname = usePathname()
  const messages = { ...dictionaries[locale], headerSubtitle: brandSlogans[locale] }

  useEffect(() => {
    document.documentElement.lang = locale
    persistLocale(locale)
  }, [locale])

  useEffect(() => {
    const pageSeo = getLocalizedSeo(locale, pathname || "/")
    const pageTitle = `${pageSeo.title} | MichiFlow`
    document.title = pageTitle

    const setMetaContent = (selector: string, content: string) => {
      document.querySelector<HTMLMetaElement>(selector)?.setAttribute("content", content)
    }

    setMetaContent('meta[name="description"]', pageSeo.description)
    setMetaContent('meta[property="og:title"]', pageTitle)
    setMetaContent('meta[property="og:description"]', pageSeo.description)
    setMetaContent('meta[property="og:locale"]', pageSeo.openGraphLocale)
    setMetaContent('meta[name="twitter:title"]', pageTitle)
    setMetaContent('meta[name="twitter:description"]', pageSeo.description)

    const structuredDataElement = document.querySelector('script[type="application/ld+json"]')
    if (structuredDataElement) {
      const homeSeo = getLocalizedSeo(locale, "/")
      const structuredData = JSON.parse(structuredDataElement.textContent || "{}") as Record<string, unknown>
      structuredData.description = homeSeo.description
      structuredData.inLanguage = homeSeo.languageTag
      structuredDataElement.textContent = JSON.stringify(structuredData).replace(/</g, "\\u003c")
    }
  }, [locale, pathname])

  return (
    <I18nContext.Provider value={{ locale, localeNames, setLocale: setStoredLocale, explicitLocale, t: messages }}>
      {children}
    </I18nContext.Provider>
  )
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) throw new Error("useI18n must be used within I18nProvider")
  return context
}
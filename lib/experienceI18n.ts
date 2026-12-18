import type { Locale } from "@/lib/i18n"

export type ExperienceCopy = {
  touristMode: string
  easyMobilityMode: string
  steps: string
  walkStep: (from: string, to: string) => string
  rideStep: (from: string, mode: string, route: string, to: string) => string
  timesStep: (departure: string, arrival: string) => string
  speak: string
  voiceUnavailable: string
}

const copy: Record<Locale, ExperienceCopy> = {
  vi: { touristMode: "Chế độ du lịch", easyMobilityMode: "Di chuyển đơn giản", steps: "Các bước di chuyển", walkStep: (from, to) => `Đi bộ từ ${from} đến ${to}.`, rideStep: (from, mode, route, to) => `Từ ${from}, đi ${mode}${route ? ` ${route}` : ""} đến ${to}.`, timesStep: (departure, arrival) => `Khởi hành: ${departure} · Đến nơi: ${arrival}`, speak: "Đọc hướng dẫn", voiceUnavailable: "Trình duyệt không hỗ trợ đọc văn bản." },
  en: { touristMode: "Tourist Mode", easyMobilityMode: "Easy Mobility Mode", steps: "Travel steps", walkStep: (from, to) => `Walk from ${from} to ${to}.`, rideStep: (from, mode, route, to) => `At ${from}, take ${mode}${route ? ` ${route}` : ""} to ${to}.`, timesStep: (departure, arrival) => `Depart: ${departure} · Arrive: ${arrival}`, speak: "Read guidance aloud", voiceUnavailable: "Text-to-speech is not available in this browser." },
  ja: { touristMode: "旅行者モード", easyMobilityMode: "かんたん移動モード", steps: "移動の手順", walkStep: (from, to) => `${from}から${to}まで歩きます。`, rideStep: (from, mode, route, to) => `${from}から${mode}${route ? `（${route}）` : ""}に乗り、${to}で降ります。`, timesStep: (departure, arrival) => `出発: ${departure} · 到着: ${arrival}`, speak: "案内を読み上げる", voiceUnavailable: "このブラウザーでは読み上げを利用できません。" },
  "zh-CN": { touristMode: "游客模式", easyMobilityMode: "轻松出行模式", steps: "出行步骤", walkStep: (from, to) => `从${from}步行至${to}。`, rideStep: (from, mode, route, to) => `从${from}乘坐${mode}${route ? `（${route}）` : ""}，在${to}下车。`, timesStep: (departure, arrival) => `出发：${departure} · 到达：${arrival}`, speak: "朗读指引", voiceUnavailable: "此浏览器不支持语音朗读。" },
  ko: { touristMode: "여행자 모드", easyMobilityMode: "쉬운 이동 모드", steps: "이동 순서", walkStep: (from, to) => `${from}에서 ${to}(으)로 걸어가세요.`, rideStep: (from, mode, route, to) => `${from}에서 ${mode}${route ? ` ${route}` : ""}을(를) 타고 ${to}에서 내리세요.`, timesStep: (departure, arrival) => `출발: ${departure} · 도착: ${arrival}`, speak: "안내 음성으로 듣기", voiceUnavailable: "이 브라우저에서는 음성 읽기를 사용할 수 없습니다." },
  "pt-BR": { touristMode: "Modo turista", easyMobilityMode: "Modo de mobilidade fácil", steps: "Etapas do trajeto", walkStep: (from, to) => `Caminhe de ${from} até ${to}.`, rideStep: (from, mode, route, to) => `Em ${from}, pegue ${mode}${route ? ` ${route}` : ""} até ${to}.`, timesStep: (departure, arrival) => `Saída: ${departure} · Chegada: ${arrival}`, speak: "Ouvir instruções", voiceUnavailable: "A leitura em voz alta não está disponível neste navegador." },
  fr: { touristMode: "Mode touriste", easyMobilityMode: "Mode mobilité facile", steps: "Étapes du trajet", walkStep: (from, to) => `Marchez de ${from} à ${to}.`, rideStep: (from, mode, route, to) => `À ${from}, prenez ${mode}${route ? ` ${route}` : ""} jusqu’à ${to}.`, timesStep: (departure, arrival) => `Départ : ${departure} · Arrivée : ${arrival}`, speak: "Lire les instructions à voix haute", voiceUnavailable: "La lecture vocale n’est pas disponible dans ce navigateur." },
}

export function useExperienceCopy(locale: Locale) {
  return copy[locale]
}
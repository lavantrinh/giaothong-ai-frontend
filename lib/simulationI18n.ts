import type { Locale } from "@/lib/i18n"

export type SimulationType = "line" | "miss_train" | "station" | "avoid_bus" | "minimize_walking"

export type SimulationCopy = {
  action: string
  title: string
  scenario: string
  simulate: string
  running: string
  currentRoute: string
  simulatedAlternative: string
  noAlternatives: string
  baseUnavailable: string
  realtimeUnchanged: string
  affectedModes: string
  duration: string
  transfers: string
  walking: string
  realtimeStatus: string
  simulationTimestamp: string
  dataTimestamp: string
  targetLine: string
  targetStation: string
  selectTarget: string
  unavailable: string
  simulationError: string
  scenarios: Record<SimulationType, string>
  labelForScenario: (type: SimulationType, target?: string) => string
}

const copies: Record<Locale, Omit<SimulationCopy, "simulationTimestamp">> = {
  vi: {
    action: "Mô phỏng tình huống", title: "So sánh hành trình mô phỏng", scenario: "Tình huống", simulate: "Chạy mô phỏng", running: "Đang mô phỏng…", currentRoute: "Tuyến hiện tại", simulatedAlternative: "Phương án mô phỏng", noAlternatives: "Không tìm thấy phương án thay thế trong dữ liệu hiện có.", baseUnavailable: "Tuyến gốc không còn trong dữ liệu hiện tại.", realtimeUnchanged: "Đây chỉ là mô phỏng. Dữ liệu và trạng thái thời gian thực không bị thay đổi.", affectedModes: "Phương thức bị ảnh hưởng", duration: "Thời gian", transfers: "Lần chuyển tuyến", walking: "Đi bộ", realtimeStatus: "Trạng thái thời gian thực", dataTimestamp: "Dữ liệu cập nhật", targetLine: "Tuyến đường sắt", targetStation: "Nhà ga", selectTarget: "Chọn mục tiêu", unavailable: "không khả dụng", simulationError: "Không thể chạy mô phỏng. Hãy thử lại.", scenarios: { line: "Tuyến đường sắt ngừng hoạt động", miss_train: "Lỡ chuyến tàu này", station: "Nhà ga không khả dụng", avoid_bus: "Tránh xe buýt", minimize_walking: "Giảm quãng đường đi bộ" }, labelForScenario: (type, target) => type === "line" ? `Mô phỏng: ${target || "Tuyến đường sắt"} không khả dụng` : type === "station" ? `Mô phỏng: ${target || "Nhà ga"} không khả dụng` : `Mô phỏng: ${copies.vi.scenarios[type].toLowerCase()}`,
  },
  en: {
    action: "What-if simulation", title: "Simulated route comparison", scenario: "Scenario", simulate: "Run simulation", running: "Simulating…", currentRoute: "Current route", simulatedAlternative: "Simulated alternative", noAlternatives: "No alternative was found in currently available data.", baseUnavailable: "The base route is no longer in current data.", realtimeUnchanged: "This is a simulation only. Realtime data and status have not been changed.", affectedModes: "Affected modes", duration: "Duration", transfers: "Transfers", walking: "Walking", realtimeStatus: "Realtime status", dataTimestamp: "Data timestamp", targetLine: "Railway line", targetStation: "Station", selectTarget: "Choose a target", unavailable: "unavailable", simulationError: "The simulation could not be run. Please try again.", scenarios: { line: "Railway line stops", miss_train: "Miss this train", station: "Station unavailable", avoid_bus: "Avoid buses", minimize_walking: "Minimize walking" }, labelForScenario: (type, target) => type === "line" ? `Simulation: ${target || "Railway line"} unavailable` : type === "station" ? `Simulation: ${target || "Station"} unavailable` : `Simulation: ${copies.en.scenarios[type].toLowerCase()}`,
  },
  ja: {
    action: "もしもの経路をシミュレーション", title: "シミュレーション経路の比較", scenario: "シナリオ", simulate: "シミュレーションを実行", running: "シミュレーション中…", currentRoute: "現在の経路", simulatedAlternative: "シミュレーション結果", noAlternatives: "現在利用できるデータに代替経路はありません。", baseUnavailable: "現在のデータに元の経路がありません。", realtimeUnchanged: "これはシミュレーションです。リアルタイムデータや運行状況は変更されません。", affectedModes: "影響する交通手段", duration: "所要時間", transfers: "乗り換え", walking: "徒歩", realtimeStatus: "リアルタイム状況", dataTimestamp: "データ更新時刻", targetLine: "鉄道路線", targetStation: "駅", selectTarget: "対象を選択", unavailable: "利用不可", simulationError: "シミュレーションを実行できませんでした。もう一度お試しください。", scenarios: { line: "鉄道路線が運休", miss_train: "この列車に乗り遅れる", station: "駅が利用不可", avoid_bus: "バスを避ける", minimize_walking: "徒歩を減らす" }, labelForScenario: (type, target) => type === "line" ? `シミュレーション: ${target || "鉄道路線"}は利用不可` : type === "station" ? `シミュレーション: ${target || "駅"}は利用不可` : `シミュレーション: ${copies.ja.scenarios[type]}`,
  },
  "zh-CN": {
    action: "模拟假设情景", title: "模拟路线对比", scenario: "情景", simulate: "运行模拟", running: "正在模拟…", currentRoute: "当前路线", simulatedAlternative: "模拟替代路线", noAlternatives: "当前可用数据中未找到替代路线。", baseUnavailable: "当前数据中已没有基础路线。", realtimeUnchanged: "这只是模拟，不会更改实时数据或运行状态。", affectedModes: "受影响的交通方式", duration: "用时", transfers: "换乘", walking: "步行", realtimeStatus: "实时状态", dataTimestamp: "数据时间", targetLine: "铁路线路", targetStation: "车站", selectTarget: "选择目标", unavailable: "不可用", simulationError: "无法运行模拟，请重试。", scenarios: { line: "铁路线路停运", miss_train: "错过这班列车", station: "车站不可用", avoid_bus: "避开公交车", minimize_walking: "尽量减少步行" }, labelForScenario: (type, target) => type === "line" ? `模拟：${target || "铁路线路"}不可用` : type === "station" ? `模拟：${target || "车站"}不可用` : `模拟：${copies["zh-CN"].scenarios[type]}`,
  },
  ko: {
    action: "가정 시뮬레이션", title: "시뮬레이션 경로 비교", scenario: "상황", simulate: "시뮬레이션 실행", running: "시뮬레이션 중…", currentRoute: "현재 경로", simulatedAlternative: "시뮬레이션 대안", noAlternatives: "현재 이용 가능한 데이터에서 대체 경로를 찾지 못했습니다.", baseUnavailable: "현재 데이터에서 기준 경로를 찾을 수 없습니다.", realtimeUnchanged: "시뮬레이션 결과입니다. 실시간 데이터와 운행 상태는 변경되지 않았습니다.", affectedModes: "영향받는 교통수단", duration: "소요 시간", transfers: "환승", walking: "도보", realtimeStatus: "실시간 상태", dataTimestamp: "데이터 시각", targetLine: "철도 노선", targetStation: "역", selectTarget: "대상 선택", unavailable: "이용 불가", simulationError: "시뮬레이션을 실행할 수 없습니다. 다시 시도해 주세요.", scenarios: { line: "철도 노선 운행 중단", miss_train: "이 열차를 놓침", station: "역 이용 불가", avoid_bus: "버스 피하기", minimize_walking: "도보 최소화" }, labelForScenario: (type, target) => type === "line" ? `시뮬레이션: ${target || "철도 노선"} 이용 불가` : type === "station" ? `시뮬레이션: ${target || "역"} 이용 불가` : `시뮬레이션: ${copies.ko.scenarios[type]}`,
  },
  "pt-BR": {
    action: "Simular cenário", title: "Comparação de rotas simuladas", scenario: "Cenário", simulate: "Executar simulação", running: "Simulando…", currentRoute: "Rota atual", simulatedAlternative: "Alternativa simulada", noAlternatives: "Nenhuma alternativa encontrada nos dados disponíveis no momento.", baseUnavailable: "A rota base não está mais nos dados atuais.", realtimeUnchanged: "Isto é apenas uma simulação. Os dados e o status em tempo real não foram alterados.", affectedModes: "Modos afetados", duration: "Duração", transfers: "Transferências", walking: "A pé", realtimeStatus: "Status em tempo real", dataTimestamp: "Horário dos dados", targetLine: "Linha ferroviária", targetStation: "Estação", selectTarget: "Escolha um alvo", unavailable: "indisponível", simulationError: "Não foi possível executar a simulação. Tente novamente.", scenarios: { line: "Linha ferroviária interrompida", miss_train: "Perder este trem", station: "Estação indisponível", avoid_bus: "Evitar ônibus", minimize_walking: "Minimizar caminhada" }, labelForScenario: (type, target) => type === "line" ? `Simulação: ${target || "Linha ferroviária"} indisponível` : type === "station" ? `Simulação: ${target || "Estação"} indisponível` : `Simulação: ${copies["pt-BR"].scenarios[type].toLowerCase()}`,
  },
  fr: {
    action: "Simuler un scénario", title: "Comparaison des itinéraires simulés", scenario: "Scénario", simulate: "Lancer la simulation", running: "Simulation…", currentRoute: "Itinéraire actuel", simulatedAlternative: "Alternative simulée", noAlternatives: "Aucune alternative trouvée dans les données actuellement disponibles.", baseUnavailable: "L’itinéraire de base n’est plus dans les données actuelles.", realtimeUnchanged: "Ceci est une simulation. Les données et l’état en temps réel n’ont pas été modifiés.", affectedModes: "Modes affectés", duration: "Durée", transfers: "Correspondances", walking: "Marche", realtimeStatus: "État en temps réel", dataTimestamp: "Horodatage des données", targetLine: "Ligne ferroviaire", targetStation: "Gare", selectTarget: "Choisir une cible", unavailable: "indisponible", simulationError: "Impossible d’exécuter la simulation. Veuillez réessayer.", scenarios: { line: "Ligne ferroviaire interrompue", miss_train: "Manquer ce train", station: "Gare indisponible", avoid_bus: "Éviter les bus", minimize_walking: "Réduire la marche" }, labelForScenario: (type, target) => type === "line" ? `Simulation : ${target || "Ligne ferroviaire"} indisponible` : type === "station" ? `Simulation : ${target || "Gare"} indisponible` : `Simulation : ${copies.fr.scenarios[type].toLowerCase()}`,
  },
}

const timestampLabels: Record<Locale, string> = {
  vi: "Mô phỏng lúc",
  en: "Simulation time",
  ja: "シミュレーション時刻",
  "zh-CN": "模拟时间",
  ko: "시뮬레이션 시각",
  "pt-BR": "Horário da simulação",
  fr: "Heure de la simulation",
}

export function useSimulationCopy(locale: Locale) {
  return { ...copies[locale], simulationTimestamp: timestampLabels[locale] }
}

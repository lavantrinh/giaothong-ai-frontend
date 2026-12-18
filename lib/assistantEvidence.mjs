import { normalizeRealtimeRecord, sourceFreshness, statusLabels, validTimestamp } from "./transportStatus.mjs"
import { routePointName } from "./routePresentation.mjs"
import { fareLines, fareLimitation, fareLookupNotice } from "./farePresentation.mjs"

const evidenceTimeZone = "Asia/Tokyo"
const routeReplyCopy = {
  vi: { duration: "Thời lượng", minuteShort: "phút", estimatedDuration: "ước tính theo giờ rời ga trong lịch tàu", fare: "Giá vé", fareUnavailable: "chưa có trong nguồn dữ liệu hiện được kết nối", transfers: "Số lần chuyển tàu" },
  en: { duration: "Duration", minuteShort: "min", estimatedDuration: "estimated from scheduled station departure times", fare: "Fare", fareUnavailable: "not available in the connected data sources", transfers: "Transfers" },
  ja: { duration: "所要時間", minuteShort: "分", estimatedDuration: "駅の発車時刻表からの推定", fare: "運賃", fareUnavailable: "接続中のデータソースでは確認できません", transfers: "乗り換え回数" },
  "zh-CN": { duration: "行程时间", minuteShort: "分钟", estimatedDuration: "根据车站时刻表估算", fare: "票价", fareUnavailable: "当前连接的数据来源未提供", transfers: "换乘次数" },
  ko: { duration: "소요 시간", minuteShort: "분", estimatedDuration: "역 출발 시각표를 바탕으로 한 예상", fare: "운임", fareUnavailable: "현재 연결된 데이터 출처에서 확인할 수 없음", transfers: "환승 횟수" },
  "pt-BR": { duration: "Duração", minuteShort: "min", estimatedDuration: "estimada com base nos horários de partida das estações", fare: "Tarifa", fareUnavailable: "não disponível nas fontes de dados conectadas", transfers: "Baldeações" },
  fr: { duration: "Durée", minuteShort: "min", estimatedDuration: "estimée d’après les horaires de départ des gares", fare: "Tarif", fareUnavailable: "indisponible dans les sources de données connectées", transfers: "Correspondances" },
}
const routeSummaryCopy = {
  vi: { title: "Phương án tham khảo", leg: "Chặng", departure: "Giờ khởi hành", arrival: "Giờ đến", missing: "chưa có trong nguồn", more: "Các lựa chọn khác có trong danh sách hành trình." },
  en: { title: "Example itinerary", leg: "Leg", departure: "Departure", arrival: "Arrival", missing: "not provided by the source", more: "Other options are available in the route list." },
  ja: { title: "参考経路", leg: "区間", departure: "出発時刻", arrival: "到着時刻", missing: "情報源に記載なし", more: "他の候補は経路一覧をご確認ください。" },
  "zh-CN": { title: "参考行程", leg: "路段", departure: "出发时间", arrival: "到达时间", missing: "来源未提供", more: "其他选项请查看行程列表。" },
  ko: { title: "참고 경로", leg: "구간", departure: "출발 시각", arrival: "도착 시각", missing: "출처에 제공되지 않음", more: "다른 선택지는 경로 목록에서 확인하세요." },
  "pt-BR": { title: "Trajeto de referência", leg: "Trecho", departure: "Partida", arrival: "Chegada", missing: "não informado pela fonte", more: "Outras opções estão na lista de trajetos." },
  fr: { title: "Itinéraire indicatif", leg: "Étape", departure: "Départ", arrival: "Arrivée", missing: "non fourni par la source", more: "Les autres options figurent dans la liste des trajets." },
}
const selectedRouteMissingCopy = {
  vi: "Không còn tìm thấy hành trình đã chọn trong dữ liệu hiện tại. Hãy tìm lại hành trình trước khi tra giá vé.",
  en: "The selected itinerary is no longer in the current results. Search again before checking its fare.",
  ja: "選択した経路が現在の検索結果にありません。運賃を調べる前に再検索してください。",
  "zh-CN": "当前结果中已找不到所选行程，请重新搜索后再查询票价。",
  ko: "선택한 경로를 현재 결과에서 찾을 수 없습니다. 운임을 조회하기 전에 다시 검색해 주세요.",
  "pt-BR": "O trajeto selecionado não está mais nos resultados atuais. Pesquise novamente antes de consultar a tarifa.",
  fr: "L’itinéraire sélectionné ne figure plus dans les résultats actuels. Relancez la recherche avant de consulter le tarif.",
}
const selectedRouteUnavailableCopy = {
  vi: "Chưa thể kiểm tra lại hành trình đã chọn vì nguồn tìm đường không khả dụng. Vui lòng thử lại.",
  en: "The selected itinerary cannot be checked because a route source is unavailable. Please try again.",
  ja: "経路情報源に接続できないため、選択した経路を再確認できません。再度お試しください。",
  "zh-CN": "由于路线数据源不可用，无法重新核实所选行程。请重试。",
  ko: "경로 정보 출처를 사용할 수 없어 선택한 경로를 다시 확인할 수 없습니다. 다시 시도해 주세요.",
  "pt-BR": "Não é possível verificar o trajeto selecionado porque uma fonte está indisponível. Tente novamente.",
  fr: "L’itinéraire sélectionné ne peut pas être vérifié car une source est indisponible. Réessayez.",
}
const fareComparisonCopy = {
  vi: "Chưa thể xác nhận phương án rẻ nhất vì thiếu giá hoặc quy tắc giá của một số hành trình.",
  en: "The cheapest option cannot be confirmed because some fares or fare rules are missing.",
  ja: "一部の運賃または運賃規則が不明なため、最安経路は確認できません。",
  "zh-CN": "部分票价或计价规则缺失，无法确认最便宜的行程。",
  ko: "일부 운임 또는 요금 규칙이 없어 가장 저렴한 경로를 확인할 수 없습니다.",
  "pt-BR": "Não é possível confirmar o trajeto mais barato porque faltam tarifas ou regras tarifárias.",
  fr: "L’itinéraire le moins cher ne peut pas être confirmé : certains tarifs ou règles tarifaires manquent.",
}
const ambiguousStationCopy = {
  vi: (names) => `Tên ga chưa đủ rõ: ${names}. Hãy nhập lại cả điểm đi và điểm đến với tên ga đầy đủ.`,
  en: (names) => `The station name is ambiguous: ${names}. Please provide both endpoints again using full station names.`,
  ja: (names) => `駅名を特定できません: ${names}。出発駅と到着駅を正式名称で再入力してください。`,
  "zh-CN": (names) => `车站名称不明确：${names}。请用完整站名重新输入出发站和到达站。`,
  ko: (names) => `역 이름이 명확하지 않습니다: ${names}. 출발역과 도착역의 전체 이름을 다시 입력해 주세요.`,
  "pt-BR": (names) => `O nome da estação é ambíguo: ${names}. Informe novamente a origem e o destino com nomes completos.`,
  fr: (names) => `Le nom de gare est ambigu : ${names}. Indiquez à nouveau le départ et l’arrivée avec leurs noms complets.`,
}
const railwayTimetableCopy = {
  vi: { stations: "Các ga", departures: "Giờ tàu sắp xuất phát tại", circular: "Tuyến vòng, không có ga đầu/cuối cố định; dùng ga đầu theo mã tuyến làm điểm tham chiếu.", scheduled: "Lịch tham khảo", weekday: "ngày thường", weekend: "cuối tuần/ngày lễ", inner: "vòng trong", outer: "vòng ngoài", noDepartures: "Không tìm thấy chuyến sắp xuất phát trong lịch nguồn." },
  en: { stations: "Stations", departures: "Upcoming scheduled departures at", circular: "This is a loop line with no fixed terminus; the first station by line code is used as the reference.", scheduled: "Reference schedule", weekday: "weekdays", weekend: "weekends/holidays", inner: "inner loop", outer: "outer loop", noDepartures: "No upcoming departure was found in the source timetable." },
  ja: { stations: "停車駅", departures: "次の発車予定", circular: "環状線のため固定の始発・終着駅はありません。路線コード順の先頭駅を基準にしています。", scheduled: "参考時刻表", weekday: "平日", weekend: "土休日", inner: "内回り", outer: "外回り", noDepartures: "情報源の時刻表に今後の発車予定はありません。" },
  "zh-CN": { stations: "车站", departures: "即将从以下车站发车", circular: "该线路为环线，没有固定起点或终点；以线路代码顺序的首站作为参考。", scheduled: "参考时刻表", weekday: "工作日", weekend: "周末/节假日", inner: "内环", outer: "外环", noDepartures: "来源时刻表中没有找到即将发车的班次。" },
  ko: { stations: "역 목록", departures: "다음 출발 예정 시각 ·", circular: "순환 노선으로 고정된 시종착역이 없습니다. 노선 코드상 첫 역을 기준으로 합니다.", scheduled: "참고 시간표", weekday: "평일", weekend: "주말/공휴일", inner: "내선 순환", outer: "외선 순환", noDepartures: "출처 시간표에서 예정된 다음 출발을 찾지 못했습니다." },
  "pt-BR": { stations: "Estações", departures: "Próximas partidas programadas em", circular: "A linha é circular e não tem terminal fixo; usamos como referência a primeira estação pelo código da linha.", scheduled: "Horário de referência", weekday: "dias úteis", weekend: "fins de semana/feriados", inner: "sentido interno", outer: "sentido externo", noDepartures: "Nenhuma próxima partida foi encontrada no horário da fonte." },
  fr: { stations: "Gares", departures: "Prochains départs prévus à", circular: "Cette ligne est circulaire et n’a pas de terminus fixe ; la première gare par code de ligne sert de référence.", scheduled: "Horaire indicatif", weekday: "jours ouvrés", weekend: "week-ends/jours fériés", inner: "boucle intérieure", outer: "boucle extérieure", noDepartures: "Aucun prochain départ n’a été trouvé dans l’horaire source." },
}
const stationPathwayReplyCopy = {
  vi: { title: "Lộ trình mẫu trong ga (dữ liệu biên soạn)", sampleDisclaimer: "Dữ liệu mẫu do project biên soạn, chưa được xác minh với đơn vị vận hành và không phản ánh tình trạng hiện tại.", missingStation: "Mẫu hiện tại không có dữ liệu lối đi cho nhà ga này.", pathNotFound: "Không tìm thấy lộ trình phù hợp trong mẫu lối đi hiện có.", distance: "Quãng đường", time: "Thời gian ước tính", minuteShort: "phút", barrierFree: "Tiếp cận không rào cản (Barrier-Free)", stairs: "Bậc thang", stairSections: "Số đoạn cầu thang", elevators: "Thang máy", escalators: "Thang cuốn", yes: "Có", no: "Không", pathwayAccess: "Mạng lưới lối đi", unknown: "Chưa xác định" },
  en: { title: "Example station pathway (project-curated data)", sampleDisclaimer: "This project-curated sample has not been verified with the operator and does not reflect current conditions.", missingStation: "The current sample has no pathway data for this station.", pathNotFound: "No matching route was found in the available pathway sample.", distance: "Distance", time: "Estimated time", minuteShort: "min", barrierFree: "Barrier-Free Access", stairs: "Stair steps", stairSections: "Stair sections", elevators: "Elevators", escalators: "Escalators", yes: "Yes", no: "No", pathwayAccess: "Pathway Network", unknown: "Not established" },
  ja: { title: "駅構内の参考経路（プロジェクト編集データ）", sampleDisclaimer: "プロジェクトが編集したサンプルデータで、事業者による確認および現在の状況の反映はありません。", missingStation: "現在のサンプルには、この駅の経路データがありません。", pathNotFound: "利用可能な経路サンプルに該当する経路がありません。", distance: "移動距離", time: "所要時間", minuteShort: "分", barrierFree: "バリアフリー対応", stairs: "階段段数", stairSections: "階段区間数", elevators: "エレベーター", escalators: "エスカレーター", yes: "あり", no: "なし", pathwayAccess: "構内ネットワーク", unknown: "確認できません" },
  "zh-CN": { title: "车站站内示例路线（项目整理数据）", sampleDisclaimer: "此数据为项目整理的样例，未经运营方验证，也不代表当前情况。", missingStation: "当前样例没有此车站的通道数据。", pathNotFound: "在现有通道样例中未找到匹配路线。", distance: "步行距离", time: "预计时间", minuteShort: "分钟", barrierFree: "无障碍通行", stairs: "台阶数", stairSections: "楼梯路段数", elevators: "电梯", escalators: "自动扶梯", yes: "是", no: "否", pathwayAccess: "站内通道网络", unknown: "无法确定" },
  ko: { title: "역 구내 예시 경로(프로젝트 편집 데이터)", sampleDisclaimer: "프로젝트가 편집한 샘플 데이터이며 운영자 확인을 거치지 않았고 현재 상태를 반영하지 않습니다.", missingStation: "현재 샘플에는 이 역의 경로 데이터가 없습니다.", pathNotFound: "사용 가능한 경로 샘플에서 일치하는 경로를 찾지 못했습니다.", distance: "이동 거리", time: "예상 시간", minuteShort: "분", barrierFree: "배리어프리 접근성", stairs: "계단 수", stairSections: "계단 구간 수", elevators: "엘리베이터", escalators: "에스컬레이터", yes: "있음", no: "없음", pathwayAccess: "구내 경로망", unknown: "확인되지 않음" },
  "pt-BR": { title: "Exemplo de trajeto interno (dados organizados pelo projeto)", sampleDisclaimer: "Este exemplo foi organizado pelo projeto, não foi verificado com a operadora e não representa as condições atuais.", missingStation: "A amostra atual não contém dados de circulação interna desta estação.", pathNotFound: "Nenhum trajeto correspondente foi encontrado na amostra disponível.", distance: "Distância", time: "Tempo estimado", minuteShort: "min", barrierFree: "Acessibilidade sem barreiras", stairs: "Degraus", stairSections: "Trechos de escada", elevators: "Elevadores", escalators: "Escadas rolantes", yes: "Sim", no: "Não", pathwayAccess: "Rede de passarelas", unknown: "Não confirmado" },
  fr: { title: "Exemple de cheminement en gare (données compilées par le projet)", sampleDisclaimer: "Cet exemple a été compilé par le projet, n’a pas été vérifié auprès de l’exploitant et ne reflète pas les conditions actuelles.", missingStation: "L’échantillon actuel ne contient pas de données de cheminement pour cette gare.", pathNotFound: "Aucun itinéraire correspondant n’a été trouvé dans l’échantillon disponible.", distance: "Distance", time: "Temps estimé", minuteShort: "min", barrierFree: "Accès sans obstacles", stairs: "Marches", stairSections: "Tronçons d’escalier", elevators: "Ascenseurs", escalators: "Escaliers mécaniques", yes: "Oui", no: "Non", pathwayAccess: "Réseau piétonnier", unknown: "Non établi" },
}
const accessibilityReplyCopy = {
  vi: {
    askStation: "Hãy cho biết tên ga, hoặc điểm đi và điểm đến bạn dự định sử dụng.",
    missingFacts: "Thiếu dữ liệu không có nghĩa là ga không có tiện ích hỗ trợ.",
    checks: "Các mục cần kiểm tra:",
    checklist: ["Lối đi không bậc thang từ đường phố qua cổng soát vé đến sân ga", "Vị trí thang máy và tình trạng hoạt động vào ngày đi", "Khu vực dành cho xe đẩy, xe lăn và điều kiện sử dụng"],
    confirm: "Tiện ích và khả năng sử dụng trong ngày chưa được xác minh. Hãy kiểm tra sơ đồ ga chính thức, hướng dẫn tiếp cận của đơn vị vận hành hoặc hỏi nhân viên ga.",
  },
  en: {
    askStation: "Please provide the station name, or your origin and destination.",
    missingFacts: "Missing data does not mean the station lacks accessible facilities.",
    checks: "What to check:",
    checklist: ["A step-free route from street level through the gates to the platform", "Elevator locations and operating status on your travel day", "Stroller and wheelchair spaces and their conditions of use"],
    confirm: "Facilities and availability on the day are not verified. Check the operator's official station map and accessibility guidance, or ask station staff.",
  },
  ja: {
    askStation: "利用する駅名、または出発駅と到着駅を教えてください。",
    missingFacts: "情報がないことは、設備がないという意味ではありません。",
    checks: "確認したいポイント:",
    checklist: ["地上から改札・ホームまでの段差のない経路", "エレベーターの場所と当日の稼働状況", "ベビーカー・車いす用スペースと利用条件"],
    confirm: "設備や当日の利用可否は未確認です。交通事業者の公式駅構内図・バリアフリー案内、または駅係員に確認してください。",
  },
  "zh-CN": {
    askStation: "请提供站名，或您计划使用的出发站和到达站。",
    missingFacts: "缺少数据并不意味着车站没有无障碍设施。",
    checks: "需要确认的事项：",
    checklist: ["从地面经检票口到站台的无台阶路线", "电梯的位置及出行当天的运行情况", "婴儿车、轮椅空间及使用条件"],
    confirm: "设施及当天是否可用尚未核实。请查看运营方官方车站平面图和无障碍指南，或询问车站工作人员。",
  },
  ko: {
    askStation: "이용할 역 이름, 또는 출발역과 도착역을 알려 주세요.",
    missingFacts: "데이터가 없다고 해서 역에 편의 시설이 없다는 뜻은 아닙니다.",
    checks: "확인할 사항:",
    checklist: ["지상에서 개찰구를 거쳐 승강장까지 계단 없이 이동하는 경로", "엘리베이터 위치와 이용 당일의 가동 상태", "유모차·휠체어 공간과 이용 조건"],
    confirm: "시설 및 당일 이용 가능 여부는 확인되지 않았습니다. 운영사의 공식 역 안내도와 접근성 안내를 확인하거나 역 직원에게 문의하세요.",
  },
  "pt-BR": {
    askStation: "Informe o nome da estação, ou sua origem e destino.",
    missingFacts: "A falta de dados não significa que a estação não tenha instalações acessíveis.",
    checks: "O que verificar:",
    checklist: ["Um percurso sem degraus da rua até a plataforma, passando pelas catracas", "A localização dos elevadores e seu funcionamento no dia da viagem", "Espaços para carrinhos de bebê e cadeiras de rodas e condições de uso"],
    confirm: "As instalações e a disponibilidade no dia não foram verificadas. Consulte o mapa oficial da estação e as orientações de acessibilidade da operadora, ou pergunte aos funcionários.",
  },
  fr: {
    askStation: "Indiquez le nom de la gare, ou vos gares de départ et d’arrivée.",
    missingFacts: "L’absence de données ne signifie pas que la gare ne dispose pas d’équipements accessibles.",
    checks: "Points à vérifier :",
    checklist: ["Un cheminement sans marches de la rue au quai en passant par les portillons", "L’emplacement des ascenseurs et leur fonctionnement le jour du trajet", "Les espaces pour poussettes et fauteuils roulants et leurs conditions d’utilisation"],
    confirm: "Les équipements et leur disponibilité le jour du trajet ne sont pas vérifiés. Consultez le plan officiel de la gare et les consignes d’accessibilité de l’exploitant, ou renseignez-vous auprès du personnel.",
  },
}
const englishStationNameLocales = new Set(["vi", "en", "pt-BR", "fr"])
const railwayStatusCopy = {
  vi: { normal: "đang hoạt động bình thường", delayed: "đang bị chậm trễ", suspended: "đang tạm dừng hoạt động", cancelled: "đang ngừng hoạt động", unknown: "chưa thể xác định tình trạng hoạt động", sentence: (source, title, status) => `Theo ${source}, ${title} ${status}.`, details: "Xem nguồn để biết chi tiết thông báo." },
  en: { normal: "is operating normally", delayed: "is delayed", suspended: "is suspended", cancelled: "is cancelled", unknown: "has an undetermined service status", sentence: (source, title, status) => `According to ${source}, ${title} ${status}.`, details: "See the source for notice details." },
  ja: { normal: "は平常運転です", delayed: "は遅延しています", suspended: "は運転を見合わせています", cancelled: "は運休しています", unknown: "の運行状況は確認できません", sentence: (source, title, status) => `${source}によると、${title}${status}。`, details: "詳細は情報源をご確認ください。" },
  "zh-CN": { normal: "运行正常", delayed: "正在延误", suspended: "暂停运行", cancelled: "已停运", unknown: "运行状态尚无法确定", sentence: (source, title, status) => `据 ${source}，${title}${status}。`, details: "请查看来源了解通知详情。" },
  ko: { normal: "정상 운행 중입니다", delayed: "지연 중입니다", suspended: "운행이 일시 중단되었습니다", cancelled: "운행이 취소되었습니다", unknown: "운행 상태를 확인할 수 없습니다", sentence: (source, title, status) => `${source}에 따르면 ${title}: ${status}.`, details: "자세한 안내는 출처를 확인하세요." },
  "pt-BR": { normal: "está operando normalmente", delayed: "está com atraso", suspended: "está suspensa", cancelled: "está cancelada", unknown: "está com status indeterminado", sentence: (source, title, status) => `Segundo ${source}, ${title} ${status}.`, details: "Consulte a fonte para detalhes do aviso." },
  fr: { normal: "circule normalement", delayed: "est retardée", suspended: "est suspendue", cancelled: "est annulée", unknown: "a un état de service indéterminé", sentence: (source, title, status) => `Selon ${source}, ${title} ${status}.`, details: "Consultez la source pour les détails de l’avis." },
}
function railwayTitle(record, locale, fallback) {
  const titles = record.lineTitle || {}
  const title = titles[locale] || (englishStationNameLocales.has(locale) ? titles.en || titles.ja : titles.ja || titles.en) || record["odpt:railway"] || fallback
  return locale === "vi" && title === titles.en && / line$/i.test(title) ? `tuyến ${title.replace(/ line$/i, "")}` : title
}

export function railwayTranslationText(items, locale, now) {
  if (locale === "ja") return ""
  return items.flatMap((item) => {
    if (item.kind !== "railway_status" || ["STALE", "UNAVAILABLE"].includes(getEvidenceState(item, now))) return []
    return (item.payload.records || []).slice(0, 8).map((record) => {
      if (locale === "zh-CN" && record.lineTitle?.[locale]) return ""
      return railwayTitle(record, locale, "")
    })
  }).filter(Boolean).join(" : ")
}

function sourceNotice(record, locale) {
  const notice = record["odpt:trainInformationText"]
  return typeof notice === "string" ? notice : notice?.[locale] || notice?.ja || notice?.en
}

export function isSimpleRailwayNotice(text) {
  return /^(?:normal|on.?time|service on schedule|delayed|suspended|cancelled|canceled|平常運転|遅延|運転見合わせ|運休)$/i.test(String(text).normalize("NFKC").trim())
}

const railwayNoMatchCopy = {
  vi: "Chưa tìm thấy thông báo hoặc chưa xác định được duy nhất tuyến. Hãy kiểm tra và nêu rõ tên tuyến; nguồn có thể không bao phủ tuyến này.",
  en: "No matching notice was found or the line is ambiguous. Check and specify the line; the source may not cover it.",
  ja: "該当する情報がないか、路線を特定できません。路線名を確認して指定してください。情報源の対象外の可能性もあります。",
  "zh-CN": "未找到匹配的通知或无法唯一确定线路。请确认线路名称；数据来源可能不覆盖该线路。",
  ko: "일치하는 안내가 없거나 노선을 특정할 수 없습니다. 노선 이름을 확인해 주세요. 출처에서 해당 노선을 제공하지 않을 수 있습니다.",
  "pt-BR": "Nenhum aviso foi encontrado ou a linha é ambígua. Confira e informe a linha; a fonte pode não cobri-la.",
  fr: "Aucun avis trouvé ou ligne ambiguë. Vérifiez et précisez la ligne ; la source peut ne pas la couvrir.",
}
const routeMissingCopy = {
  vi: { origin: "Bạn muốn xuất phát từ đâu?", destination: "Bạn muốn đến đâu?" },
  en: { origin: "Where would you like to depart from?", destination: "Where would you like to go?" },
  ja: { origin: "出発地はどこですか？", destination: "目的地はどこですか？" },
  "zh-CN": { origin: "您想从哪里出发？", destination: "您想去哪里？" },
  ko: { origin: "어디에서 출발하시나요?", destination: "어디로 가시나요?" },
  "pt-BR": { origin: "De onde deseja partir?", destination: "Para onde deseja ir?" },
  fr: { origin: "D’où souhaitez-vous partir ?", destination: "Où souhaitez-vous aller ?" },
}
const routeNoResultCopy = {
  vi: "Chưa tìm thấy hành trình có thể xác minh từ các nguồn hiện được kết nối. Chỉ có thể ghép chuyển tuyến khi dữ liệu xác nhận được điểm dừng chung và lịch trình phù hợp.",
  en: "No verifiable journey was found in the connected sources. Transfers can only be combined when the data confirms a shared stop and compatible schedules.",
  ja: "接続中の情報源から確認可能な経路が見つかりません。乗り換えは、共通の停留所と接続可能な時刻がデータで確認できる場合に限り結合できます。",
  "zh-CN": "已连接的数据来源中未找到可验证的行程。只有数据确认站点相同且时刻衔接时，才能组合换乘。",
  ko: "연결된 출처에서 확인 가능한 여정을 찾지 못했습니다. 데이터에서 공통 정류장과 시간 연결이 확인될 때만 환승 구간을 조합할 수 있습니다.",
  "pt-BR": "Nenhum trajeto verificável foi encontrado nas fontes conectadas. Só é possível combinar conexões quando os dados confirmam uma parada comum e horários compatíveis.",
  fr: "Aucun trajet vérifiable n’a été trouvé dans les sources connectées. Les correspondances ne peuvent être combinées que si les données confirment un arrêt commun et des horaires compatibles.",
}
const routeDiagnosticCopy = {
  vi: {
    noTimetable: (origin, destination, lines) => `${origin} và ${destination} cùng nằm trên ${lines}, có thể đi thẳng mà không cần chuyển tuyến. Tuy nhiên nguồn dữ liệu đang kết nối chưa công bố lịch chạy tàu của tuyến này, nên chưa thể xác minh giờ khởi hành, thời gian di chuyển và giá vé. Vui lòng xem giờ tàu trên trang chính thức của nhà vận hành.`,
    noMatchingTrip: (origin, destination, lines) => `${origin} và ${destination} cùng nằm trên ${lines}, nhưng lịch chạy tàu của nguồn không có chuyến nào phù hợp với thời gian bạn yêu cầu (có thể đã hết chuyến hoặc chưa đến giờ chạy). Hãy thử một khung giờ khác.`,
    noSharedLine: (origin, destination) => `Dữ liệu ga hiện có không có tuyến nào đi thẳng từ ${origin} đến ${destination}, nên cần chuyển tuyến.`,
    transfers: "Các ga chuyển tuyến có trong dữ liệu:",
    linesAt: (station, lines) => `Tuyến tại ${station}: ${lines}`,
    noTransfers: "Dữ liệu ga hiện có chưa xác nhận được ga chuyển tuyến giữa các tuyến này.",
    transferNote: "Ứng dụng chưa tính được giờ tàu cho hành trình có chuyển tuyến, nên thời gian và giá vé chưa được xác minh.",
  },
  en: {
    noTimetable: (origin, destination, lines) => `${origin} and ${destination} are both on ${lines}, so you can travel without changing trains. However, the connected data source does not publish a timetable for this line, so departure times, journey time and fare cannot be verified. Please check the operator’s official timetable.`,
    noMatchingTrip: (origin, destination, lines) => `${origin} and ${destination} are both on ${lines}, but the source timetable has no train matching the requested time (service may have ended or not started yet). Try a different time.`,
    noSharedLine: (origin, destination) => `No single line connects ${origin} and ${destination} in the station data, so a transfer is needed.`,
    transfers: "Transfer stations listed in the data:",
    linesAt: (station, lines) => `Lines at ${station}: ${lines}`,
    noTransfers: "The station data does not confirm a transfer station between these lines.",
    transferNote: "The app cannot yet calculate timed journeys with transfers, so times and fares are not verified.",
  },
  ja: {
    noTimetable: (origin, destination, lines) => `${origin}と${destination}はどちらも${lines}の駅で、乗り換えなしで移動できます。ただし、接続中の情報源ではこの路線の時刻表が公開されていないため、発車時刻・所要時間・運賃を確認できません。事業者の公式時刻表をご確認ください。`,
    noMatchingTrip: (origin, destination, lines) => `${origin}と${destination}はどちらも${lines}の駅ですが、情報源の時刻表に指定時刻に合う列車がありません（運行時間外の可能性があります）。別の時刻でお試しください。`,
    noSharedLine: (origin, destination) => `駅データには${origin}と${destination}を直通で結ぶ路線がないため、乗り換えが必要です。`,
    transfers: "データにある乗り換え駅:",
    linesAt: (station, lines) => `${station}の路線: ${lines}`,
    noTransfers: "駅データではこれらの路線間の乗り換え駅を確認できません。",
    transferNote: "乗り換えを含む経路の時刻計算にはまだ対応していないため、時刻と運賃は確認されていません。",
  },
  "zh-CN": {
    noTimetable: (origin, destination, lines) => `${origin}和${destination}都在${lines}上，可以直达，无需换乘。但已连接的数据来源未公布该线路的时刻表，因此无法核实发车时间、行程时间和票价。请查看运营商的官方时刻表。`,
    noMatchingTrip: (origin, destination, lines) => `${origin}和${destination}都在${lines}上，但来源时刻表中没有符合所需时间的列车（可能已停运或尚未开始运营）。请尝试其他时间。`,
    noSharedLine: (origin, destination) => `车站数据中没有直达${origin}和${destination}的线路，需要换乘。`,
    transfers: "数据中的换乘站：",
    linesAt: (station, lines) => `${station}的线路：${lines}`,
    noTransfers: "车站数据无法确认这些线路之间的换乘站。",
    transferNote: "应用暂不支持计算含换乘行程的时刻，因此时间和票价未经核实。",
  },
  ko: {
    noTimetable: (origin, destination, lines) => `${origin}와 ${destination}는 모두 ${lines}에 있어 환승 없이 이동할 수 있습니다. 다만 연결된 데이터 출처에서 이 노선의 시간표를 제공하지 않아 출발 시각, 소요 시간, 운임을 확인할 수 없습니다. 운영사의 공식 시간표를 확인해 주세요.`,
    noMatchingTrip: (origin, destination, lines) => `${origin}와 ${destination}는 모두 ${lines}에 있지만, 출처 시간표에 요청한 시간에 맞는 열차가 없습니다(운행 시간이 아닐 수 있습니다). 다른 시간으로 검색해 주세요.`,
    noSharedLine: (origin, destination) => `역 데이터에 ${origin}와 ${destination}를 직접 잇는 노선이 없어 환승이 필요합니다.`,
    transfers: "데이터에 있는 환승역:",
    linesAt: (station, lines) => `${station} 노선: ${lines}`,
    noTransfers: "역 데이터에서 이 노선들 사이의 환승역을 확인할 수 없습니다.",
    transferNote: "앱은 아직 환승 여정의 시각을 계산할 수 없어 시간과 운임이 확인되지 않았습니다.",
  },
  "pt-BR": {
    noTimetable: (origin, destination, lines) => `${origin} e ${destination} são atendidas por ${lines}, então é possível ir sem baldeação. Porém, a fonte conectada não publica o horário desta linha, então não é possível verificar horários, tempo de viagem e tarifa. Consulte o horário oficial da operadora.`,
    noMatchingTrip: (origin, destination, lines) => `${origin} e ${destination} são atendidas por ${lines}, mas o horário da fonte não tem trem no horário pedido (o serviço pode ter encerrado ou ainda não começado). Tente outro horário.`,
    noSharedLine: (origin, destination) => `Nenhuma linha liga ${origin} e ${destination} diretamente nos dados de estações; é preciso fazer baldeação.`,
    transfers: "Estações de baldeação nos dados:",
    linesAt: (station, lines) => `Linhas em ${station}: ${lines}`,
    noTransfers: "Os dados de estações não confirmam uma estação de baldeação entre essas linhas.",
    transferNote: "O app ainda não calcula horários de trajetos com baldeação; horários e tarifas não foram verificados.",
  },
  fr: {
    noTimetable: (origin, destination, lines) => `${origin} et ${destination} sont tous deux desservis par ${lines} : le trajet se fait sans correspondance. Cependant, la source connectée ne publie pas les horaires de cette ligne ; les heures de départ, la durée et le tarif ne peuvent pas être vérifiés. Consultez les horaires officiels de l’exploitant.`,
    noMatchingTrip: (origin, destination, lines) => `${origin} et ${destination} sont desservis par ${lines}, mais les horaires de la source n’ont aucun train à l’heure demandée (service terminé ou pas encore commencé). Essayez un autre horaire.`,
    noSharedLine: (origin, destination) => `Aucune ligne ne relie directement ${origin} et ${destination} dans les données des gares ; une correspondance est nécessaire.`,
    transfers: "Gares de correspondance présentes dans les données :",
    linesAt: (station, lines) => `Lignes à ${station} : ${lines}`,
    noTransfers: "Les données des gares ne confirment aucune gare de correspondance entre ces lignes.",
    transferNote: "L’application ne calcule pas encore les horaires des trajets avec correspondance ; horaires et tarifs non vérifiés.",
  },
}
const routeTimeContextCopy = {
  vi: { arriveBy: (time) => `Để đến nơi trước ${time}, đây là chuyến khởi hành muộn nhất vẫn đến kịp.`, departAfter: (time) => `Chuyến đến nơi sớm nhất trong các chuyến khởi hành từ ${time}.`, others: "Các chuyến khác", last: "Đây là chuyến đi thẳng cuối cùng trong ngày theo lịch tàu (gồm cả các chuyến sau nửa đêm).", first: "Đây là chuyến đi thẳng đầu tiên trong ngày theo lịch tàu.", earlier: "Các chuyến trước đó", later: "Các chuyến tiếp theo", lastCaveat: "Chuyến cuối có thể thay đổi vào ngày lễ hoặc khi có sự cố; hãy kiểm tra lại tại ga." },
  en: { arriveBy: (time) => `To arrive by ${time}, this is the latest departure that still arrives on time.`, departAfter: (time) => `Earliest arrival among trains departing from ${time}.`, others: "Other departures", last: "This is the last direct train of the service day in the timetable (including trains after midnight).", first: "This is the first direct train of the service day in the timetable.", earlier: "Earlier trains", later: "Later trains", lastCaveat: "Last trains can change on holidays or during disruptions; please confirm at the station." },
  ja: { arriveBy: (time) => `${time}までに到着できる、最も遅い出発の列車です。`, departAfter: (time) => `${time}以降に出発する列車のうち、最も早く到着する列車です。`, others: "他の列車", last: "時刻表上、この日の最終の直通列車です（深夜0時以降の列車を含みます）。", first: "時刻表上、この日の始発の直通列車です。", earlier: "それ以前の列車", later: "その後の列車", lastCaveat: "終電は祝日や運行障害時に変わる場合があります。駅でもご確認ください。" },
  "zh-CN": { arriveBy: (time) => `为在${time}前到达，这是仍能准时到达的最晚班次。`, departAfter: (time) => `${time}之后出发的列车中最早到达的一班。`, others: "其他班次", last: "根据时刻表，这是当天最后一班直达列车（含午夜后的班次）。", first: "根据时刻表，这是当天第一班直达列车。", earlier: "更早的班次", later: "之后的班次", lastCaveat: "末班车在节假日或运行故障时可能变化，请在车站确认。" },
  ko: { arriveBy: (time) => `${time}까지 도착하려면 제시간에 도착하는 가장 늦은 출발 열차입니다.`, departAfter: (time) => `${time} 이후 출발하는 열차 중 가장 빨리 도착하는 열차입니다.`, others: "다른 열차", last: "시간표상 이날의 마지막 직통 열차입니다(자정 이후 열차 포함).", first: "시간표상 이날의 첫 직통 열차입니다.", earlier: "이전 열차", later: "이후 열차", lastCaveat: "막차는 공휴일이나 운행 장애 시 바뀔 수 있으니 역에서 확인하세요." },
  "pt-BR": { arriveBy: (time) => `Para chegar até ${time}, esta é a última partida que ainda chega a tempo.`, departAfter: (time) => `Chegada mais cedo entre os trens que partem a partir de ${time}.`, others: "Outras partidas", last: "Este é o último trem direto do dia de operação no horário (incluindo trens após a meia-noite).", first: "Este é o primeiro trem direto do dia de operação no horário.", earlier: "Trens anteriores", later: "Trens seguintes", lastCaveat: "O último trem pode mudar em feriados ou em caso de interrupção; confirme na estação." },
  fr: { arriveBy: (time) => `Pour arriver avant ${time}, voici le dernier départ qui arrive à temps.`, departAfter: (time) => `Arrivée la plus tôt parmi les trains partant à partir de ${time}.`, others: "Autres départs", last: "Voici le dernier train direct de la journée d’exploitation selon l’horaire (trains après minuit compris).", first: "Voici le premier train direct de la journée d’exploitation selon l’horaire.", earlier: "Trains précédents", later: "Trains suivants", lastCaveat: "Le dernier train peut changer les jours fériés ou en cas de perturbation ; vérifiez en gare." },
}

const serviceDayFallbackCopy = {
  vi: ({ after, serviceDate, last, nextDate }) => `Không có chuyến đi thẳng nào khởi hành sau ${after} trong ngày phục vụ ${serviceDate} (chuyến cuối khởi hành lúc ${last}). Lựa chọn sớm nhất tiếp theo là chuyến đầu tiên ngày ${nextDate}:`,
  en: ({ after, serviceDate, last, nextDate }) => `No direct train departs after ${after} on the ${serviceDate} service day (the last departure is at ${last}). The next option is the first train on ${nextDate}:`,
  ja: ({ after, serviceDate, last, nextDate }) => `${serviceDate}の運行日には${after}以降に出発する直通列車はありません（最終の出発は${last}）。次に利用できるのは${nextDate}の始発です：`,
  "zh-CN": ({ after, serviceDate, last, nextDate }) => `${serviceDate}运营日在${after}之后没有直达列车出发（最后一班出发时间为${last}）。下一个选择是${nextDate}的首班车：`,
  ko: ({ after, serviceDate, last, nextDate }) => `${serviceDate} 운행일에는 ${after} 이후 출발하는 직통 열차가 없습니다(마지막 출발 ${last}). 다음 선택지는 ${nextDate} 첫차입니다:`,
  "pt-BR": ({ after, serviceDate, last, nextDate }) => `Nenhum trem direto parte depois de ${after} no dia de operação ${serviceDate} (última partida às ${last}). A próxima opção é o primeiro trem de ${nextDate}:`,
  fr: ({ after, serviceDate, last, nextDate }) => `Aucun train direct ne part après ${after} pour la journée d’exploitation du ${serviceDate} (dernier départ à ${last}). La prochaine option est le premier train du ${nextDate} :`,
}

const bikeRouteCopy = {
  vi: { pickup: "Mượn xe tại", dropoff: "Trả xe tại", distance: (km) => `Khoảng cách đường thẳng giữa hai trạm: ~${km} km (quãng đường đạp thực tế dài hơn)`, untimed: "Nguồn chỉ cung cấp tình trạng xe trực tiếp tại hai trạm; thời gian đạp xe và giá thuê chưa có trong dữ liệu.", liveOnly: (time) => `Tình trạng xe đạp chia sẻ chỉ có cho thời điểm hiện tại nên chưa thể xác nhận cho ${time}. Hãy hỏi lại khi gần đến giờ xuất phát.` },
  en: { pickup: "Pick up at", dropoff: "Return at", distance: (km) => `Straight-line distance between the ports: ~${km} km (the actual ride is longer)`, untimed: "The source only gives live availability at the two ports; ride time and rental price are not in the data.", liveOnly: (time) => `Bike-share availability is only known for the current moment, so it cannot be confirmed for ${time}. Please ask again closer to your departure.` },
  ja: { pickup: "貸出ポート", dropoff: "返却ポート", distance: (km) => `ポート間の直線距離：約${km} km（実際の走行距離はより長くなります）`, untimed: "情報源は2つのポートのリアルタイム台数のみで、所要時間と利用料金はデータにありません。", liveOnly: (time) => `シェアサイクルの台数は現在の状況しか分からないため、${time}の利用可否は確認できません。出発が近づいたら再度お尋ねください。` },
  "zh-CN": { pickup: "借车站点", dropoff: "还车站点", distance: (km) => `两站点直线距离：约 ${km} 公里（实际骑行距离更长）`, untimed: "来源仅提供两个站点的实时车辆情况；骑行时间和租金不在数据中。", liveOnly: (time) => `共享单车的车辆情况只反映当前时刻，因此无法确认${time}的情况。请在临近出发时再询问。` },
  ko: { pickup: "대여 장소", dropoff: "반납 장소", distance: (km) => `두 대여소 사이 직선거리: 약 ${km}km(실제 주행 거리는 더 깁니다)`, untimed: "출처는 두 대여소의 실시간 현황만 제공하며, 주행 시간과 이용 요금은 데이터에 없습니다.", liveOnly: (time) => `공유 자전거 현황은 현재 시점만 알 수 있어 ${time} 기준으로는 확인할 수 없습니다. 출발 시간이 가까워지면 다시 물어봐 주세요.` },
  "pt-BR": { pickup: "Retirar em", dropoff: "Devolver em", distance: (km) => `Distância em linha reta entre as estações: ~${km} km (o trajeto real é maior)`, untimed: "A fonte só informa a disponibilidade ao vivo nas duas estações; o tempo de percurso e o preço do aluguel não estão nos dados.", liveOnly: (time) => `A disponibilidade de bicicletas compartilhadas só é conhecida para o momento atual, então não pode ser confirmada para ${time}. Pergunte novamente perto da partida.` },
  fr: { pickup: "Retrait à", dropoff: "Retour à", distance: (km) => `Distance à vol d’oiseau entre les stations : ~${km} km (le trajet réel est plus long)`, untimed: "La source ne fournit que la disponibilité en direct aux deux stations ; la durée du trajet et le prix de location ne sont pas dans les données.", liveOnly: (time) => `La disponibilité des vélos partagés n’est connue que pour l’instant présent ; elle ne peut pas être confirmée pour ${time}. Reposez la question peu avant votre départ.` },
}

const busInfoCopy = {
  vi: { route: "Lộ trình", noMatch: "Không tìm thấy tuyến xe buýt nào đi qua địa điểm trong câu hỏi.", coverage: (operators) => `Dữ liệu xe buýt đang kết nối chỉ gồm: ${operators}.`, scope: "Đây là dữ liệu tuyến và điểm dừng; giờ chạy và tình trạng vận hành hiện tại chưa được nguồn xác nhận." },
  en: { route: "Route", noMatch: "No bus route serving the places in your question was found.", coverage: (operators) => `The connected bus data only covers: ${operators}.`, scope: "This is route and stop data; departure times and current operation are not confirmed by the source." },
  ja: { route: "運行区間", noMatch: "質問の場所を通るバス路線は見つかりませんでした。", coverage: (operators) => `接続中のバスデータは次の事業者のみです: ${operators}。`, scope: "路線・停留所のデータです。発車時刻と現在の運行状況は情報源で確認できません。" },
  "zh-CN": { route: "运行区间", noMatch: "未找到经过问题中地点的公交线路。", coverage: (operators) => `当前接入的公交数据仅包括：${operators}。`, scope: "以上为线路和站点数据；来源未确认发车时间和当前运营情况。" },
  ko: { route: "운행 구간", noMatch: "질문한 장소를 지나는 버스 노선을 찾지 못했습니다.", coverage: (operators) => `연결된 버스 데이터는 다음 사업자만 포함합니다: ${operators}.`, scope: "노선 및 정류장 데이터입니다. 출발 시각과 현재 운행 여부는 출처에서 확인되지 않습니다." },
  "pt-BR": { route: "Percurso", noMatch: "Nenhuma linha de ônibus que passe pelos locais da pergunta foi encontrada.", coverage: (operators) => `Os dados de ônibus conectados cobrem apenas: ${operators}.`, scope: "Estes são dados de linhas e paradas; os horários e a operação atual não são confirmados pela fonte." },
  fr: { route: "Parcours", noMatch: "Aucune ligne de bus desservant les lieux de votre question n’a été trouvée.", coverage: (operators) => `Les données de bus connectées ne couvrent que : ${operators}.`, scope: "Il s’agit de données de lignes et d’arrêts ; les horaires et l’exploitation actuelle ne sont pas confirmés par la source." },
}

const ferryInfoCopy = {
  vi: { noMatch: "Không tìm thấy tuyến phà nào khớp với địa điểm trong câu hỏi.", coverage: (routes) => `Dữ liệu phà đang kết nối chỉ gồm: ${routes}.`, departures: (port, date) => `Giờ khởi hành từ ${port} ngày ${date}`, noService: (port, date) => `Theo lịch, không có chuyến nào khởi hành từ ${port} ngày ${date}.` },
  en: { noMatch: "No ferry route matching the places in your question was found.", coverage: (routes) => `The connected ferry data only covers: ${routes}.`, departures: (port, date) => `Departures from ${port} on ${date}`, noService: (port, date) => `No scheduled departures from ${port} on ${date}.` },
  ja: { noMatch: "質問の場所に該当するフェリー航路は見つかりませんでした。", coverage: (routes) => `接続中のフェリーデータは次の航路のみです: ${routes}。`, departures: (port, date) => `${date}の${port}発`, noService: (port, date) => `時刻表では${date}に${port}を出発する便はありません。` },
  "zh-CN": { noMatch: "未找到与问题中地点相符的渡轮航线。", coverage: (routes) => `当前接入的渡轮数据仅包括：${routes}。`, departures: (port, date) => `${date}从${port}出发的班次`, noService: (port, date) => `时刻表中${date}没有从${port}出发的班次。` },
  ko: { noMatch: "질문한 장소에 해당하는 페리 항로를 찾지 못했습니다.", coverage: (routes) => `연결된 페리 데이터는 다음 항로만 포함합니다: ${routes}.`, departures: (port, date) => `${date} ${port} 출발`, noService: (port, date) => `시간표상 ${date}에 ${port}에서 출발하는 배가 없습니다.` },
  "pt-BR": { noMatch: "Nenhuma rota de balsa correspondente aos locais da pergunta foi encontrada.", coverage: (routes) => `Os dados de balsa conectados cobrem apenas: ${routes}.`, departures: (port, date) => `Partidas de ${port} em ${date}`, noService: (port, date) => `Não há partidas programadas de ${port} em ${date}.` },
  fr: { noMatch: "Aucune liaison maritime correspondant aux lieux de votre question n’a été trouvée.", coverage: (routes) => `Les données de ferry connectées ne couvrent que : ${routes}.`, departures: (port, date) => `Départs de ${port} le ${date}`, noService: (port, date) => `Aucun départ prévu de ${port} le ${date}.` },
}

const transferRouteGuidance = {
  vi: "Để xem hành trình có chuyển tuyến, vui lòng kiểm tra công cụ tìm đường chính thức của đơn vị vận hành.",
  en: "For an itinerary with transfers, please check an official operator route planner.",
  ja: "乗り換えを含む経路は、鉄道事業者の公式経路検索でご確認ください。",
  "zh-CN": "如需查询换乘路线，请使用交通运营商的官方路线查询工具。",
  ko: "환승 경로는 교통 운영사의 공식 경로 검색에서 확인해 주세요.",
  "pt-BR": "Para trajetos com baldeações, consulte um planejador oficial da operadora.",
  fr: "Pour un trajet avec correspondance, consultez le calculateur d’itinéraire officiel de l’exploitant.",
}

function straightLineKm(from, to) {
  if (![from?.latitude, from?.longitude, to?.latitude, to?.longitude].every(Number.isFinite)) return null
  const radians = (degrees) => degrees * Math.PI / 180
  const a = Math.sin(radians(to.latitude - from.latitude) / 2) ** 2
    + Math.cos(radians(from.latitude)) * Math.cos(radians(to.latitude)) * Math.sin(radians(to.longitude - from.longitude) / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

const isBikeOnlyRoute = (route) => route.segments.length > 0 && route.segments.every((leg) => leg.mode === "bike_share")

function localizedTitle(title, locale) {
  if (!title || typeof title !== "object") return ""
  return (locale === "ja" || locale === "zh-CN" ? title.ja || title.en : title.en || title.ja) || ""
}

function joinNames(names, locale) {
  return names.filter(Boolean).join(locale === "ja" || locale === "zh-CN" ? "、" : ", ")
}

export function routeDiagnosticLines(diagnostics, locale) {
  const copy = routeDiagnosticCopy[locale] || routeDiagnosticCopy.vi
  if (!diagnostics || typeof diagnostics !== "object") return []
  const origin = localizedTitle(diagnostics.origin, locale)
  const destination = localizedTitle(diagnostics.destination, locale)
  if (!origin || !destination) return []
  if (diagnostics.reason === "no_timetable" || diagnostics.reason === "no_matching_trip") {
    const lines = joinNames((diagnostics.sharedLines || []).map((line) => localizedTitle(line, locale)), locale)
    return lines ? [copy[diagnostics.reason === "no_timetable" ? "noTimetable" : "noMatchingTrip"](origin, destination, lines)] : []
  }
  if (diagnostics.reason !== "no_shared_line") return []
  const output = [copy.noSharedLine(origin, destination)]
  const transfers = Array.isArray(diagnostics.transfers) ? diagnostics.transfers : []
  if (transfers.length) {
    output.push(copy.transfers, ...transfers.map((transfer) => `- ${localizedTitle(transfer.station, locale)}: ${localizedTitle(transfer.fromLine, locale)} → ${localizedTitle(transfer.toLine, locale)}`))
  } else {
    output.push(copy.noTransfers)
  }
  output.push(copy.transferNote, transferRouteGuidance[locale] || transferRouteGuidance.en)
  return output
}

function legName(leg, locale) {
  return (locale === "ja" || locale === "zh-CN" ? leg.routeNameJa || leg.routeName : leg.routeName) || leg.mode
}

const routeIntegrityCopy = {
  vi: { calendar: "Chưa xác nhận được lịch chạy (ngày thường/cuối tuần/ngày lễ) áp dụng cho ngày này; giờ tàu có thể khác.", arrival: "Giờ đến được ước tính theo giờ tàu rời ga đến, vì nguồn không công bố giờ đến.", live: "Chưa có trạng thái vận hành trực tiếp của tuyến; giờ tàu là theo lịch." },
  en: { calendar: "The timetable calendar (weekday/weekend/holiday) for this date is not confirmed; times may differ.", arrival: "Arrival time is estimated from the train’s scheduled departure at the destination, because the source does not publish arrival times.", live: "No live operating status is available for this line; times are scheduled." },
  ja: { calendar: "この日に適用されるダイヤ（平日・土休日）を確認できないため、時刻が異なる可能性があります。", arrival: "情報源に到着時刻がないため、到着駅の発車時刻から推定しています。", live: "この路線のリアルタイム運行情報がないため、時刻は時刻表に基づきます。" },
  "zh-CN": { calendar: "无法确认该日期适用的时刻表（工作日/周末节假日），时间可能不同。", arrival: "来源未公布到达时间，到达时间根据列车在到达站的发车时间估算。", live: "该线路暂无实时运行状态，时间以时刻表为准。" },
  ko: { calendar: "이 날짜에 적용되는 시간표(평일/주말·공휴일)를 확인할 수 없어 시각이 다를 수 있습니다.", arrival: "출처에 도착 시각이 없어 도착역 출발 시각으로 추정했습니다.", live: "이 노선의 실시간 운행 정보가 없어 시각은 시간표 기준입니다." },
  "pt-BR": { calendar: "Não foi possível confirmar o calendário (dia útil/fim de semana/feriado) desta data; os horários podem variar.", arrival: "O horário de chegada é estimado pela partida do trem na estação de destino, pois a fonte não publica chegadas.", live: "Não há status operacional ao vivo para esta linha; os horários são programados." },
  fr: { calendar: "Le calendrier applicable (semaine/week-end/férié) n’est pas confirmé pour cette date ; les horaires peuvent différer.", arrival: "L’heure d’arrivée est estimée d’après le départ du train à la gare d’arrivée, la source ne publiant pas les arrivées.", live: "Aucun état d’exploitation en direct pour cette ligne ; les horaires sont théoriques." },
}

// Explains why a route is not verified. Returns null when the reason is already stated elsewhere
// (estimated duration line, or the static-schedule line for unknown live status), or "" when no
// specific reason applies.
function routeIntegrityReason(route, locale) {
  if (isBikeOnlyRoute(route)) return (bikeRouteCopy[locale] || bikeRouteCopy.vi).untimed
  const copy = routeIntegrityCopy[locale] || routeIntegrityCopy.vi
  const reasons = []
  const liveUnknown = route.segments.some((leg) => leg.realtimeStatus?.status === "unknown")
  const scheduled = route.segments.some((leg) => leg.timeBasis !== "realtime")
  // Service calendars only apply to timetabled legs; live availability legs have none.
  if (route.segments.some((leg) => leg.timeBasis !== "realtime" && leg.calendarValidated !== true)) reasons.push(copy.calendar)
  if (route.segments.some((leg) => !leg.arrivalTime && leg.estimatedArrivalTime) && !route.durationEstimated) reasons.push(copy.arrival)
  if (liveUnknown && !scheduled) reasons.push(copy.live)
  if (reasons.length) return reasons.join(" ")
  if (liveUnknown) return null
  return route.segments.every((leg) => leg.arrivalTime || leg.estimatedArrivalTime) && route.durationEstimated ? null : ""
}

const flightCopy = {
  vi: {
    statuses: { Arrived: "Đã đến nơi", Landed: "Đã hạ cánh", Departed: "Đã cất cánh", CheckIn: "Đang làm thủ tục", CheckInClose: "Đã đóng thủ tục", NowBoarding: "Đang lên máy bay", BoardingComplete: "Đã lên máy bay xong", FinalCall: "Gọi lên máy bay lần cuối", BaggageAvailable: "Đang trả hành lý", Cancelled: "Đã hủy", Delayed: "Bị trễ", OnTime: "Đúng giờ", Changed: "Có thay đổi" },
    terminal: (number) => `Nhà ga ${number}`,
    coverage: (places) => `Dữ liệu chuyến bay ODPT hiện chỉ có tại: ${places}.`,
    noRoute: (airports) => `Không có chuyến bay nào đi/đến ${airports} trong dữ liệu này.`,
    noNumber: (numbers) => `Không tìm thấy chuyến ${numbers} trong dữ liệu này.`,
    needDetails: "Hãy cho biết số hiệu chuyến bay (ví dụ NH123) hoặc sân bay đi/đến.",
    checkAirline: "Với chuyến bay không có trong dữ liệu này, vui lòng kiểm tra trên trang web của hãng bay hoặc sân bay.",
    estimated: "Dự kiến mới",
    delay: (minutes) => `Trễ ${minutes} phút`,
    noDisruptions: (checked, threshold) => `Không có chuyến nào được báo hủy hoặc trễ từ ${threshold} phút trở lên trong ${checked} chuyến phù hợp.`,
    disruptions: (count, checked, threshold) => `${count}/${checked} chuyến phù hợp được báo hủy hoặc trễ từ ${threshold} phút trở lên:`,
    askNumber: "Để kiểm tra đúng chuyến của bạn, hãy cho biết số hiệu chuyến bay (ví dụ NH123).",
  },
  en: {
    statuses: { Arrived: "Arrived", Landed: "Landed", Departed: "Departed", CheckIn: "Check-in open", CheckInClose: "Check-in closed", NowBoarding: "Now boarding", BoardingComplete: "Boarding complete", FinalCall: "Final call", BaggageAvailable: "Baggage on belt", Cancelled: "Cancelled", Delayed: "Delayed", OnTime: "On time", Changed: "Changed" },
    terminal: (number) => `Terminal ${number}`,
    coverage: (places) => `ODPT flight data currently covers only: ${places}.`,
    noRoute: (airports) => `No flights to or from ${airports} are in this data.`,
    noNumber: (numbers) => `Flight ${numbers} was not found in this data.`,
    needDetails: "Please give the flight number (e.g. NH123) or the departure/arrival airport.",
    checkAirline: "For flights not in this data, please check the airline’s or airport’s website.",
    estimated: "Estimated",
    delay: (minutes) => `${minutes} min late`,
    noDisruptions: (checked, threshold) => `None of the ${checked} matching flights is reported cancelled or ${threshold}+ minutes late.`,
    disruptions: (count, checked, threshold) => `${count} of ${checked} matching flights are reported cancelled or ${threshold}+ minutes late:`,
    askNumber: "To check your own flight, please give its flight number (e.g. NH123).",
  },
  ja: {
    statuses: { Arrived: "到着済み", Landed: "着陸済み", Departed: "出発済み", CheckIn: "搭乗手続き中", CheckInClose: "搭乗手続き終了", NowBoarding: "搭乗中", BoardingComplete: "搭乗終了", FinalCall: "最終案内", BaggageAvailable: "手荷物受取中", Cancelled: "欠航", Delayed: "遅延", OnTime: "定刻", Changed: "変更あり" },
    terminal: (number) => `第${number}ターミナル`,
    coverage: (places) => `ODPTの航空便データは現在、${places}のみが対象です。`,
    noRoute: (airports) => `${airports}発着の便はこのデータにありません。`,
    noNumber: (numbers) => `${numbers}便はこのデータに見つかりませんでした。`,
    needDetails: "便名（例：NH123）または出発・到着空港を教えてください。",
    checkAirline: "このデータにない便は、航空会社または空港のウェブサイトでご確認ください。",
    estimated: "見込み",
    delay: (minutes) => `${minutes}分遅れ`,
    noDisruptions: (checked, threshold) => `該当する${checked}便のうち、欠航や${threshold}分以上の遅れが報告されている便はありません。`,
    disruptions: (count, checked, threshold) => `該当する${checked}便のうち${count}便で欠航または${threshold}分以上の遅れが報告されています：`,
    askNumber: "ご自身の便を確認するには、便名（例：NH123）を教えてください。",
  },
  "zh-CN": {
    statuses: { Arrived: "已到达", Landed: "已降落", Departed: "已起飞", CheckIn: "值机中", CheckInClose: "值机已截止", NowBoarding: "正在登机", BoardingComplete: "登机结束", FinalCall: "最后登机提醒", BaggageAvailable: "行李提取中", Cancelled: "已取消", Delayed: "延误", OnTime: "准点", Changed: "有变更" },
    terminal: (number) => `${number}号航站楼`,
    coverage: (places) => `ODPT 航班数据目前仅涵盖：${places}。`,
    noRoute: (airports) => `此数据中没有往返${airports}的航班。`,
    noNumber: (numbers) => `此数据中未找到航班 ${numbers}。`,
    needDetails: "请提供航班号（例如 NH123）或出发/到达机场。",
    checkAirline: "不在此数据中的航班，请查看航空公司或机场网站。",
    estimated: "预计",
    delay: (minutes) => `延误${minutes}分钟`,
    noDisruptions: (checked, threshold) => `在${checked}个相关航班中，没有报告取消或延误${threshold}分钟以上的航班。`,
    disruptions: (count, checked, threshold) => `${checked}个相关航班中有${count}个报告取消或延误${threshold}分钟以上：`,
    askNumber: "如需查询您的航班，请提供航班号（例如 NH123）。",
  },
  ko: {
    statuses: { Arrived: "도착", Landed: "착륙", Departed: "출발함", CheckIn: "탑승 수속 중", CheckInClose: "탑승 수속 마감", NowBoarding: "탑승 중", BoardingComplete: "탑승 마감", FinalCall: "최종 탑승 안내", BaggageAvailable: "수하물 수취 중", Cancelled: "결항", Delayed: "지연", OnTime: "정시", Changed: "변경" },
    terminal: (number) => `제${number}터미널`,
    coverage: (places) => `ODPT 항공편 데이터는 현재 ${places}만 포함합니다.`,
    noRoute: (airports) => `이 데이터에는 ${airports} 출발·도착 항공편이 없습니다.`,
    noNumber: (numbers) => `이 데이터에서 ${numbers} 편을 찾을 수 없습니다.`,
    needDetails: "항공편 번호(예: NH123) 또는 출발/도착 공항을 알려 주세요.",
    checkAirline: "이 데이터에 없는 항공편은 항공사나 공항 웹사이트에서 확인해 주세요.",
    estimated: "예상",
    delay: (minutes) => `${minutes}분 지연`,
    noDisruptions: (checked, threshold) => `해당 항공편 ${checked}편 중 결항되거나 ${threshold}분 이상 지연된 것으로 보고된 항공편은 없습니다.`,
    disruptions: (count, checked, threshold) => `해당 항공편 ${checked}편 중 ${count}편이 결항 또는 ${threshold}분 이상 지연으로 보고되었습니다:`,
    askNumber: "본인 항공편을 확인하려면 항공편 번호(예: NH123)를 알려 주세요.",
  },
  "pt-BR": {
    statuses: { Arrived: "Chegou", Landed: "Pousou", Departed: "Decolou", CheckIn: "Check-in aberto", CheckInClose: "Check-in encerrado", NowBoarding: "Embarque em andamento", BoardingComplete: "Embarque encerrado", FinalCall: "Última chamada", BaggageAvailable: "Bagagem na esteira", Cancelled: "Cancelado", Delayed: "Atrasado", OnTime: "No horário", Changed: "Alterado" },
    terminal: (number) => `Terminal ${number}`,
    coverage: (places) => `Os dados de voos da ODPT cobrem atualmente apenas: ${places}.`,
    noRoute: (airports) => `Não há voos de ou para ${airports} nestes dados.`,
    noNumber: (numbers) => `O voo ${numbers} não foi encontrado nestes dados.`,
    needDetails: "Informe o número do voo (ex.: NH123) ou o aeroporto de partida/chegada.",
    checkAirline: "Para voos fora destes dados, consulte o site da companhia aérea ou do aeroporto.",
    estimated: "Estimado",
    delay: (minutes) => `${minutes} min de atraso`,
    noDisruptions: (checked, threshold) => `Nenhum dos ${checked} voos correspondentes tem cancelamento ou atraso de ${threshold}+ minutos informado.`,
    disruptions: (count, checked, threshold) => `${count} de ${checked} voos correspondentes têm cancelamento ou atraso de ${threshold}+ minutos informado:`,
    askNumber: "Para verificar o seu voo, informe o número do voo (ex.: NH123).",
  },
  fr: {
    statuses: { Arrived: "Arrivé", Landed: "Atterri", Departed: "Parti", CheckIn: "Enregistrement ouvert", CheckInClose: "Enregistrement clos", NowBoarding: "Embarquement en cours", BoardingComplete: "Embarquement terminé", FinalCall: "Dernier appel", BaggageAvailable: "Bagages disponibles", Cancelled: "Annulé", Delayed: "Retardé", OnTime: "À l’heure", Changed: "Modifié" },
    terminal: (number) => `Terminal ${number}`,
    coverage: (places) => `Les données de vols ODPT couvrent actuellement uniquement : ${places}.`,
    noRoute: (airports) => `Aucun vol au départ ou à destination de ${airports} dans ces données.`,
    noNumber: (numbers) => `Le vol ${numbers} est introuvable dans ces données.`,
    needDetails: "Indiquez le numéro de vol (ex. NH123) ou l’aéroport de départ/d’arrivée.",
    checkAirline: "Pour les vols absents de ces données, consultez le site de la compagnie aérienne ou de l’aéroport.",
    estimated: "Estimé",
    delay: (minutes) => `${minutes} min de retard`,
    noDisruptions: (checked, threshold) => `Aucun des ${checked} vols correspondants n’est signalé annulé ou en retard de ${threshold} min ou plus.`,
    disruptions: (count, checked, threshold) => `${count} des ${checked} vols correspondants sont signalés annulés ou en retard de ${threshold} min ou plus :`,
    askNumber: "Pour vérifier votre vol, indiquez son numéro (ex. NH123).",
  },
}

function flightAirportName(airport, locale) {
  if (!airport) return ""
  const name = locale === "ja" ? airport.ja || airport.en : airport.en || airport.ja
  if (!name || name === airport.code) return airport.code || ""
  if (name.includes(airport.code)) return name
  if (/\)$/.test(name)) return `${name.slice(0, -1)}, ${airport.code})`
  if (/）$/.test(name)) return `${name.slice(0, -1)}・${airport.code}）`
  return /[()（）]/.test(name) ? `${name} ${airport.code}` : `${name} (${airport.code})`
}

function flightTerminalName(terminal, locale) {
  const number = /^Terminal(\w+)$/.exec(String(terminal || ""))?.[1]
  return number ? (flightCopy[locale] || flightCopy.vi).terminal(number) : terminal || ""
}

function flightRoute(record, locale) {
  const [from, to] = record.type === "arrival" ? [record.remoteAirport, record.localAirport] : [record.localAirport, record.remoteAirport]
  return `${flightAirportName(from, locale)} → ${flightAirportName(to, locale)}`
}

function flightLines(payload, labels, locale) {
  const copy = flightCopy[locale] || flightCopy.vi
  const records = Array.isArray(payload.records) ? payload.records : []
  if (records.length) {
    const lines = []
    const summary = payload.disruptionSummary
    if (summary) lines.push(summary.disrupted ? copy.disruptions(summary.disrupted, summary.checked, summary.thresholdMinutes) : copy.noDisruptions(summary.checked, summary.thresholdMinutes))
    lines.push(...records.slice(0, 8).map((record) => [
      record.flightNumbers?.join(" / ") || labels.unknown,
      flightRoute(record, locale),
      record.terminal && flightTerminalName(record.terminal, locale),
      `${labels.scheduled}: ${formatEvidenceDateTime(record.scheduledTime, locale) || labels.unknown}`,
      record.actualTime
        ? `${labels.actual}: ${formatEvidenceDateTime(record.actualTime, locale)}`
        : record.estimatedTime && `${copy.estimated}: ${formatEvidenceDateTime(record.estimatedTime, locale)}`,
      Number.isInteger(record.delayMinutes) && record.delayMinutes >= 15 && copy.delay(record.delayMinutes),
      record.status && (copy.statuses[record.status] || record.status),
    ].filter(Boolean).join(" · ")))
    const updatedAt = records.map((record) => record.updatedAt).filter(Boolean).sort().at(-1)
    if (updatedAt) lines.push(`${labels.updated}: ${formatEvidenceDateTime(updatedAt, locale)}`)
    if (payload.needsFlightNumber) lines.push(copy.askNumber)
    return lines
  }
  const coverage = Array.isArray(payload.coverage) ? payload.coverage : []
  const coveredCodes = new Set(coverage.map((airport) => airport.code))
  const places = coverage.map((airport) => {
    const terminals = [...(airport.terminals || [])].sort().map((terminal) => flightTerminalName(terminal, locale))
    return terminals.length ? `${flightAirportName(airport, locale)} · ${terminals.join(", ")}` : flightAirportName(airport, locale)
  }).join("; ")
  const uncovered = (payload.requestedAirports || []).filter((airport) => airport?.code && !coveredCodes.has(airport.code))
  const lines = []
  if (payload.requestedFlightNumbers?.length) lines.push(copy.noNumber(payload.requestedFlightNumbers.join(", ")))
  else if (uncovered.length) lines.push(copy.noRoute(uncovered.map((airport) => flightAirportName(airport, locale)).join(", ")))
  else if (!payload.requestedAirports?.length) lines.push(copy.needDetails)
  else lines.push(labels.unknown)
  if (places) lines.push(copy.coverage(places))
  if (payload.requestedFlightNumbers?.length || uncovered.length) lines.push(copy.checkAirline)
  return lines
}

const bikeCopy = {
  vi: { nearStation: (name) => `Điểm xe đạp chia sẻ gần ga ${name}:`, nearPlace: (name) => `Điểm xe đạp chia sẻ gần ${name}:`, sources: { ODPT: "tọa độ ga ODPT", "OpenStreetMap Nominatim": "vị trí OpenStreetMap" }, radius: (km, source) => `Trong bán kính ${km} km theo đường chim bay (mốc: ${source}); quãng đường đi bộ thực tế dài hơn.`, none: (name, km, providers) => `Không tìm thấy điểm ${providers} nào trong bán kính ${km} km quanh ${name}.`, needLocation: (providers) => `Hãy cho biết ga hoặc địa điểm (ví dụ “xe đạp chia sẻ gần ga Shibuya”) để tôi liệt kê các điểm ${providers} gần nhất kèm số xe hiện có.`, notRenting: "hiện không cho thuê", notReturning: "hiện không nhận trả xe", nearestBikes: "Điểm gần nhất còn xe", nearestDocks: "Điểm gần nhất còn chỗ trả", unreported: (count) => `${count} điểm khác gần đó hiện không báo trạng thái trực tiếp nên không được liệt kê.` },
  en: { nearStation: (name) => `Bike-share ports near ${name} Station:`, nearPlace: (name) => `Bike-share ports near ${name}:`, sources: { ODPT: "ODPT station coordinates", "OpenStreetMap Nominatim": "OpenStreetMap location" }, radius: (km, source) => `Within ${km} km in a straight line (reference: ${source}); walking distances are longer.`, none: (name, km, providers) => `No ${providers} ports were found within ${km} km of ${name}.`, needLocation: (providers) => `Tell me a station or place (for example “bike share near Shibuya Station”) and I will list the nearest ${providers} ports with live availability.`, notRenting: "not renting now", notReturning: "not accepting returns now", nearestBikes: "Nearest port with bikes", nearestDocks: "Nearest port with free docks", unreported: (count) => `${count} other nearby ${count === 1 ? "port is" : "ports are"} not reporting live status and ${count === 1 ? "is" : "are"} not listed.` },
  ja: { nearStation: (name) => `${name}駅周辺のシェアサイクルポート:`, nearPlace: (name) => `${name}周辺のシェアサイクルポート:`, sources: { ODPT: "ODPTの駅座標", "OpenStreetMap Nominatim": "OpenStreetMapの位置" }, radius: (km, source) => `直線距離${km}km以内（基準: ${source}）。実際の徒歩距離はこれより長くなります。`, none: (name, km, providers) => `${name}から${km}km以内に${providers}のポートは見つかりませんでした。`, needLocation: (providers) => `駅名や場所（例:「渋谷駅の近くのシェアサイクル」）を教えていただければ、近くの${providers}のポートと現在の台数をお知らせします。`, notRenting: "現在貸出停止", notReturning: "現在返却不可", nearestBikes: "自転車がある最寄りのポート", nearestDocks: "返却できる最寄りのポート", unreported: (count) => `近くの他の${count}か所のポートは現在の状況を報告していないため、表示していません。` },
  "zh-CN": { nearStation: (name) => `${name}站附近的共享单车站点：`, nearPlace: (name) => `${name}附近的共享单车站点：`, sources: { ODPT: "ODPT 车站坐标", "OpenStreetMap Nominatim": "OpenStreetMap 位置" }, radius: (km, source) => `直线距离 ${km} 公里以内（参考：${source}）；实际步行距离更长。`, none: (name, km, providers) => `${name} ${km} 公里范围内未找到 ${providers} 站点。`, needLocation: (providers) => `请告诉我车站或地点（例如“涩谷站附近的共享单车”），我会列出最近的 ${providers} 站点及实时车辆数。`, notRenting: "目前暂停借车", notReturning: "目前无法还车", nearestBikes: "最近的有车站点", nearestDocks: "最近的可还车站点", unreported: (count) => `附近另有 ${count} 个站点目前未报告实时状态，未列出。` },
  ko: { nearStation: (name) => `${name}역 근처 공유 자전거 대여소:`, nearPlace: (name) => `${name} 근처 공유 자전거 대여소:`, sources: { ODPT: "ODPT 역 좌표", "OpenStreetMap Nominatim": "OpenStreetMap 위치" }, radius: (km, source) => `직선거리 ${km}km 이내(기준: ${source}). 실제 도보 거리는 더 깁니다.`, none: (name, km, providers) => `${name} 반경 ${km}km 이내에서 ${providers} 대여소를 찾지 못했습니다.`, needLocation: (providers) => `역이나 장소(예: “시부야역 근처 공유 자전거”)를 알려 주시면 가까운 ${providers} 대여소와 실시간 대수를 안내해 드립니다.`, notRenting: "현재 대여 불가", notReturning: "현재 반납 불가", nearestBikes: "자전거가 있는 가장 가까운 대여소", nearestDocks: "반납 가능한 가장 가까운 대여소", unreported: (count) => `근처의 다른 대여소 ${count}곳은 실시간 상태를 보고하지 않아 표시하지 않았습니다.` },
  "pt-BR": { nearStation: (name) => `Estações de bicicleta compartilhada perto da estação ${name}:`, nearPlace: (name) => `Estações de bicicleta compartilhada perto de ${name}:`, sources: { ODPT: "coordenadas da estação na ODPT", "OpenStreetMap Nominatim": "localização do OpenStreetMap" }, radius: (km, source) => `Até ${km} km em linha reta (referência: ${source}); a distância a pé é maior.`, none: (name, km, providers) => `Nenhuma estação ${providers} foi encontrada a até ${km} km de ${name}.`, needLocation: (providers) => `Informe uma estação ou lugar (por exemplo “bicicleta perto da estação Shibuya”) e eu listo as estações ${providers} mais próximas com disponibilidade ao vivo.`, notRenting: "sem aluguel no momento", notReturning: "sem devolução no momento", nearestBikes: "Estação mais próxima com bicicletas", nearestDocks: "Estação mais próxima com vagas", unreported: (count) => `${count} ${count === 1 ? "outra estação próxima não informa" : "outras estações próximas não informam"} o status ao vivo e ${count === 1 ? "não foi listada" : "não foram listadas"}.` },
  fr: { nearStation: (name) => `Stations de vélos partagés près de la gare de ${name} :`, nearPlace: (name) => `Stations de vélos partagés près de ${name} :`, sources: { ODPT: "coordonnées de la gare ODPT", "OpenStreetMap Nominatim": "position OpenStreetMap" }, radius: (km, source) => `À moins de ${km} km à vol d’oiseau (référence : ${source}) ; la distance à pied est plus longue.`, none: (name, km, providers) => `Aucune station ${providers} trouvée à moins de ${km} km de ${name}.`, needLocation: (providers) => `Indiquez une gare ou un lieu (par exemple « vélo près de la gare de Shibuya ») et je listerai les stations ${providers} les plus proches avec leur disponibilité en direct.`, notRenting: "location suspendue", notReturning: "retour impossible", nearestBikes: "Station la plus proche avec des vélos", nearestDocks: "Station la plus proche avec des places libres", unreported: (count) => `${count} autre${count === 1 ? " station proche ne transmet" : "s stations proches ne transmettent"} pas d’état en direct et ${count === 1 ? "n’est pas listée" : "ne sont pas listées"}.` },
}

function bikeDistance(kilometres, locale) {
  if (!Number.isFinite(kilometres)) return null
  if (kilometres < 1) return `~${Math.max(10, Math.round(kilometres * 100) * 10)} m`
  return `~${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(kilometres)} km`
}

function bikeAnchorName(anchor, locale) {
  return englishStationNameLocales.has(locale) ? anchor.name?.en || anchor.name?.ja : anchor.name?.ja || anchor.name?.en
}

function bikeLines(payload, labels, locale, now) {
  const copy = bikeCopy[locale] || bikeCopy.vi
  const records = Array.isArray(payload.records) ? payload.records : []
  const providers = Array.isArray(payload.providers) && payload.providers.length ? payload.providers.join(" / ") : "GBFS"
  const anchor = payload.anchor
  const lines = []
  if (payload.status === "needs_information") return [copy.needLocation(providers)]
  if (anchor) {
    const name = bikeAnchorName(anchor, locale)
    if (!records.length) return [copy.none(name, payload.radiusKm, providers)]
    lines.push(anchor.type === "station" ? copy.nearStation(name) : copy.nearPlace(name))
  }
  for (const record of records.slice(0, 9)) {
    const fresh = sourceFreshness(record.sourceTimestamp, { now, validUntil: record.expiresAt }) === "fresh"
    const heading = [record.nearestAvailable && (payload.need === "docks" ? copy.nearestDocks : copy.nearestBikes), record.name, bikeDistance(record.distanceKm, locale), record.provider].filter(Boolean).join(" · ")
    const flags = fresh ? [record.isRenting === false && copy.notRenting, record.isReturning === false && copy.notReturning].filter(Boolean) : []
    lines.push(`${heading}: ${labels.bikes}: ${fresh ? record.bikesAvailable ?? labels.unknown : labels.unknown}; ${labels.docks}: ${fresh ? record.docksAvailable ?? labels.unknown : labels.unknown}${flags.length ? ` (${flags.join(", ")})` : ""}`)
  }
  if (!records.length) return [labels.unknown]
  const updatedAt = records.map((record) => record.sourceTimestamp).filter(Boolean).sort().at(-1)
  if (updatedAt) lines.push(`${labels.updated}: ${formatEvidenceDateTime(updatedAt, locale)}`)
  if (anchor) lines.push(copy.radius(payload.radiusKm, copy.sources[anchor.source] || anchor.source))
  if (Number.isInteger(payload.unreportedCount) && payload.unreportedCount > 0) lines.push(copy.unreported(payload.unreportedCount))
  return lines
}

export function formatEvidenceDateTime(value, locale = "vi") {
  if (typeof value !== "string" || !value) return value
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (dateOnly) {
    const date = new Date(`${value}T00:00:00Z`)
    return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(date)
  }
  const timeOnly = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d)?$/.exec(value)
  if (timeOnly) {
    const date = new Date(`2000-01-01T${timeOnly[1]}:${timeOnly[2]}:00+09:00`)
    return new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: evidenceTimeZone, hourCycle: "h23" }).format(date)
  }
  const timestamp = new Date(value)
  if (!Number.isFinite(timestamp.getTime())) return value
  return new Intl.DateTimeFormat(locale, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: evidenceTimeZone,
    timeZoneName: "short",
  }).format(timestamp)
}

const copy = {
  vi: { assistant: "Trợ lý AI", sources: "Nguồn dữ liệu", settings: "Cài đặt / Tùy chọn", prompt: "Bạn muốn biết điều gì về giao thông công cộng?", suggestions: ["Đi từ Shinjuku đến Shibuya bằng tàu như thế nào?", "Từ ga Tokyo đến sân bay Narita đi bằng cách nào?", "Đi từ Shinjuku đến Tokyo mất bao lâu và giá vé bao nhiêu?"], checking: "Đang kiểm tra dữ liệu giao thông mới nhất...", viewEvidence: "Xem nguồn", source: "Nguồn", type: "Loại dữ liệu", updated: "Cập nhật nguồn", retrieved: "Thời điểm truy xuất", state: "Trạng thái dữ liệu", limitations: "Giới hạn", unavailable: "Hiện không thể xác minh thông tin từ nguồn giao thông.", unknown: "Nguồn hiện tại chưa đủ để xác định trạng thái.", stale: "Thông tin nguồn đã cũ; không thể xác nhận trạng thái hiện tại.", incomplete: "Dữ liệu chưa đủ để xác minh hành trình.", delayUnknown: "Nguồn không cung cấp số phút trễ đã xác minh.", delay: "Số phút trễ", original: "Ghi chú gốc từ nguồn", static: "Lịch tĩnh, không phải xác nhận vận hành trực tiếp", serviceDate: "Ngày phục vụ", accessibility: "Nguồn hiện tại không cung cấp thông tin tiếp cận đã xác minh.", missing: "Vui lòng bổ sung điểm đi hoặc điểm đến.", empty: "Chưa có evidence cho cuộc hội thoại này.", error: "Không thể kết nối nguồn dữ liệu. Vui lòng thử lại.", bikes: "Xe có sẵn", docks: "Chỗ trả xe", scheduled: "Giờ dự kiến", actual: "Giờ thực tế", station: "Ga / điểm dừng", noAlternative: "Hiện chưa xác lập được phương án thay thế đã xác minh." },
  en: { assistant: "AI Assistant", sources: "Evidence / Sources", settings: "Settings / Preferences", prompt: "What would you like to know about public transportation?", suggestions: ["What is the current train status?", "Is the Yamanote Line delayed?", "Is stroller accessibility information available?"], checking: "Checking the latest transportation information...", viewEvidence: "View evidence", source: "Source", type: "Data type", updated: "Source updated", retrieved: "Retrieved", state: "Data status", limitations: "Limitations", unavailable: "Transportation source information cannot currently be verified.", unknown: "The current source does not establish the status.", stale: "The source information is stale; current status cannot be confirmed.", incomplete: "The data is insufficient to verify this journey.", delayUnknown: "The source does not provide a verified delay duration.", delay: "Delay minutes", original: "Original source notice", static: "Static schedule, not a live operational confirmation", serviceDate: "Service date", accessibility: "Verified accessibility information is unavailable from the current source.", missing: "Please provide the missing origin or destination.", empty: "No evidence is available for this conversation yet.", error: "Unable to connect to the data source. Please try again.", bikes: "Available bikes", docks: "Available docks", scheduled: "Scheduled time", actual: "Actual time", station: "Station / stop", noAlternative: "A verified alternative cannot currently be established." },
  ja: { assistant: "AIアシスタント", sources: "根拠 / 情報源", settings: "設定 / 移動設定", prompt: "公共交通について何を知りたいですか？", suggestions: ["新宿駅から東京駅までの行き方を教えてください", "山手線の運行状況を教えてください", "東京駅から成田空港までのおすすめの行き方を教えてください"], checking: "最新の交通情報を確認しています...", viewEvidence: "根拠を見る", source: "情報源", type: "データ種別", updated: "情報源の更新時刻", retrieved: "取得時刻", state: "データ状態", limitations: "制約", unavailable: "現在、交通情報源の情報を確認できません。", unknown: "現在の情報源から運行状態を確定できません。", stale: "情報が古いため、現在の運行状態を確認できません。", incomplete: "この経路を確認するにはデータが不足しています。", delayUnknown: "現在の情報源から遅延時間を確認できません。", delay: "遅延分数", original: "情報源の原文", static: "静的な時刻表であり、現在の運航を保証するものではありません", serviceDate: "運行日", accessibility: "現在の情報源に確認済みのアクセシビリティ情報はありません。", missing: "不足している出発地または目的地を指定してください。", empty: "この会話の根拠はまだありません。", error: "情報源に接続できません。もう一度お試しください。", bikes: "利用可能な自転車", docks: "返却可能なポート", scheduled: "予定時刻", actual: "実績時刻", station: "駅 / 停留所", noAlternative: "現在、確認済みの代替経路を確立できません。" },
  "zh-CN": { assistant: "AI 助手", sources: "证据 / 来源", settings: "设置 / 出行偏好", prompt: "您想了解哪些公共交通信息？", suggestions: ["当前列车运行状况如何？", "山手线目前晚点吗？", "有婴儿车无障碍信息吗？"], checking: "正在检查最新交通信息...", viewEvidence: "查看证据", source: "来源", type: "数据类型", updated: "来源更新时间", retrieved: "获取时间", state: "数据状态", limitations: "限制", unavailable: "目前无法验证交通来源信息。", unknown: "当前来源无法确定运行状态。", stale: "来源信息已过期，无法确认当前状态。", incomplete: "数据不足以验证此行程。", delayUnknown: "来源未提供已验证的延误时长。", delay: "延误分钟数", original: "来源原文", static: "静态时刻表，不是实时运营确认", serviceDate: "服务日期", accessibility: "当前来源没有已验证的无障碍信息。", missing: "请提供缺失的出发地或目的地。", empty: "此对话暂无证据。", error: "无法连接数据来源，请重试。", bikes: "可用自行车", docks: "可用还车位", scheduled: "计划时间", actual: "实际时间", station: "车站 / 站点", noAlternative: "目前无法确立已验证的替代路线。" },
  ko: { assistant: "AI 도우미", sources: "근거 / 출처", settings: "설정 / 이동 환경설정", prompt: "대중교통에 대해 무엇이 궁금하신가요?", suggestions: ["현재 열차 운행 상태는 어떤가요?", "야마노테선이 지연 중인가요?", "유모차 접근성 정보가 있나요?"], checking: "최신 교통 정보를 확인하고 있습니다...", viewEvidence: "근거 보기", source: "출처", type: "데이터 유형", updated: "출처 갱신", retrieved: "조회 시각", state: "데이터 상태", limitations: "제약", unavailable: "현재 교통 출처 정보를 확인할 수 없습니다.", unknown: "현재 출처로 운행 상태를 확정할 수 없습니다.", stale: "출처 정보가 오래되어 현재 상태를 확인할 수 없습니다.", incomplete: "이 여정을 확인하기에 데이터가 부족합니다.", delayUnknown: "출처에 확인된 지연 시간이 없습니다.", delay: "지연 시간(분)", original: "출처 원문", static: "정적 시간표이며 현재 운행 확인이 아닙니다", serviceDate: "운행일", accessibility: "현재 출처에 확인된 접근성 정보가 없습니다.", missing: "누락된 출발지 또는 목적지를 입력해 주세요.", empty: "이 대화의 근거가 아직 없습니다.", error: "데이터 출처에 연결할 수 없습니다. 다시 시도해 주세요.", bikes: "이용 가능한 자전거", docks: "반납 가능한 거치대", scheduled: "예정 시각", actual: "실제 시각", station: "역 / 정류장", noAlternative: "현재 확인된 대체 경로를 확립할 수 없습니다." },
  "pt-BR": { assistant: "Assistente de IA", sources: "Evidências / Fontes", settings: "Configurações / Preferências", prompt: "O que deseja saber sobre transporte público?", suggestions: ["Qual é o status atual dos trens?", "A Linha Yamanote está atrasada?", "Há informações de acessibilidade para carrinhos de bebê?"], checking: "Verificando as informações de transporte mais recentes...", viewEvidence: "Ver evidências", source: "Fonte", type: "Tipo de dados", updated: "Atualização da fonte", retrieved: "Consulta", state: "Estado dos dados", limitations: "Limitações", unavailable: "Não foi possível verificar as informações da fonte de transporte.", unknown: "A fonte atual não estabelece o status.", stale: "A informação está desatualizada; não é possível confirmar o status atual.", incomplete: "Os dados são insuficientes para verificar este trajeto.", delayUnknown: "A fonte não fornece uma duração de atraso verificada.", delay: "Atraso em minutos", original: "Aviso original da fonte", static: "Horário estático, não uma confirmação operacional ao vivo", serviceDate: "Data do serviço", accessibility: "A fonte atual não fornece acessibilidade verificada.", missing: "Informe a origem ou o destino que falta.", empty: "Ainda não há evidências nesta conversa.", error: "Não foi possível conectar à fonte. Tente novamente.", bikes: "Bicicletas disponíveis", docks: "Vagas disponíveis", scheduled: "Horário previsto", actual: "Horário real", station: "Estação / parada", noAlternative: "Não é possível estabelecer uma alternativa verificada agora." },
  fr: { assistant: "Assistant IA", sources: "Preuves / Sources", settings: "Paramètres / Préférences", prompt: "Que souhaitez-vous savoir sur les transports publics ?", suggestions: ["Quel est l’état actuel du trafic ferroviaire ?", "La ligne Yamanote est-elle retardée ?", "Des informations d’accessibilité pour poussettes sont-elles disponibles ?"], checking: "Vérification des dernières informations de transport...", viewEvidence: "Voir les preuves", source: "Source", type: "Type de données", updated: "Mise à jour source", retrieved: "Consultation", state: "État des données", limitations: "Limites", unavailable: "Les informations de la source ne peuvent pas être vérifiées actuellement.", unknown: "La source actuelle ne permet pas de déterminer l’état.", stale: "Les données sont anciennes ; l’état actuel ne peut pas être confirmé.", incomplete: "Les données sont insuffisantes pour vérifier ce trajet.", delayUnknown: "La source ne fournit pas de durée de retard vérifiée.", delay: "Retard en minutes", original: "Avis original de la source", static: "Horaire statique, pas une confirmation opérationnelle en direct", serviceDate: "Date du service", accessibility: "La source ne fournit pas d’informations d’accessibilité vérifiées.", missing: "Précisez le départ ou la destination manquante.", empty: "Aucune preuve n’est encore disponible pour cette conversation.", error: "Connexion à la source impossible. Réessayez.", bikes: "Vélos disponibles", docks: "Places disponibles", scheduled: "Horaire prévu", actual: "Horaire réel", station: "Gare / arrêt", noAlternative: "Une alternative vérifiée ne peut pas être établie actuellement." },
}

const experienceCopy = {
  vi: { trust: "Câu trả lời dựa trên dữ liệu giao thông công cộng hiện có.", retry: "Thử lại", close: "Đóng", followup: "Hỏi tiếp", subject: "Tuyến / địa điểm", claim: "Dữ liệu hỗ trợ câu trả lời", timeout: "Không lấy được thông tin mới nhất trong thời gian cho phép. Vui lòng thử lại.", translating: "Đang dịch văn bản nguồn...", dataStates: { VERIFIED: "Đã kiểm chứng", INCOMPLETE: "Thông tin chưa đầy đủ", UNKNOWN: "Chưa thể xác định", UNAVAILABLE: "Dữ liệu không khả dụng", STALE: "Thông tin có thể đã cũ", SIMULATION: "Mô phỏng" }, dataTypes: { railway_status: "Trạng thái tàu", bus_information: "Thông tin xe buýt", flight_information: "Thông tin chuyến bay", ferry_catalogue: "Lịch phà từ nguồn", normalized_routes: "Hành trình", station_catalogue: "Thông tin ga", bike_information: "Xe đạp chia sẻ", accessibility: "Thông tin tiếp cận", demand_catalogue: "Dịch vụ theo nhu cầu", unknown: "Chưa xác định" } },
  en: { trust: "Answers are based on available transportation open data.", retry: "Try again", close: "Close", followup: "Ask a follow-up", subject: "Line / place", claim: "Source facts supporting this answer", timeout: "The latest information could not be retrieved in time. Please try again.", translating: "Translating source text...", dataStates: { VERIFIED: "Verified", INCOMPLETE: "Information is incomplete", UNKNOWN: "Unable to determine", UNAVAILABLE: "Data currently unavailable", STALE: "Information may be outdated", SIMULATION: "Simulation" }, dataTypes: { railway_status: "Train status", bus_information: "Bus information", flight_information: "Flight information", ferry_catalogue: "Source ferry schedule", normalized_routes: "Journey", station_catalogue: "Station information", bike_information: "Bike-share availability", accessibility: "Accessibility information", demand_catalogue: "Demand service catalogue", unknown: "Unknown" } },
  ja: { trust: "利用可能な公共交通オープンデータをもとに回答します。", retry: "再試行", close: "閉じる", followup: "続けて質問", subject: "路線 / 場所", claim: "回答を裏付ける情報源のデータ", timeout: "時間内に最新情報を取得できませんでした。もう一度お試しください。", translating: "情報源の文を翻訳しています...", dataStates: { VERIFIED: "確認済み", INCOMPLETE: "情報が不完全です", UNKNOWN: "確認できません", UNAVAILABLE: "データを利用できません", STALE: "情報が古い可能性があります", SIMULATION: "シミュレーション" }, dataTypes: { railway_status: "鉄道運行情報", bus_information: "バス情報", flight_information: "航空便情報", ferry_catalogue: "情報源のフェリー時刻表", normalized_routes: "経路", station_catalogue: "駅情報", bike_information: "シェアサイクル", accessibility: "アクセシビリティ情報", demand_catalogue: "デマンド交通情報", unknown: "不明" } },
  "zh-CN": { trust: "回答基于当前可用的公共交通开放数据。", retry: "重试", close: "关闭", followup: "继续提问", subject: "线路 / 地点", claim: "支持此回答的来源数据", timeout: "未能及时获取最新信息，请重试。", translating: "正在翻译来源文本...", dataStates: { VERIFIED: "已验证", INCOMPLETE: "信息不完整", UNKNOWN: "无法确定", UNAVAILABLE: "数据暂不可用", STALE: "信息可能已过期", SIMULATION: "模拟" }, dataTypes: { railway_status: "列车状态", bus_information: "公交信息", flight_information: "航班信息", ferry_catalogue: "来源渡轮时刻表", normalized_routes: "行程", station_catalogue: "车站信息", bike_information: "共享单车", accessibility: "无障碍信息", demand_catalogue: "需求响应交通", unknown: "未知" } },
  ko: { trust: "답변은 이용 가능한 대중교통 오픈 데이터를 기반으로 합니다.", retry: "다시 시도", close: "닫기", followup: "후속 질문", subject: "노선 / 장소", claim: "이 답변을 뒷받침하는 출처 데이터", timeout: "최신 정보를 제때 가져오지 못했습니다. 다시 시도해 주세요.", translating: "출처 텍스트를 번역하고 있습니다...", dataStates: { VERIFIED: "확인됨", INCOMPLETE: "정보가 불완전합니다", UNKNOWN: "확인할 수 없습니다", UNAVAILABLE: "데이터를 사용할 수 없습니다", STALE: "정보가 오래되었을 수 있습니다", SIMULATION: "시뮬레이션" }, dataTypes: { railway_status: "열차 상태", bus_information: "버스 정보", flight_information: "항공편 정보", ferry_catalogue: "출처 페리 시간표", normalized_routes: "여정", station_catalogue: "역 정보", bike_information: "공유 자전거", accessibility: "접근성 정보", demand_catalogue: "수요 응답 교통", unknown: "알 수 없음" } },
  "pt-BR": { trust: "As respostas usam os dados abertos de transporte disponíveis.", retry: "Tentar novamente", close: "Fechar", followup: "Perguntar mais", subject: "Linha / lugar", claim: "Dados da fonte que sustentam esta resposta", timeout: "Não foi possível obter as informações a tempo. Tente novamente.", translating: "Traduzindo o texto da fonte...", dataStates: { VERIFIED: "Verificado", INCOMPLETE: "Informações incompletas", UNKNOWN: "Não foi possível determinar", UNAVAILABLE: "Dados indisponíveis", STALE: "Informações possivelmente antigas", SIMULATION: "Simulação" }, dataTypes: { railway_status: "Status dos trens", bus_information: "Informações de ônibus", flight_information: "Informações de voos", ferry_catalogue: "Horário de balsa da fonte", normalized_routes: "Trajeto", station_catalogue: "Informações de estações", bike_information: "Bicicletas compartilhadas", accessibility: "Acessibilidade", demand_catalogue: "Transporte sob demanda", unknown: "Desconhecido" } },
  fr: { trust: "Les réponses reposent sur les données ouvertes de transport disponibles.", retry: "Réessayer", close: "Fermer", followup: "Question suivante", subject: "Ligne / lieu", claim: "Données sources étayant cette réponse", timeout: "Les dernières informations n’ont pas été obtenues à temps. Réessayez.", translating: "Traduction du texte source...", dataStates: { VERIFIED: "Vérifié", INCOMPLETE: "Informations incomplètes", UNKNOWN: "Impossible à déterminer", UNAVAILABLE: "Données indisponibles", STALE: "Informations peut-être anciennes", SIMULATION: "Simulation" }, dataTypes: { railway_status: "État du trafic ferroviaire", bus_information: "Informations de bus", flight_information: "Informations de vols", ferry_catalogue: "Horaire source du ferry", normalized_routes: "Trajet", station_catalogue: "Informations de gare", bike_information: "Vélos partagés", accessibility: "Accessibilité", demand_catalogue: "Transport à la demande", unknown: "Inconnu" } },
}

export function getAssistantCopy(locale) { return { ...(copy[locale] || copy.vi), ...(experienceCopy[locale] || experienceCopy.vi), productTitle: "AI Mobility Assistant" } }

const generalReplyCopy = {
  vi: {
    greeting: "Chào bạn! Mình có thể kiểm tra trạng thái tàu, tìm thông tin xe buýt, chuyến bay, phà và xe đạp chia sẻ, tra hành trình từ các nguồn đang kết nối, hoặc kiểm tra dữ liệu lối đi trong một số ga.",
    help: "Mình hỗ trợ thông tin giao thông dựa trên các nguồn dữ liệu đang kết nối. Bạn có thể hỏi: “Tuyến Yamanote có bị trễ không?”, “Đi từ Shinjuku đến Shibuya thế nào?” hoặc “Ga Shinjuku có lối đi thang máy nào?”.",
    unsupported: "Mình chưa có nguồn giao thông đã kiểm chứng để trả lời câu hỏi này. Mình có thể hỗ trợ trạng thái tàu, lịch tuyến và thông tin hành trình trong phạm vi các nguồn đang kết nối.",
  },
  en: {
    greeting: "Hello! I can check train status, look up bus, flight, ferry and bike-share information, search journeys from connected sources, and check pathway data for some stations.",
    help: "I answer transportation questions using connected data sources. Try: “Is the Yamanote Line delayed?”, “How do I get from Shinjuku to Shibuya?”, or “Does Shinjuku Station have an elevator route?”.",
    unsupported: "I don't have a verified transportation source for that question yet. I can help with train status, schedules, and journeys within the connected sources' coverage.",
  },
  ja: {
    greeting: "こんにちは。列車の運行状況、バス・航空便・フェリー・シェアサイクルの情報、接続中の情報源に基づく経路、一部の駅構内経路を確認できます。",
    help: "接続中の交通データを使って回答します。「山手線は遅れていますか？」「新宿駅から渋谷駅までどう行きますか？」「新宿駅にエレベーター経路はありますか？」のように質問してください。",
    unsupported: "この質問に回答できる確認済みの交通情報源がありません。接続中の情報源が対象とする運行状況、時刻表、経路について質問してください。",
  },
  "zh-CN": {
    greeting: "您好！我可以查询列车状态、公交、航班、渡轮和共享单车信息，根据已连接的数据来源查询行程，并查看部分车站的站内通道数据。",
    help: "我使用已连接的交通数据来源回答问题。可以试试：“山手线晚点了吗？”、“从新宿到涩谷怎么走？”或“新宿站有电梯路线吗？”。",
    unsupported: "目前没有可验证的交通数据来源来回答这个问题。我可以查询已连接来源覆盖范围内的列车状态、时刻表和行程。",
  },
  ko: {
    greeting: "안녕하세요! 열차 운행 상태, 버스·항공편·페리·공유 자전거 정보, 연결된 출처의 여정, 일부 역의 역내 경로 데이터를 확인할 수 있습니다.",
    help: "연결된 교통 데이터 출처를 바탕으로 답변합니다. “야마노테선이 지연 중인가요?”, “신주쿠에서 시부야까지 어떻게 가나요?”, “신주쿠역에 엘리베이터 경로가 있나요?”처럼 질문해 보세요.",
    unsupported: "이 질문에 답할 확인된 교통 정보 출처가 아직 없습니다. 연결된 출처가 제공하는 운행 상태, 시간표, 여정 정보를 질문해 주세요.",
  },
  "pt-BR": {
    greeting: "Olá! Posso verificar o status dos trens, consultar ônibus, voos, balsas e bicicletas compartilhadas, buscar trajetos nas fontes conectadas e consultar dados de circulação interna em algumas estações.",
    help: "Respondo usando as fontes de dados de transporte conectadas. Pergunte, por exemplo: “A Linha Yamanote está atrasada?”, “Como ir de Shinjuku a Shibuya?” ou “Há uma rota por elevador na estação Shinjuku?”.",
    unsupported: "Ainda não tenho uma fonte de transporte verificada para responder a essa pergunta. Posso ajudar com status, horários e trajetos cobertos pelas fontes conectadas.",
  },
  fr: {
    greeting: "Bonjour ! Je peux vérifier l’état des trains, consulter les bus, vols, ferries et vélos partagés, rechercher des trajets à partir des sources connectées et consulter les données de cheminement de certaines gares.",
    help: "Je réponds à partir des sources de données de transport connectées. Essayez : « La ligne Yamanote est-elle retardée ? », « Comment aller de Shinjuku à Shibuya ? » ou « Existe-t-il un itinéraire par ascenseur à la gare de Shinjuku ? ».",
    unsupported: "Je ne dispose pas encore d’une source de transport vérifiée pour répondre à cette question. Je peux aider pour les états de service, horaires et trajets couverts par les sources connectées.",
  },
}

export function renderGeneralAssistantReply(message, locale = "vi") {
  const text = String(message || "").normalize("NFKC").toLowerCase()
  const copy = generalReplyCopy[locale] || generalReplyCopy.vi
  if (/^(?:hi|hello|hey|xin chào|xin chao|chào|chao|こんにちは|こんばんは|안녕|안녕하세요|你好|bonjour|olá|ola)[!！。.!?\s]*$/iu.test(text)) return copy.greeting
  if (/what can you do|how can you help|what do you help|bạn có thể giúp|ban co the giup|giúp được gì|giup duoc gi|何ができますか|何を手伝|可以帮我什么|能做什么|무엇을 도와|어떤 도움|que pode fazer|como pode ajudar|que pouvez-vous faire|comment pouvez-vous aider/iu.test(text)) return copy.help
  return copy.unsupported
}

export function getAnswerState(items, now) {
  if (!items.length) return "UNKNOWN"
  const states = items.map((item) => getEvidenceState(item, now))
  return ["STALE", "UNAVAILABLE", "UNKNOWN", "INCOMPLETE", "VERIFIED"].find((state) => states.includes(state)) || "UNKNOWN"
}

export function getEvidenceFacts(item, locale, now) {
  const labels = getAssistantCopy(locale)
  const facts = []
  const payload = item.payload
  if (item.kind === "railway_status") {
    for (const record of (payload.records || []).slice(0, 8)) {
      const normalized = normalizeRealtimeRecord(record, now)
      facts.push([labels.subject, railwayTitle(record, locale, labels.unknown)])
      facts.push([labels.state, (statusLabels[locale] || statusLabels.vi)[normalized.status]])
      facts.push([labels.updated, formatEvidenceDateTime(normalized.sourceTimestamp, locale) || labels.unknown])
      if (normalized.freshness === "fresh" && typeof record.delayMinutes === "number") facts.push([labels.delay, String(record.delayMinutes)])
      const notice = sourceNotice(record, locale)
      if (notice) facts.push([labels.original, notice])
    }
  } else if (item.kind === "normalized_routes") {
    for (const route of (payload.routes || []).slice(0, 3)) {
      facts.push([labels.subject, `${routePointName(route.departure, locale)} → ${routePointName(route.arrival, locale)}`])
      if (route.fare) {
        facts.push([labels.source, `${route.fare.source} · ${route.fare.sourceId}`])
        facts.push([labels.updated, formatEvidenceDateTime(route.fare.sourceTimestamp, locale) || (routeSummaryCopy[locale] || routeSummaryCopy.vi).missing])
        facts.push([labels.retrieved, formatEvidenceDateTime(route.fare.retrievedAt, locale)])
      }
      for (const segment of route.segments) {
        facts.push([labels.serviceDate, formatEvidenceDateTime(segment.serviceDate, locale) || labels.unknown])
        const missing = (routeSummaryCopy[locale] || routeSummaryCopy.vi).missing
        facts.push([labels.scheduled, `${formatEvidenceDateTime(segment.departureTime, locale) || missing} → ${formatEvidenceDateTime(segment.arrivalTime, locale) || (segment.estimatedArrivalTime ? `~${formatEvidenceDateTime(segment.estimatedArrivalTime, locale)}` : missing)}`])
        if (segment.provenance?.trip?.trip_id) facts.push([labels.subject, segment.provenance.trip.trip_id])
      }
    }
  } else if (item.kind === "station_catalogue") {
    for (const station of (payload.stations || []).slice(0, 8)) facts.push([labels.station, locale === "en" && station.titleEn ? station.titleEn : station.title])
  } else if (item.kind === "ferry_catalogue") {
    for (const entry of (payload.routes || []).slice(0, 5)) facts.push([labels.subject, entry.route?.title || entry.title || labels.unknown])
  } else if (item.kind === "bike_information") {
    for (const record of (payload.records || []).slice(0, 8)) {
      const fresh = sourceFreshness(record.sourceTimestamp, { now, validUntil: record.expiresAt }) === "fresh"
      const distance = bikeDistance(record.distanceKm, locale)
      facts.push([labels.station, distance ? `${record.name} (${distance})` : record.name], [labels.bikes, fresh ? String(record.bikesAvailable ?? labels.unknown) : labels.unknown], [labels.docks, fresh ? String(record.docksAvailable ?? labels.unknown) : labels.unknown])
    }
  } else if (item.kind === "station_pathway") {
    if (payload.station) facts.push([labels.station, payload.station.titleVi || payload.station.title || payload.station.id])
    if (payload.origin && payload.destination) facts.push([labels.subject, `${payload.origin.name} → ${payload.destination.name}`])
  } else if (item.kind === "flight_information") {
    for (const record of (payload.records || []).slice(0, 8)) facts.push([labels.subject, `${record.flightNumbers?.join(" / ") || labels.unknown} · ${flightRoute(record, locale)}`], [labels.scheduled, formatEvidenceDateTime(record.scheduledTime, locale) || labels.unknown], [labels.actual, formatEvidenceDateTime(record.actualTime, locale) || labels.unknown])
  }
  return facts
}

export function collectJapaneseSourceText(text, locale) {
  if (locale === "ja") return []
  const labels = new Set([...Object.values(getAssistantCopy(locale)), ...Object.values(statusLabels[locale] || {}), ...Object.values(getAssistantCopy(locale).dataStates), ...Object.values(getAssistantCopy(locale).dataTypes)].filter((value) => typeof value === "string"))
  const fragments = String(text).match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}][\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{N}ー々ヶ・、。！？（）「」%％\s]*/gu) || []
  return [...new Set(fragments.map((fragment) => fragment.trim()).filter((fragment) => fragment && !labels.has(fragment) && fragment.length <= 500))].slice(0, 20)
}

const translationCopy = {
  vi: { label: "Bản dịch AI chưa được kiểm chứng" },
  en: { label: "Unverified AI translation" },
  ja: { label: "未検証のAI翻訳" },
  "zh-CN": { label: "未经验证的 AI 翻译" },
  ko: { label: "검증되지 않은 AI 번역" },
  "pt-BR": { label: "Tradução por IA não verificada" },
  fr: { label: "Traduction IA non vérifiée" },
}

export function applySourceTranslations(text, translation, locale) {
  if (locale === "ja" || !collectJapaneseSourceText(text, locale).length) return text
  const labels = translationCopy[locale] || translationCopy.vi
  if (translation?.status !== "available" || translation.locale !== locale) return text
  const translations = translation.translations.map(({ original, translated }) => `${original}: ${translated}`)
  return `${text}\n\n${labels.label}:\n${translations.join("\n")}`
}

export function isDisplayEvidence(value) {
  return Boolean(value && typeof value === "object" && typeof value.sourceId === "string" && typeof value.source === "string" && typeof value.kind === "string" && typeof value.retrievedAt === "string" && value.payload && typeof value.payload === "object")
}

export function getEvidenceState(item, now = Date.now()) {
  if (!isDisplayEvidence(item) || item.source === "unavailable" || item.payload.status === "error" || item.payload.status === "unavailable") return "UNAVAILABLE"
  if (item.kind === "normalized_routes") {
    if (!item.payload.routes?.length) {
      if (item.payload.status === "needs_information" || item.payload.status === "no_routes" && !item.payload.sourceErrors?.length) return "INCOMPLETE"
      return "UNAVAILABLE"
    }
    if (item.payload.routes.some((route) => route.segments.some((segment) => (segment.timeBasis === "realtime" || ["normal", "delayed", "available"].includes(segment.realtimeStatus.status)) && sourceFreshness(segment.realtimeStatus.updatedAt, { now }) !== "fresh"))) return "STALE"
    return item.payload.routes.every((route) => route.integrity === "verified") ? "VERIFIED" : "INCOMPLETE"
  }
  if (item.kind === "accessibility") {
    return item.source === "ODPT HokoNavi"
      && item.payload.sourceProvenance?.officialSourceVerified === true
      && Boolean(item.payload.sourceProvenance?.sourceReference && item.payload.sourceProvenance?.sha256 && validTimestamp(item.payload.sourceProvenance?.retrievedAt))
      && item.payload.status === "available"
      && item.payload.hokonaviCertified
      ? "VERIFIED"
      : "UNKNOWN"
  }
  if (item.kind === "station_pathway") {
    return item.source === "ODPT HokoNavi"
      && item.payload.sourceProvenance?.officialSourceVerified === true
      && Boolean(item.payload.sourceProvenance?.sourceReference && item.payload.sourceProvenance?.sha256 && validTimestamp(item.payload.sourceProvenance?.retrievedAt))
      && item.payload.found === true
      && Array.isArray(item.payload.steps)
      ? "VERIFIED"
      : "UNKNOWN"
  }
  if (item.kind === "railway_status") {
    const records = Array.isArray(item.payload.records) ? item.payload.records : []
    if (!records.length) return "UNKNOWN"
    const normalized = records.map((record) => normalizeRealtimeRecord(record, now))
    if (normalized.some((record) => record.status === "stale")) return "STALE"
    return normalized.every((record) => record.status !== "unknown") ? "VERIFIED" : "UNKNOWN"
  }
  if (["bike_information", "flight_information"].includes(item.kind)) {
    const records = Array.isArray(item.payload.records) ? item.payload.records : []
    if (item.kind === "bike_information" && item.payload.status === "needs_information") return "INCOMPLETE"
    if (!records.length) return "UNKNOWN"
    const freshness = records.map((record) => sourceFreshness(record.sourceTimestamp || record.updatedAt, { now, validUntil: record.validUntil || record.expiresAt }))
    if (freshness.some((value) => value === "stale" || value === "expired")) return "STALE"
    if (item.kind === "bike_information" && records.some((record) => ![record.bikesAvailable, record.docksAvailable].every((value) => Number.isInteger(value) && value >= 0) || ![record.isInstalled, record.isRenting, record.isReturning].every((value) => typeof value === "boolean"))) return "UNKNOWN"
    if (item.kind === "flight_information" && records.some((record) => !record.sourceId || (!record.scheduledTime && !record.actualTime))) return "UNKNOWN"
    return freshness.every((value) => value === "fresh") ? "VERIFIED" : "UNKNOWN"
  }
  return "INCOMPLETE"
}

export function renderAssistantEvidence(items, locale = "vi", now = Date.now()) {
  const labels = getAssistantCopy(locale)
  const valid = items.filter(isDisplayEvidence)
  if (!valid.length) return labels.unavailable
  const blocks = []
  for (const item of valid) {
    const state = getEvidenceState(item, now)
    const payload = item.payload
    const lines = []
    if (item.kind === "normalized_routes" && payload.reason === "selected_route_not_found") lines.push(selectedRouteMissingCopy[locale] || selectedRouteMissingCopy.vi)
    else if (item.kind === "normalized_routes" && payload.reason === "selected_route_search_unavailable") lines.push(selectedRouteUnavailableCopy[locale] || selectedRouteUnavailableCopy.vi)
    else if (state === "UNAVAILABLE") lines.push(labels.unavailable)
    else if (state === "STALE") lines.push(labels.stale)
    else if (item.kind === "normalized_routes" && payload.status === "no_routes") {
      const diagnostics = routeDiagnosticLines(payload.railDiagnostics, locale)
      if (payload.liveAvailabilityExcluded) {
        const context = payload.searchContext || {}
        const clock = context.earliestDeparture || context.latestDeparture || context.earliestArrival || context.latestArrival
        const day = formatEvidenceDateTime(context.date, locale)
        lines.push((bikeRouteCopy[locale] || bikeRouteCopy.vi).liveOnly(clock ? `${formatEvidenceDateTime(clock, locale)}${day ? ` (${day})` : ""}` : day))
      }
      lines.push(...(diagnostics.length ? diagnostics : payload.liveAvailabilityExcluded ? [] : [routeNoResultCopy[locale] || routeNoResultCopy.vi]))
    }
    else if (item.kind === "railway_status") {
      if (!payload.records?.length) lines.push(labels.unknown, railwayNoMatchCopy[locale] || railwayNoMatchCopy.vi)
      for (const record of (payload.records || []).slice(0, 8)) {
        const status = normalizeRealtimeRecord(record, now)
        const title = railwayTitle(record, locale, labels.unknown)
        const statusCopy = railwayStatusCopy[locale] || railwayStatusCopy.vi
        lines.push(statusCopy.sentence(item.source, title, statusCopy[status.status]))
        lines.push(`${labels.updated}: ${formatEvidenceDateTime(status.sourceTimestamp, locale) || labels.unknown}`)
        if (status.status === "delayed") lines.push(typeof record.delayMinutes === "number" && Number.isFinite(record.delayMinutes) && record.delayMinutes >= 0 ? `${labels.delay}: ${record.delayMinutes}` : labels.delayUnknown)
        const notice = sourceNotice(record, locale)
        if (notice && !isSimpleRailwayNotice(notice)) lines.push(statusCopy.details)
      }
    } else if (item.kind === "normalized_routes") {
      if (payload.status === "needs_information") {
        const missing = payload.missingFields
        if (payload.ambiguity?.candidates?.length) lines.push((ambiguousStationCopy[locale] || ambiguousStationCopy.vi)(payload.ambiguity.candidates.join(", ")))
        else lines.push(Array.isArray(missing) && missing.length === 1 && (missing[0] === "origin" || missing[0] === "destination")
          ? (routeMissingCopy[locale] || routeMissingCopy.vi)[missing[0]]
          : labels.missing)
      }
      const fallback = payload.serviceDayFallback
      if (fallback?.after && fallback.lastDepartureTime && payload.routes?.length) {
        lines.push((serviceDayFallbackCopy[locale] || serviceDayFallbackCopy.vi)({
          after: formatEvidenceDateTime(fallback.after, locale),
          serviceDate: formatEvidenceDateTime(fallback.serviceDate, locale),
          last: formatEvidenceDateTime(fallback.lastDepartureTime, locale),
          nextDate: formatEvidenceDateTime(fallback.nextServiceDate, locale),
        }), "")
      }
      for (const route of (payload.routes || []).slice(0, 1)) {
        const routeCopy = routeReplyCopy[locale] || routeReplyCopy.vi
        const summary = routeSummaryCopy[locale] || routeSummaryCopy.vi
        const directRoute = route.segments.length === 1
        const bikeOnly = isBikeOnlyRoute(route)
        const requested = payload.searchContext || {}
        const heading = bikeOnly && requested.origin && requested.destination
          ? `${requested.origin} → ${requested.destination}`
          : `${routePointName(route.departure, locale)} → ${routePointName(route.arrival, locale)}`
        lines.push(directRoute ? `**${heading}**` : `**${summary.title}: ${heading}**`, "")
        for (const [index, leg] of route.segments.entries()) {
          if (directRoute && leg.mode === "bike_share") {
            const bike = bikeRouteCopy[locale] || bikeRouteCopy.vi
            const live = leg.realtimeStatus || {}
            const km = straightLineKm(leg.from, leg.to)
            lines.push(`- ${legName(leg, locale)}`)
            lines.push(`- ${bike.pickup}: ${routePointName(leg.from, locale)}${Number.isFinite(live.availableBikes) ? ` · ${labels.bikes}: ${live.availableBikes}` : ""}`)
            lines.push(`- ${bike.dropoff}: ${routePointName(leg.to, locale)}${Number.isFinite(live.availableDocks) ? ` · ${labels.docks}: ${live.availableDocks}` : ""}`)
            if (km !== null) lines.push(`- ${bike.distance(km < 10 ? km.toFixed(1) : Math.round(km))}`)
            if (live.updatedAt) lines.push(`- ${labels.updated}: ${formatEvidenceDateTime(live.updatedAt, locale)}`)
          } else if (directRoute) {
            const details = [
              legName(leg, locale),
              leg.departureTime ? `${summary.departure}: ${formatEvidenceDateTime(leg.departureTime, locale)}` : "",
              leg.arrivalTime ? `${summary.arrival}: ${formatEvidenceDateTime(leg.arrivalTime, locale)}` : leg.estimatedArrivalTime ? `${summary.arrival}: ~${formatEvidenceDateTime(leg.estimatedArrivalTime, locale)}` : "",
              leg.serviceDate ? `${labels.serviceDate}: ${formatEvidenceDateTime(leg.serviceDate, locale)}` : "",
            ].filter(Boolean)
            lines.push(`- ${details.join(" · ")}`)
          } else {
            lines.push(`- **${summary.leg} ${index + 1}:** ${legName(leg, locale)} · ${routePointName(leg.from, locale)} → ${routePointName(leg.to, locale)}`)
            lines.push(`  - ${summary.departure}: ${formatEvidenceDateTime(leg.departureTime, locale) || summary.missing}`)
            lines.push(`  - ${summary.arrival}: ${formatEvidenceDateTime(leg.arrivalTime, locale) || (leg.estimatedArrivalTime ? `~${formatEvidenceDateTime(leg.estimatedArrivalTime, locale)}` : summary.missing)}`)
            if (leg.serviceDate) lines.push(`  - ${labels.serviceDate}: ${formatEvidenceDateTime(leg.serviceDate, locale)}`)
          }
        }
        if (Number.isFinite(route.duration)) {
          lines.push(`- ${routeCopy.duration}: ${route.duration} ${routeCopy.minuteShort}${route.durationEstimated ? ` (${routeCopy.estimatedDuration})` : ""}`)
        } else if (!bikeOnly) lines.push(`- ${routeCopy.duration}: ${summary.missing}`)
        if (!bikeOnly) lines.push(`- ${routeCopy.transfers}: ${route.transfers}`)
        const searchContext = payload.searchContext || {}
        if (directRoute && route.segments[0].departureTime && (payload.preference || "fastest") === "fastest") {
          const timeCopy = routeTimeContextCopy[locale] || routeTimeContextCopy.vi
          const boundary = payload.serviceBoundary === "last" || payload.serviceBoundary === "first" ? payload.serviceBoundary : null
          if (boundary) lines.push(`- ${timeCopy[boundary]}`)
          else if (searchContext.latestArrival && !searchContext.earliestDeparture && !searchContext.earliestArrival) lines.push(`- ${timeCopy.arriveBy(formatEvidenceDateTime(searchContext.latestArrival, locale))}`)
          else if (searchContext.earliestDeparture && !searchContext.latestArrival) lines.push(`- ${timeCopy.departAfter(formatEvidenceDateTime(searchContext.earliestDeparture, locale))}`)
          const first = route.segments[0]
          const others = payload.routes.slice(1)
            .filter((other) => other.segments.length === 1 && other.segments[0].mode === first.mode && other.segments[0].departureTime)
            .slice(0, 3)
            .map((other) => {
              const leg = other.segments[0]
              const arrival = formatEvidenceDateTime(leg.arrivalTime, locale) || (leg.estimatedArrivalTime ? `~${formatEvidenceDateTime(leg.estimatedArrivalTime, locale)}` : "")
              const times = [formatEvidenceDateTime(leg.departureTime, locale), arrival].filter(Boolean).join(" → ")
              const sameLine = leg.lineId && first.lineId ? leg.lineId === first.lineId : legName(leg, locale) === legName(first, locale)
              return sameLine ? times : `${times} (${legName(leg, locale)})`
            })
          if (others.length) lines.push(`- ${boundary === "last" ? timeCopy.earlier : boundary === "first" ? timeCopy.later : timeCopy.others}: ${others.join("; ")}`)
          if (boundary === "last") lines.push(`- ${timeCopy.lastCaveat}`)
        }
        const notice = fareLookupNotice(route.fareLookupStatus, locale)
        const prices = notice || bikeOnly ? [] : fareLines(route.fare, locale, payload.fareRequest)
        // For bike-only routes the integrity reason already states that the rental price is not in the data.
        if (prices.length) lines.push(...prices.map((price) => `- ${price}`))
        else if (notice) lines.push(`- ${routeCopy.fare}: ${notice}`)
        else if (!bikeOnly) lines.push(`- ${routeCopy.fare}: ${route.estimatedCost && Number.isFinite(route.estimatedCost.amount) ? new Intl.NumberFormat(locale, { style: "currency", currency: route.estimatedCost.currency || "JPY" }).format(route.estimatedCost.amount) : routeCopy.fareUnavailable}`)
        lines.push("")
        if (route.fare && payload.fareRequest?.passengerType !== "student" && payload.fareRequest?.ticketMethod !== "pass") {
          lines.push(fareLimitation(locale))
          lines.push(`${labels.source}: ${route.fare.source} · ${labels.retrieved}: ${formatEvidenceDateTime(route.fare.retrievedAt, locale)}`)
        }
        if (route.integrity !== "verified") {
          const reason = routeIntegrityReason(route, locale)
          if (reason !== null) lines.push(reason || labels.incomplete)
        }
        if (route.segments.some((leg) => leg.timeBasis !== "realtime")) lines.push(labels.static)
        if (payload.fareComparisonIncomplete) lines.push(fareComparisonCopy[locale] || fareComparisonCopy.vi)
        if (payload.routes.length > 1 && !directRoute) lines.push(summary.more)
      }
    } else if (item.kind === "accessibility") {
      if (payload.station && (Number.isInteger(payload.pathwayCount) || "wheelchairAccessible" in payload)) {
        const copy = stationPathwayReplyCopy[locale] || stationPathwayReplyCopy.vi
        if (item.source === "project-curated") lines.push(copy.sampleDisclaimer)
        const title = item.source === "project-curated" ? copy.title : labels.dataTypes.accessibility
        const titles = payload.stationTitles || {}
        const stationLabel = (locale === "ja" || locale === "zh-CN" ? titles.ja : locale === "vi" ? titles.vi : titles.en) || payload.station
        lines.push(`${stationLabel}${payload.stationCode ? ` (${payload.stationCode})` : ""} - ${title}`)
        const wheelchairAccess = payload.wheelchairAccessible === true ? copy.yes : payload.wheelchairAccessible === false ? copy.no : copy.unknown
        const elevators = Number.isInteger(payload.elevatorCount) ? payload.elevatorCount : copy.unknown
        const stairs = Number.isInteger(payload.stairs) ? payload.stairs : copy.unknown
        lines.push(`${copy.barrierFree}: ${wheelchairAccess}; ${copy.elevators}: ${elevators}; ${copy.stairSections}: ${stairs}; ${copy.pathwayAccess}: ${copy.yes}`)
      } else if (payload.status === "needs_information" || payload.status === "no_results") {
        if (payload.stationCandidates?.length) lines.push(`${labels.station}: ${payload.stationCandidates.join(", ")}`)
        lines.push((accessibilityReplyCopy[locale] || accessibilityReplyCopy.vi).askStation)
      } else {
        const titles = payload.stationTitles || {}
        const stationName = (locale === "ja" || locale === "zh-CN" ? titles.ja : titles.en) || payload.station
        if (stationName) lines.push(`${labels.station}: ${stationName}`)
        lines.push(labels.accessibility, (accessibilityReplyCopy[locale] || accessibilityReplyCopy.vi).missingFacts)
      }
    } else if (item.kind === "station_pathway") {
      const copy = stationPathwayReplyCopy[locale] || stationPathwayReplyCopy.vi
      if (payload.found && payload.station) {
        if (item.source === "project-curated") lines.push(copy.sampleDisclaimer)
        const stationTitle = locale === "ja"
          ? (payload.station.titleJa || payload.station.title)
          : locale === "vi"
          ? (payload.station.titleVi || payload.station.title)
          : (payload.station.titleEn || payload.station.title || payload.station.id)
        lines.push(`${stationTitle}${payload.station.stationCode ? ` (${payload.station.stationCode})` : ""} - ${copy.title}`)
        const originName = payload.origin?.name || payload.origin || payload.originNode?.name || ""
        const destinationName = payload.destination?.name || payload.destination || payload.destinationNode?.name || ""
        lines.push(`${originName} → ${destinationName}`)
        lines.push(`${copy.distance}: ${payload.totalDistanceMeters}m · ${copy.time}: ${payload.totalTimeMinutes} ${copy.minuteShort}`)
        const barrierFree = payload.barrierFree === true ? copy.yes : payload.barrierFree === false ? copy.no : labels.unknown
        lines.push(`${copy.barrierFree}: ${barrierFree} (${copy.stairs}: ${payload.stairCount}, ${copy.elevators}: ${payload.elevatorCount})`)
        for (const step of payload.steps || []) {
          lines.push(`${step.stepIndex}. ${step.instruction}`)
        }
      } else {
        lines.push(payload.status === "station_not_found" ? copy.missingStation : copy.pathNotFound)
      }
    } else if (item.kind === "bike_information") {
      lines.push(...bikeLines(payload, labels, locale, now))
    } else if (item.kind === "flight_information") {
      lines.push(...flightLines(payload, labels, locale))
    } else if (item.kind === "ferry_catalogue") {
      const copy = ferryInfoCopy[locale] || ferryInfoCopy.vi
      const entries = Array.isArray(payload.routes) ? payload.routes : []
      for (const entry of entries.slice(0, 5)) {
        const route = entry.route || entry
        const endpoints = entry.selectedPort && entry.targetPort
          ? `${entry.selectedPort.title} → ${entry.targetPort.title}`
          : `${route.origin} ↔ ${route.destination}`
        lines.push(`${route.title}: ${endpoints}`)
        const date = formatEvidenceDateTime(entry.serviceDate, locale) || entry.serviceDate
        for (const { port, timetable } of entry.departures || []) {
          const departures = (timetable || []).filter((trip) => trip.departureTime)
          lines.push(departures.length
            ? `${copy.departures(port.title, date)}: ${departures.slice(0, 8).map((trip) => `${trip.departureTime.slice(0, 5)} → ${trip.destination}`).join("; ")}`
            : copy.noService(port.title, date))
        }
      }
      if (!entries.length) {
        const available = (payload.availableRoutes || []).map((route) => `${route.title} (${route.origin} ↔ ${route.destination})`)
        lines.push(copy.noMatch, ...(available.length ? [copy.coverage(available.join(", "))] : []))
      } else {
        lines.push(labels.static)
        if (!entries.some((entry) => entry.departures?.some((departure) => departure.timetable?.length))) lines.push(labels.incomplete)
      }
    } else if (item.kind === "station_catalogue") {
      if (payload.status === "needs_information" && payload.missingFields?.includes("origin")) {
        lines.push(routeMissingCopy[locale]?.origin || routeMissingCopy.vi.origin)
      } else if (Array.isArray(payload.stationCandidates) && payload.stationCandidates.length) {
        lines.push((ambiguousStationCopy[locale] || ambiguousStationCopy.vi)(payload.stationCandidates.join(", ")))
      } else if (payload.status === "no_results" && payload.station) {
        lines.push((railwayTimetableCopy[locale] || railwayTimetableCopy.vi).noDepartures)
      } else if (Array.isArray(payload.departures)) {
        const timetableCopy = railwayTimetableCopy[locale] || railwayTimetableCopy.vi
        const stationName = locale === "ja" ? payload.station?.title : payload.station?.titleEn || payload.station?.title
        lines.push(`${timetableCopy.departures} ${stationName || labels.unknown} (${timetableCopy.scheduled})`)
        if (!payload.departures.length) lines.push(timetableCopy.noDepartures)
        for (const entry of payload.departures) {
          lines.push(`${formatEvidenceDateTime(entry.departureTime, locale)} · ${entry.line}${entry.direction ? ` · ${entry.direction}` : ""}`)
        }
        lines.push(labels.static)
      } else if (payload.line && Array.isArray(payload.stations)) {
        const timetableCopy = railwayTimetableCopy[locale] || railwayTimetableCopy.vi
        const useEnglishNames = englishStationNameLocales.has(locale)
        const lineTitle = useEnglishNames ? payload.line.titleEn || payload.line.title : payload.line.title || payload.line.titleEn
        const stationNames = payload.stations.map((station) => station.titleEn && useEnglishNames ? station.titleEn : station.title)
        lines.push(`${lineTitle}: ${timetableCopy.stations} (${stationNames.length})`)
        if (payload.circularLine && stationNames.length) stationNames.push(stationNames[0])
        lines.push(stationNames.join(" → "))
        if (payload.circularLine) lines.push(timetableCopy.circular)
        const timetable = payload.timetable
        if (timetable?.station) {
          const stationName = useEnglishNames ? timetable.station.titleEn || timetable.station.title : timetable.station.title || timetable.station.titleEn
          const calendar = timetable.calendar || timetable.entries?.[0]?.calendar
          const calendarLabel = /saturdayholiday/i.test(calendar || "") ? timetableCopy.weekend : timetableCopy.weekday
          lines.push(`${timetableCopy.departures} ${stationName} (${timetableCopy.scheduled}, ${calendarLabel})`)
          if (!timetable.entries?.length) lines.push(timetableCopy.noDepartures)
          for (const entry of timetable.entries || []) {
            const direction = /inner/i.test(entry.direction) ? timetableCopy.inner : /outer/i.test(entry.direction) ? timetableCopy.outer : entry.direction
            lines.push(`${formatEvidenceDateTime(entry.departureTime, locale)}${direction ? ` · ${direction}` : ""}`)
          }
        }
        lines.push(labels.static)
      } else {
        for (const station of (payload.stations || []).slice(0, 8)) lines.push(`${labels.station}: ${station.titleEn && locale === "en" ? station.titleEn : station.title}; ${station.railway || labels.unknown}`)
        if (!payload.stations?.length) lines.push(labels.unknown)
      }
    } else if (item.kind === "bus_information") {
      const copy = busInfoCopy[locale] || busInfoCopy.vi
      const stopName = (stop) => (locale === "ja" || locale === "zh-CN" ? stop.title : stop.titleEn || stop.title) || stop.id
      const records = Array.isArray(payload.records) ? payload.records : []
      for (const record of records.slice(0, 3)) {
        const operator = localizedTitle(record.operatorTitle, locale) || record.operator
        lines.push(`${String(record.title || record.id).normalize("NFKC")}${operator ? ` · ${operator}` : ""}`)
        const stops = Array.isArray(record.stops) ? record.stops : []
        const span = stops.length > 1 ? [stops[0], stops.at(-1)].map(stopName) : []
        // A loop starts and ends at the same stop, so its middle stop shows where it goes.
        if (span.length && span[0] === span[1]) span.splice(1, 0, stopName(stops[Math.floor(stops.length / 2)]))
        if (span.length) lines.push(`${copy.route}: ${span.join(" → ")}`)
        for (const vehicle of record.vehicles || []) lines.push(`${vehicle.id}: ${labels.updated}: ${formatEvidenceDateTime(vehicle.sourceTimestamp, locale) || labels.unknown}`)
      }
      if (records.length) lines.push(copy.scope)
      else {
        const operators = (payload.coveredOperators || []).map((title) => localizedTitle(title, locale)).filter(Boolean)
        lines.push(copy.noMatch, ...(operators.length ? [copy.coverage(operators.join(", "))] : []))
      }
    } else lines.push(labels.unknown)
    if (item.kind === "accessibility" && state !== "VERIFIED") {
      const guidance = accessibilityReplyCopy[locale] || accessibilityReplyCopy.vi
      lines.push("", guidance.checks, ...guidance.checklist.map((check) => `- ${check}`), "", guidance.confirm, "")
    }
    if (item.kind !== "railway_status") lines.push(`${labels.source}: ${item.source}`, `${labels.state}: ${labels.dataStates[state] || labels.dataStates.UNKNOWN}`)
    if (payload.reason === "No grounded multimodal alternative-route provider is configured.") lines.unshift(labels.noAlternative)
    blocks.push(lines.join("\n"))
  }
  return blocks.join("\n\n")
}
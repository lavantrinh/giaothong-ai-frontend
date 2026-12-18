const copy = {
  vi: { adultPaper: "Vé giấy người lớn", adultIc: "Thẻ IC người lớn", childPaper: "Vé giấy trẻ em", childIc: "Thẻ IC trẻ em", unavailable: "chưa xác minh được từ nguồn", specialUnavailable: "Ứng dụng chưa hỗ trợ tra giá vé tháng hoặc giá ưu đãi học sinh, sinh viên.", limitation: "Giá cơ bản giữa hai ga, chưa bao gồm phụ phí; ngày bắt đầu hiệu lực chưa được xác nhận." },
  en: { adultPaper: "Adult paper ticket", adultIc: "Adult IC card", childPaper: "Child paper ticket", childIc: "Child IC card", unavailable: "not verified from the source", specialUnavailable: "The application does not yet support commuter-pass or student-discount fares.", limitation: "Basic fare between the two stations; surcharges are not included and the effective start date is unconfirmed." },
  ja: { adultPaper: "大人きっぷ", adultIc: "大人ICカード", childPaper: "子どもきっぷ", childIc: "子どもICカード", unavailable: "情報源から確認できません", specialUnavailable: "定期券や学生割引の運賃検索にはまだ対応していません。", limitation: "2駅間の基本運賃です。追加料金は含まず、適用開始日は未確認です。" },
  "zh-CN": { adultPaper: "成人纸质票", adultIc: "成人IC卡", childPaper: "儿童纸质票", childIc: "儿童IC卡", unavailable: "无法从来源核实", specialUnavailable: "应用暂不支持查询定期票或学生优惠票价。", limitation: "两站间基本票价，不含附加费；生效开始日期尚未确认。" },
  ko: { adultPaper: "성인 종이 승차권", adultIc: "성인 IC카드", childPaper: "어린이 종이 승차권", childIc: "어린이 IC카드", unavailable: "출처에서 확인할 수 없음", specialUnavailable: "앱은 아직 정기권 또는 학생 할인 운임 조회를 지원하지 않습니다.", limitation: "두 역 사이의 기본 운임이며 추가 요금은 포함되지 않고 적용 시작일은 확인되지 않았습니다." },
  "pt-BR": { adultPaper: "Bilhete adulto", adultIc: "Cartão IC adulto", childPaper: "Bilhete infantil", childIc: "Cartão IC infantil", unavailable: "não verificado na fonte", specialUnavailable: "O aplicativo ainda não consulta tarifas de passe ou desconto estudantil.", limitation: "Tarifa básica entre as estações, sem adicionais; início de vigência não confirmado." },
  fr: { adultPaper: "Billet adulte", adultIc: "Carte IC adulte", childPaper: "Billet enfant", childIc: "Carte IC enfant", unavailable: "non vérifié auprès de la source", specialUnavailable: "L’application ne prend pas encore en charge les tarifs d’abonnement ou de réduction étudiante.", limitation: "Tarif de base entre les gares, hors suppléments ; date de début de validité non confirmée." },
}

/** @param {{ passengerType: "adult" | "child" | "student", ticketMethod: "paper" | "ic" | "pass" | null } | null} [request] */
export function fareLines(fare, locale, request = null) {
  const labels = copy[locale] || copy.vi
  if (request?.passengerType === "student" || request?.ticketMethod === "pass") return [labels.specialUnavailable]
  if (!fare && !request) return []
  const passenger = request?.passengerType === "child" ? "child" : "adult"
  const values = fare?.[passenger]
  const methods = request?.ticketMethod === "paper" ? ["paper"] : request?.ticketMethod === "ic" ? ["ic"] : ["paper", "ic"]
  const format = new Intl.NumberFormat(locale, { style: "currency", currency: "JPY" })
  return methods.map((method) => {
    const key = `${passenger}${method === "paper" ? "Paper" : "Ic"}`
    return `${labels[key]}: ${Number.isSafeInteger(values?.[method]) && values[method] >= 0 ? format.format(values[method]) : labels.unavailable}`
  })
}

export function fareLimitation(locale) {
  return (copy[locale] || copy.vi).limitation
}

const lookupNotices = {
  vi: { unavailable: "Không thể kết nối nguồn giá vé; vui lòng thử lại.", limit: "Chưa tra được giá vé này do giới hạn số lượt truy vấn.", different_date: "Chưa thể xác minh giá vé cho ngày đi này." },
  en: { unavailable: "The fare source is unavailable; please try again.", limit: "This fare was not checked because the query limit was reached.", different_date: "The fare cannot be verified for this travel date." },
  ja: { unavailable: "運賃情報源に接続できません。再度お試しください。", limit: "検索回数の上限により、この運賃は確認できませんでした。", different_date: "この利用日の運賃は確認できません。" },
  "zh-CN": { unavailable: "无法连接票价来源，请重试。", limit: "已达到查询次数上限，未能查询此票价。", different_date: "无法核实该出行日期的票价。" },
  ko: { unavailable: "운임 정보 출처에 연결할 수 없습니다. 다시 시도해 주세요.", limit: "조회 횟수 제한으로 이 운임을 확인하지 못했습니다.", different_date: "해당 여행일의 운임을 확인할 수 없습니다." },
  "pt-BR": { unavailable: "Não foi possível acessar a fonte de tarifas; tente novamente.", limit: "Esta tarifa não foi consultada devido ao limite de consultas.", different_date: "Não é possível verificar a tarifa para esta data." },
  fr: { unavailable: "La source des tarifs est inaccessible ; réessayez.", limit: "Ce tarif n’a pas été vérifié en raison de la limite de requêtes.", different_date: "Le tarif ne peut pas être vérifié pour cette date." },
}

/** @param {"available" | "not_found" | "unavailable" | "limit" | "different_date" | undefined} status */
export function fareLookupNotice(status, locale) {
  if (!status || status === "available" || status === "not_found") return ""
  return (lookupNotices[locale] || lookupNotices.vi)[status]
}

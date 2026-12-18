// Station names that travellers commonly type in scripts the ODPT catalogue does not publish
// (Korean, simplified/traditional Chinese). Values are the Japanese titles used by ODPT.
const stationAliases = {
  "도쿄": "東京", "东京": "東京",
  "신주쿠": "新宿",
  "시부야": "渋谷", "涩谷": "渋谷", "澀谷": "渋谷",
  "이케부쿠로": "池袋",
  "우에노": "上野",
  "아사쿠사": "浅草",
  "시나가와": "品川",
  "아키하바라": "秋葉原", "秋叶原": "秋葉原",
  "하라주쿠": "原宿",
  "긴자": "銀座", "银座": "銀座",
  "롯폰기": "六本木",
  "신바시": "新橋", "新桥": "新橋",
  "하마마쓰초": "浜松町", "하마마츠초": "浜松町", "滨松町": "浜松町",
  "요코하마": "横浜", "横滨": "横浜", "橫濱": "横浜",
  "신요코하마": "新横浜", "新横滨": "新横浜",
  "오시아게": "押上",
  "메구로": "目黒", "目黑": "目黒",
  "에비스": "恵比寿", "惠比寿": "恵比寿",
  "고탄다": "五反田",
  "오사키": "大崎",
  "유라쿠초": "有楽町", "有乐町": "有楽町",
  "간다": "神田",
  "오차노미즈": "御茶ノ水", "御茶之水": "御茶ノ水",
  "닛포리": "日暮里",
  "기치조지": "吉祥寺",
  "나카노": "中野",
  "미타카": "三鷹",
  "다카다노바바": "高田馬場", "高田马场": "高田馬場",
  "요요기": "代々木", "代代木": "代々木",
  "오모테산도": "表参道",
  "쓰키지": "築地", "筑地": "築地",
  "니혼바시": "日本橋", "日本桥": "日本橋",
  "오테마치": "大手町",
  "료고쿠": "両国", "两国": "両国",
  "스이도바시": "水道橋", "水道桥": "水道橋",
  "이다바시": "飯田橋", "饭田桥": "飯田橋",
  "마이하마": "舞浜", "舞滨": "舞浜",
  "가와사키": "川崎",
  "가마쿠라": "鎌倉", "镰仓": "鎌倉",
  "오미야": "大宮", "大宫": "大宮",
  "도쿄 스카이트리": "とうきょうスカイツリー", "도쿄스카이트리": "とうきょうスカイツリー", "东京晴空塔": "とうきょうスカイツリー", "東京スカイツリー": "とうきょうスカイツリー",
  "하네다 공항": "羽田空港", "하네다공항": "羽田空港", "羽田机场": "羽田空港", "羽田機場": "羽田空港",
  "나리타 공항": "成田空港", "나리타공항": "成田空港", "成田机场": "成田空港", "成田機場": "成田空港",
}

const airportNames = {
  haneda: "Haneda Airport",
  narita: "Narita Airport",
}

function compact(value) {
  return String(value || "").normalize("NFKC").trim().replace(/\s+/g, " ")
}

// Returns the name to look up in the ODPT station catalogue: strips station suffixes in
// every supported language and maps foreign-script aliases to ODPT's Japanese titles.
export function canonicalStationName(value) {
  let name = compact(value)
    .replace(/^(?:(?:the\s+)?station\s+|estação\s+(?:de\s+)?|estacao\s+(?:de\s+)?|gare\s+(?:de\s+|d['’]\s*)?|ga\s+|nhà ga\s+)/iu, "")
    .replace(/(?:\s+(?:train\s+|railway\s+)?station|\s+eki|-eki|\s+ga|駅|站|車站|车站)$/iu, "")
    .trim()
  if (/^[\p{Script=Hangul}\s]{2,}역$/u.test(name)) name = name.slice(0, -1).trim()
  const airport = name.match(/^(?:(?:the\s+|l['’]\s*|o\s+)?(?:aeroporto|aéroport|aeroport|aeropuerto|sân bay|san bay|airport)\s+(?:de\s+|d['’]\s*|of\s+)?)?(haneda|narita)(?:\s+(?:international\s+)?airport|\s+aeroporto|\s+aéroport)?$/iu)
  if (airport) return airportNames[airport[1].toLowerCase()]
  return stationAliases[name] || stationAliases[name.replace(/\s+/g, "")] || name
}

// Aliases that are also everyday words ("간다" = "goes", "两国" = "two countries") are only
// accepted as a whole station name, never replaced inside free text.
const ambiguousAliases = new Set(["간다", "两国"])
const aliasPattern = new RegExp(Object.keys(stationAliases).filter((alias) => !ambiguousAliases.has(alias)).sort((first, second) => second.length - first.length).map((alias) => alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"), "gu")

// Replaces foreign-script station aliases inside free text (for example a full question).
export function replaceStationAliases(text) {
  return compact(text).replace(aliasPattern, (alias) => stationAliases[alias])
}

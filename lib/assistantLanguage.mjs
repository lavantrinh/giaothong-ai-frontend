export function detectAssistantLanguage(message, fallback = "vi") {
  const text = String(message || "").normalize("NFKC")
  if (/\p{Script=Hiragana}|\p{Script=Katakana}/u.test(text)) return "ja"
  if (/\p{Script=Hangul}/u.test(text)) return "ko"
  if (/\p{Script=Han}/u.test(text)) return "zh-CN"
  if (/[ăâđêôơư]|(?:tôi|tàu|trễ|hiện tại|bao nhiêu|tinh trang|toi muon)/i.test(text)) return "vi"
  if (/\b(?:bonjour|quelle|quels|comment|est-ce|poussette|retardée|retardé)\b/i.test(text)) return "fr"
  if (/\b(?:qual|quero|atrasada|atrasado|ônibus|acessibilidade|carrinho)\b/i.test(text)) return "pt-BR"
  if (/\b(?:is|are|what|how|where|when|can|train|flight|stroller)\b/i.test(text)) return "en"
  return fallback
}
"use client"

import { useEffect, useRef, useState } from "react"
import { Mic, Square, Volume2, VolumeX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { renderAssistantEvidence } from "@/lib/assistantEvidence.mjs"
import type { DisplayEvidence } from "./EvidencePanel"

type VoiceAnswer = { content: string; evidence?: DisplayEvidence[] }

type RecognitionResult = { isFinal: boolean; [index: number]: { transcript: string } }
type RecognitionEvent = { resultIndex: number; results: ArrayLike<RecognitionResult> }
type RecognitionError = { error: string }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: ((event: RecognitionError) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecognitionWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}

function spokenText(text: string) {
  return text.replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/https?:\/\/\S+/g, "").replace(/[*#_`~>|]/g, "").trim()
}

export function JapaneseVoiceAssistant({ isReplying, onSend }: {
  isReplying: boolean
  onSend: (text: string) => Promise<VoiceAnswer | null>
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState("")
  const [listening, setListening] = useState(false)
  const [pending, setPending] = useState(false)
  const [autoRead, setAutoRead] = useState(true)
  const [rate, setRate] = useState(1)
  const [answer, setAnswer] = useState<VoiceAnswer | null>(null)
  const [status, setStatus] = useState("")
  const recognitionRef = useRef<Recognition | null>(null)
  const generationRef = useRef(0)
  const mountedRef = useRef(false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      generationRef.current += 1
      const recognition = recognitionRef.current
      recognitionRef.current = null
      recognition?.abort()
      window.speechSynthesis?.cancel()
    }
  }, [])

  function stopSpeaking() {
    generationRef.current += 1
    window.speechSynthesis?.cancel()
  }

  function speak(text: string) {
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setStatus("このブラウザーでは音声の読み上げを利用できません。")
      return
    }
    stopSpeaking()
    const utterance = new SpeechSynthesisUtterance(spokenText(text))
    utterance.lang = "ja-JP"
    utterance.rate = rate
    utterance.onerror = (event) => {
      if (event.error !== "interrupted" && event.error !== "canceled") {
        setStatus("読み上げに失敗しました。音声設定を確認してください。")
      }
    }
    window.speechSynthesis.speak(utterance)
  }

  function cancelListening() {
    const recognition = recognitionRef.current
    recognitionRef.current = null
    recognition?.abort()
    setListening(false)
  }

  function startListening() {
    if (recognitionRef.current || isReplying || pending) return
    const browser = window as RecognitionWindow
    const Constructor = browser.SpeechRecognition || browser.webkitSpeechRecognition
    if (!Constructor) {
      setStatus("このブラウザーでは音声認識を利用できません。質問を入力してください。")
      return
    }
    stopSpeaking()
    const generation = generationRef.current
    const recognition = new Constructor()
    recognition.lang = "ja-JP"
    recognition.continuous = false
    recognition.interimResults = false
    recognitionRef.current = recognition
    let receivedResult = false
    let failed = false
    let recognizedText = ""
    recognition.onresult = (event) => {
      if (recognitionRef.current !== recognition) return
      let transcript = ""
      for (let index = 0; index < event.results.length; index += 1) {
        const result = event.results[index]
        if (result.isFinal) transcript += result[0].transcript
      }
      if (!transcript.trim()) return
      receivedResult = true
      if (transcript.length > 2000) {
        setStatus("質問が長すぎます。2000文字以内で入力してください。")
        return
      }
      setDraft(transcript)
      recognizedText = transcript
      setStatus("認識した質問を確認してから送信してください。")
    }
    recognition.onerror = (event) => {
      if (recognitionRef.current !== recognition) return
      failed = true
      setStatus(event.error === "not-allowed" || event.error === "service-not-allowed"
        ? "マイクの使用が許可されていません。設定を確認するか、質問を入力してください。"
        : event.error === "no-speech"
          ? "音声を聞き取れませんでした。もう一度お試しください。"
          : "音声認識に失敗しました。もう一度試すか、質問を入力してください。")
    }
    recognition.onend = () => {
      if (recognitionRef.current !== recognition) return
      recognitionRef.current = null
      setListening(false)
      if (!receivedResult && !failed) setStatus("音声を聞き取れませんでした。もう一度お試しください。")
      if (recognizedText && autoRead && generation === generationRef.current) speak(`認識した質問。${recognizedText}。確認してから送信してください。`)
    }
    try {
      recognition.start()
      setListening(true)
      setStatus("聞き取り中です。日本語で質問してください。")
    } catch {
      recognitionRef.current = null
      setListening(false)
      setStatus("音声認識を開始できませんでした。質問を入力してください。")
    }
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        if (recognitionRef.current) cancelListening()
        stopSpeaking()
        setStatus("聞き取りと読み上げを停止しました。")
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  async function submit() {
    const text = draft.trim()
    if (!text || listening || isReplying || pending) return
    stopSpeaking()
    const generation = generationRef.current
    setPending(true)
    setStatus("回答を確認しています。")
    try {
      const reply = await onSend(text)
      if (!mountedRef.current) return
      if (!reply) {
        setStatus("送信できませんでした。もう一度お試しください。")
        return
      }
      setDraft("")
      setAnswer(reply)
      setStatus("回答が届きました。")
      if (autoRead && generation === generationRef.current) speak(reply.evidence?.length ? renderAssistantEvidence(reply.evidence, "ja") : reply.content)
    } finally {
      if (mountedRef.current) setPending(false)
    }
  }

  return (
    <section lang="ja" aria-label="日本語の音声質問" className="shrink-0 border-b border-border/60 px-4 py-2 md:px-8">
      <Button type="button" variant="outline" className="min-h-11" aria-expanded={open} onClick={() => {
        if (open) {
          cancelListening()
          stopSpeaking()
        }
        setOpen(!open)
      }}>
        <Mic className="size-4" aria-hidden="true" />日本語で音声質問
      </Button>
      {open && <div className="max-h-[45dvh] max-w-3xl space-y-3 overflow-y-auto py-3">
        <p className="text-sm text-muted-foreground">音声はブラウザーの認識サービスで処理される場合があります。聞き取った内容を確認してから送信してください。</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="min-h-11 gap-2" aria-pressed={listening} disabled={isReplying || pending} onClick={() => {
            if (listening) {
              recognitionRef.current?.stop()
              setStatus("聞き取りを終了しています。")
            } else startListening()
          }}>
            {listening ? <Square className="size-4" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
            {listening ? "聞き取りを終了" : "話す"}
          </Button>
          <Button type="button" variant="outline" className="min-h-11 gap-2" disabled={!draft.trim() || listening} onClick={() => speak(draft)}>
            <Volume2 className="size-4" aria-hidden="true" />質問を聞く
          </Button>
          <Button type="button" variant="outline" className="min-h-11 gap-2" onClick={() => { stopSpeaking(); setStatus("読み上げを停止しました。") }}>
            <VolumeX className="size-4" aria-hidden="true" />読み上げを停止
          </Button>
          <Button type="button" variant="outline" className="min-h-11 gap-2" disabled={!answer || listening} onClick={() => { if (answer) speak(answer.evidence?.length ? renderAssistantEvidence(answer.evidence, "ja") : answer.content) }}>
            <Volume2 className="size-4" aria-hidden="true" />回答をもう一度聞く
          </Button>
        </div>
        <label className="block text-sm font-medium" htmlFor="japanese-voice-question">認識した質問（編集できます）</label>
        <textarea id="japanese-voice-question" value={draft} maxLength={2000} onChange={(event) => setDraft(event.target.value)} rows={2} className="w-full rounded-md border border-border bg-background p-2 text-base" />
        <Button type="button" className="min-h-11" disabled={!draft.trim() || listening || isReplying || pending} onClick={submit}>確認して送信</Button>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" checked={autoRead} onChange={(event) => { setAutoRead(event.target.checked); if (!event.target.checked) stopSpeaking() }} />
            質問と回答を自動で読み上げる
          </label>
          <label className="flex min-h-11 items-center gap-2">読み上げ速度
            <select className="rounded border border-border bg-background p-2" value={rate} onChange={(event) => setRate(Number(event.target.value))}>
              <option value={1}>1.0倍</option><option value={1.25}>1.25倍</option>
            </select>
          </label>
        </div>
      </div>}
      <p role="status" aria-live="polite" className="text-sm">{status}</p>
    </section>
  )
}

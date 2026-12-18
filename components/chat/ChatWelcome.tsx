"use client"

import { Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useI18n } from "@/lib/i18n"
import { getAssistantCopy } from "@/lib/assistantEvidence.mjs"

interface ChatWelcomeProps {
  input: string
  setInput: (value: string) => void
  isReplying: boolean
  easyMobilityMode?: boolean
  onSendMessage: (text?: string) => void
}

export function ChatWelcome({
  input,
  setInput,
  isReplying,
  easyMobilityMode = false,
  onSendMessage,
}: ChatWelcomeProps) {
  const { locale, t } = useI18n()
  const copy = getAssistantCopy(locale)

  return (
    <div className="flex flex-1 flex-col items-center overflow-y-auto p-6 text-center">
      <div className="my-auto w-full max-w-5xl space-y-4 py-4">
        <div className="space-y-4">
          <div className="space-y-2">
            <h2 className="text-xl font-semibold text-foreground md:text-2xl">
              {copy.prompt}
            </h2>
          </div>
        </div>

        <div className="w-full max-w-3xl mx-auto text-left">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              onSendMessage()
            }}
            className="relative flex items-center rounded-xl border border-border/80 bg-muted/40 p-2 shadow-sm focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/10"
          >
            <textarea
              rows={3}
              value={input}
              maxLength={2000}
              onChange={(event) => setInput(event.target.value)}
              placeholder={t.searchPlaceholder}
              aria-label={t.searchLabel}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
              className={`${easyMobilityMode ? "text-lg" : "text-base"} min-h-24 max-h-40 min-w-0 flex-1 resize-none border-0 bg-transparent px-2 py-2 leading-6 outline-none`}
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || isReplying}
              className={`${easyMobilityMode ? "size-12" : "size-11"} shrink-0 self-end rounded-lg bg-primary text-primary-foreground hover:bg-blue-800 disabled:bg-muted-foreground/30`}
              title={t.sendMessage}
              aria-label={t.sendMessage}
            >
              <Send className="size-4" />
            </Button>
          </form>
        </div>

        <div className="mx-auto max-w-3xl divide-y divide-border text-left">
          {copy.suggestions.map((suggestion: string) => (
            <button
              key={suggestion}
              onClick={() => onSendMessage(suggestion)}
              disabled={isReplying}
              className="block min-h-11 w-full rounded-md py-3 text-left text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {suggestion}
            </button>
          ))}
        </div>

      </div>
    </div>
  )
}
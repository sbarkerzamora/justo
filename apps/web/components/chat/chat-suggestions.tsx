"use client"

import type { ChatAction, AppMode } from "@/components/chat/types"
import { PromptSuggestion } from "@/components/ui/prompt-suggestion"
import type { Locale } from "@/lib/i18n"

export function ChatSuggestions({
  actions,
  locale,
  setMode,
}: {
  actions: ChatAction[]
  locale: Locale
  setMode: (mode: AppMode) => void
}) {
  return (
    <div className="flex max-w-full min-w-0 flex-wrap justify-center gap-1.5 px-0.5 pb-1 sm:px-0">
      {actions
        .filter((action) => action.mode)
        .map((action) => {
          const Icon = action.icon
          const label = locale === "en" ? action.labelEn : action.labelEs
          return (
            <PromptSuggestion
              key={label}
              type="button"
              size="touch"
              variant="ghost"
              onClick={() => {
                if (action.onClick) {
                  action.onClick()
                  return
                }
                if (action.mode) setMode(action.mode)
              }}
              className="shrink-0 rounded-full border-border bg-card text-sm font-medium text-muted-foreground shadow-none hover:border-primary/30 hover:bg-accent hover:text-foreground"
            >
              <Icon className="size-4" />
              <span>{label}</span>
            </PromptSuggestion>
          )
        })}
    </div>
  )
}

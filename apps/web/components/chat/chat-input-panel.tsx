"use client"

import { useState } from "react"
import {
  IconArrowUp,
  IconMessageCircle,
  IconSquare,
  IconTools,
} from "@tabler/icons-react"
import type { AppMode, ChatAction } from "@/components/chat/types"
import { ChatSuggestions } from "@/components/chat/chat-suggestions"
import {
  PromptInput,
  PromptInputAction,
  PromptInputActions,
  PromptInputTextarea,
} from "@/components/ui/prompt-input"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu"
import type { Locale } from "@/lib/i18n"

const pickRandomToolModes = (modes: AppMode[]) =>
  [...modes].sort(() => Math.random() - 0.5).slice(0, 4)

const pickInitialToolModes = (modes: AppMode[]) => modes.slice(0, 4)

const pickSeededToolModes = (modes: AppMode[], seed: string) => {
  let hash = 0
  for (const char of seed) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return [...modes]
    .sort(
      (a, b) =>
        ((hash + a.charCodeAt(0)) % 17) - ((hash + b.charCodeAt(0)) % 17)
    )
    .slice(0, 4)
}

export function ChatInputPanel({
  chatActions,
  locale,
  setMode,
  input,
  setInput,
  onSend,
  isLoading,
  onStop,
  variant = "welcome",
  onNewChat,
}: {
  chatActions: ChatAction[]
  locale: Locale
  setMode: (mode: AppMode) => void
  input: string
  setInput: (value: string) => void
  onSend: () => Promise<void>
  isLoading: boolean
  onStop: () => void
  variant?: "welcome" | "compact"
  onNewChat?: () => void
}) {
  const toolActions = chatActions.filter(
    (a): a is ChatAction & { mode: AppMode } => !!a.mode
  )
  const toolModes = toolActions.map((action) => action.mode)
  const toolModeKey = toolModes.join("|")
  const [quickToolModes, setQuickToolModes] = useState<AppMode[]>(() =>
    toolModeKey
      ? pickSeededToolModes(
          toolModes,
          `${toolModeKey}:${new Date().toISOString().slice(0, 10)}`
        )
      : pickInitialToolModes(toolModes)
  )
  const quickToolActions = quickToolModes
    .map((mode) => toolActions.find((action) => action.mode === mode))
    .filter((action): action is ChatAction & { mode: AppMode } => !!action)
  const handleNewChat = () => {
    onNewChat?.()
    setQuickToolModes(pickRandomToolModes(toolModes))
  }
  return (
    <div className="pointer-events-auto mx-auto flex w-full max-w-[52rem] min-w-0 flex-col gap-2">
      {variant === "welcome" ? (
        <ChatSuggestions
          actions={chatActions}
          locale={locale}
          setMode={setMode}
        />
      ) : (
        <div className="flex max-w-full flex-wrap items-center gap-2 pb-1">
          <button
            type="button"
            onClick={handleNewChat}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
          >
            <IconMessageCircle className="size-4" />
            {locale === "en" ? "New chat" : "Nuevo chat"}
          </button>
          {quickToolActions.map((action, index) => {
            const Icon = action.icon
            const label = locale === "en" ? action.labelEn : action.labelEs
            return (
              <button
                key={action.mode}
                type="button"
                onClick={() => setMode(action.mode)}
                className={cn(
                  "h-11 items-center gap-2 rounded-full border border-border bg-card px-3 text-sm font-medium text-muted-foreground transition-colors hover:border-primary/30 hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                  index < 2 ? "inline-flex" : "hidden sm:inline-flex"
                )}
              >
                <Icon className="size-4" />
                <span>{label}</span>
              </button>
            )
          })}
        </div>
      )}
      <PromptInput
        value={input}
        onValueChange={setInput}
        onSubmit={() => void onSend()}
        isLoading={isLoading}
        className="relative min-w-0 border-border bg-card shadow-sm"
      >
        <PromptInputTextarea
          placeholder={
            locale === "en"
              ? "Ask a labor question..."
              : "Escribe tu consulta laboral..."
          }
          disabled={isLoading}
          className="min-h-16 pr-12 pb-12 text-base leading-6 text-foreground placeholder:text-muted-foreground"
        />
        <PromptInputActions
          className={cn(
            "absolute inset-x-2 bottom-2",
            variant === "compact" ? "justify-between" : "justify-end"
          )}
        >
          {variant === "compact" ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="icon-touch"
                  variant="ghost"
                  className="rounded-full"
                  aria-label={locale === "en" ? "Tools" : "Herramientas"}
                >
                  <IconTools className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start">
                {toolActions.map((action) => {
                  const Icon = action.icon
                  const label =
                    locale === "en" ? action.labelEn : action.labelEs
                  return (
                    <DropdownMenuItem
                      key={label}
                      onSelect={() => setMode(action.mode)}
                    >
                      <Icon className="size-4" />
                      {label}
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          {isLoading ? (
            <PromptInputAction tooltip={locale === "en" ? "Stop" : "Detener"}>
              <Button
                type="button"
                size="icon-touch"
                variant="destructive"
                className="rounded-full"
                onClick={onStop}
                aria-label={
                  locale === "en" ? "Stop response" : "Detener respuesta"
                }
              >
                <IconSquare data-icon="inline-start" />
              </Button>
            </PromptInputAction>
          ) : (
            <PromptInputAction tooltip={locale === "en" ? "Send" : "Enviar"}>
              <Button
                type="button"
                size="icon-touch"
                className="rounded-full"
                onClick={() => void onSend()}
                disabled={!input.trim()}
                aria-label={locale === "en" ? "Send message" : "Enviar mensaje"}
              >
                <IconArrowUp data-icon="inline-start" />
              </Button>
            </PromptInputAction>
          )}
        </PromptInputActions>
      </PromptInput>
    </div>
  )
}

"use client"

import { useState } from "react"
import GridLoader from "@/components/smoothui/grid-loader"
import type { PresetPattern } from "@/components/smoothui/grid-loader"

const typingConfig: Record<
  "searching" | "thinking" | "generating",
  { pattern: PresetPattern; mode: "pulse" | "stagger" }
> = {
  searching: { pattern: "ripple-out", mode: "pulse" },
  thinking: { pattern: "waterfall", mode: "stagger" },
  generating: { pattern: "heartbeat", mode: "pulse" },
}

export function ChatTypingIndicator({
  typingMode,
  typingMessages,
}: {
  typingMode: "idle" | "searching" | "thinking" | "generating"
  typingMessages: string[]
}) {
  const [labelIndex] = useState(() =>
    typingMessages.length > 0
      ? Math.floor(Math.random() * typingMessages.length)
      : 0
  )
  const config =
    typingMode === "idle" ? typingConfig.searching : typingConfig[typingMode]

  return (
    <div className="flex max-w-[92%] justify-start pl-11" role="status">
      <div className="flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-3 text-primary shadow-xs">
        <span aria-hidden="true">
          <GridLoader
            blur={0}
            color="var(--primary)"
            gap={0.5}
            mode={config.mode}
            pattern={config.pattern}
            rounded={false}
            size={10}
          />
        </span>
        <span className="text-sm font-medium text-muted-foreground">
          {typingMessages[labelIndex] ?? typingMessages[0] ?? ""}
        </span>
      </div>
    </div>
  )
}

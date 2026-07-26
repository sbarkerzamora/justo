export type ChatStreamEvent = {
  type: "text" | "reasoning" | "topics" | "error"
  content: string
}

export function parseChatStreamBuffer(buffer: string, flush = false) {
  const frames = buffer.split("\n\n")
  const remainder = flush ? "" : (frames.pop() ?? "")
  const completeFrames = flush ? frames.filter(Boolean) : frames
  const events: ChatStreamEvent[] = []

  for (const frame of completeFrames) {
    const match = frame.match(/^data: (.+)$/m)
    if (!match) continue

    try {
      const value: unknown = JSON.parse(match[1])
      if (
        !value ||
        typeof value !== "object" ||
        !("type" in value) ||
        !("content" in value) ||
        typeof value.content !== "string" ||
        !["text", "reasoning", "topics", "error"].includes(String(value.type))
      ) {
        continue
      }

      events.push({
        type: value.type as ChatStreamEvent["type"],
        content: value.content,
      })
    } catch {
      // Ignore malformed frames and continue processing the stream.
    }
  }

  return { events, remainder }
}

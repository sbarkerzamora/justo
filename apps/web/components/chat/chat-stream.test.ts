import { describe, expect, test } from "bun:test"
import { parseChatStreamBuffer } from "./chat-stream"

const frame = (type: string, content: string) =>
  `data: ${JSON.stringify({ type, content })}\n\n`

describe("parseChatStreamBuffer", () => {
  test("parses multiple events from one chunk", () => {
    const result = parseChatStreamBuffer(
      frame("text", "Hola") + frame("reasoning", "Consulta")
    )

    expect(result.events).toEqual([
      { type: "text", content: "Hola" },
      { type: "reasoning", content: "Consulta" },
    ])
    expect(result.remainder).toBe("")
  })

  test("keeps an incomplete frame for the next chunk", () => {
    const first = parseChatStreamBuffer('data: {"type":"text","content":"Ho')
    const second = parseChatStreamBuffer(first.remainder + 'la"}\n\n')

    expect(first.events).toEqual([])
    expect(first.remainder).toBe('data: {"type":"text","content":"Ho')
    expect(second.events).toEqual([{ type: "text", content: "Hola" }])
  })

  test("flushes a final frame without a separator", () => {
    const result = parseChatStreamBuffer(
      'data: {"type":"topics","content":"[\\"vacaciones\\"]"}',
      true
    )

    expect(result.events).toEqual([
      { type: "topics", content: '["vacaciones"]' },
    ])
    expect(result.remainder).toBe("")
  })

  test("ignores malformed and unsupported events", () => {
    const result = parseChatStreamBuffer(
      "data: invalid\n\n" + frame("unknown", "ignored") + frame("text", "ok")
    )

    expect(result.events).toEqual([{ type: "text", content: "ok" }])
  })

  test("parses error events", () => {
    const result = parseChatStreamBuffer(
      frame("error", "No se pudo completar la respuesta.")
    )

    expect(result.events).toEqual([
      { type: "error", content: "No se pudo completar la respuesta." },
    ])
  })
})

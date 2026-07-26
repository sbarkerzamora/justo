"use client"

import { useSearchParams } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { getCountryInfo } from "@/lib/countries"
import { homeCopy } from "@/lib/home-copy"
import type { Locale } from "@/lib/i18n"
import { getLegalDocsLink } from "@/lib/legal-docs-link"
import { useChatMessages } from "@/components/chat/use-chat-messages"
import { useChatUI } from "@/components/chat/use-chat-ui"
import { LlmHomeView } from "@/components/chat/llm-home-view"
import { parseChatStreamBuffer } from "@/components/chat/chat-stream"
import {
  isAppMode,
  type AppMode,
  type RequestNotice,
} from "@/components/chat/types"

const numberFormatters: Record<string, Intl.NumberFormat> = {
  NIO: new Intl.NumberFormat("es-NI", { style: "currency", currency: "NIO" }),
  USD: new Intl.NumberFormat("es-NI", { style: "currency", currency: "USD" }),
  GTQ: new Intl.NumberFormat("es-NI", { style: "currency", currency: "GTQ" }),
  HNL: new Intl.NumberFormat("es-NI", { style: "currency", currency: "HNL" }),
  CRC: new Intl.NumberFormat("es-NI", { style: "currency", currency: "CRC" }),
  MXN: new Intl.NumberFormat("es-NI", { style: "currency", currency: "MXN" }),
  COP: new Intl.NumberFormat("es-NI", { style: "currency", currency: "COP" }),
  PEN: new Intl.NumberFormat("es-NI", { style: "currency", currency: "PEN" }),
  ARS: new Intl.NumberFormat("es-NI", { style: "currency", currency: "ARS" }),
  CLP: new Intl.NumberFormat("es-NI", { style: "currency", currency: "CLP" }),
}
const money = (value: number, currencyCode?: string) =>
  (numberFormatters[currencyCode ?? "NIO"] ?? numberFormatters.NIO).format(
    value
  )

const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()

const shouldStartGuidedFlow = (text: string, locale: Locale) => {
  const normalized = normalizeText(text)
  const es = locale === "es"
  return (
    (es && normalized.includes("iniciar calcul")) ||
    (es && normalized.includes("calculo guiado")) ||
    (es && normalized.includes("calcular mi liquidacion")) ||
    (es && normalized.includes("liquidacion completa")) ||
    (es && normalized.includes("paso a paso")) ||
    (es && normalized.includes("salario neto")) ||
    normalized.includes("start guided") ||
    normalized.includes("guided calculation") ||
    normalized.includes("calculate my settlement") ||
    normalized.includes("step by step") ||
    normalized.includes("full settlement") ||
    normalized.includes("net salary")
  )
}

type ActiveRequest = {
  id: string
  controller: AbortController
}

export function LlmHome({
  countryCode,
  locale,
  initialTool,
  onActivityChange,
}: {
  countryCode?: string
  locale: Locale
  initialTool?: AppMode
  onActivityChange?: (active: boolean) => void
}) {
  const cc = countryCode ?? "ni"
  const copy = homeCopy[locale]
  const info = getCountryInfo(cc)
  const countryName = info?.name ?? cc
  const currencyCode = info?.currencyCode ?? "NIO"
  const currencyLabel = info?.currencyLabel ?? "córdobas (NIO)"
  const fmt = (v: number) => money(v, currencyCode)

  const {
    messages,
    setMessages,
    input,
    setInput,
    append,
    setMessageText,
    setMessageReasoning,
    setMessageTopics,
    resetMessages,
  } = useChatMessages()

  const {
    isLoading,
    isTyping,
    typingMode,
    isStreamingReply,
    setLoading,
    setTyping,
    setTypingMode,
    setStreamingReply,
    setHasStreamChunk,
  } = useChatUI()

  const activeRequestRef = useRef<ActiveRequest | null>(null)
  const [requestNotice, setRequestNotice] = useState<RequestNotice | null>(null)

  const abortActiveRequest = useCallback(() => {
    const activeRequest = activeRequestRef.current
    if (!activeRequest) return
    activeRequestRef.current = null
    activeRequest.controller.abort()
  }, [])

  useEffect(() => abortActiveRequest, [abortActiveRequest])

  const searchParams = useSearchParams()
  const toolFromUrl = searchParams?.get("tool")

  const [mode, setMode] = useState<AppMode>(() => {
    const tool = initialTool ?? toolFromUrl
    if (tool === "settlement") return "settlement"
    if (tool === "vacations") return "vacations"
    if (tool === "salary-net") return "salary-net"
    if (tool === "bonus") return "bonus"
    if (tool === "termination") return "termination"
    if (tool === "contract") return "contract"
    if (tool === "preaviso") return "preaviso"
    return "chat"
  })

  useEffect(() => {
    if (isAppMode(toolFromUrl) && toolFromUrl !== "chat") {
      // The URL is an external navigation source that can change without remounting.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setMode(toolFromUrl)
    }
  }, [toolFromUrl])

  useEffect(() => {
    onActivityChange?.(messages.length > 0 || mode !== "chat")
  }, [messages.length, mode, onActivityChange])

  const resetConversation = () => {
    abortActiveRequest()
    resetMessages()
    setMode("chat")
    setLoading(false)
    setTyping(false)
    setTypingMode("idle")
    setStreamingReply(false)
    setHasStreamChunk(false)
    setRequestNotice(null)
  }

  const sendLegalQuery = async (text: string) => {
    if (activeRequestRef.current) return

    const request = {
      id: crypto.randomUUID(),
      controller: new AbortController(),
    }
    activeRequestRef.current = request
    const isCurrentRequest = () =>
      activeRequestRef.current?.id === request.id &&
      !request.controller.signal.aborted

    setLoading(true)
    setTyping(true)
    setTypingMode("searching")
    setRequestNotice(null)
    const docsLink = getLegalDocsLink(cc)
    const fallbackMessage = copy.fallback(docsLink)
    const assistantMessageId = crypto.randomUUID()
    let assistantMessageCreated = false
    let streamedText = ""
    let reasoningText = ""
    let receivedChunk = false

    setStreamingReply(true)
    setHasStreamChunk(false)

    const ensureAssistantMessage = () => {
      if (!isCurrentRequest() || assistantMessageCreated) return
      assistantMessageCreated = true
      setMessages((current) => [
        ...current,
        { id: assistantMessageId, role: "assistant", text: "", reasoning: "" },
      ])
    }

    const showAssistantMessage = (message: string) => {
      if (!isCurrentRequest()) return
      ensureAssistantMessage()
      setMessageText(assistantMessageId, message)
    }

    const markFirstChunk = () => {
      if (receivedChunk || !isCurrentRequest()) return
      receivedChunk = true
      setHasStreamChunk(true)
      setTyping(false)
      setTypingMode("generating")
    }

    const handleEvents = (
      events: ReturnType<typeof parseChatStreamBuffer>["events"]
    ) => {
      for (const event of events) {
        if (!isCurrentRequest()) return

        if (event.type === "text") {
          streamedText += event.content
          if (streamedText.trim()) markFirstChunk()
          ensureAssistantMessage()
          setMessageText(assistantMessageId, streamedText)
        } else if (event.type === "reasoning") {
          reasoningText += event.content
          markFirstChunk()
          ensureAssistantMessage()
          setMessageReasoning(assistantMessageId, reasoningText)
        } else if (event.type === "topics") {
          try {
            const value: unknown = JSON.parse(event.content)
            if (Array.isArray(value)) {
              const topics = value.filter(
                (topic): topic is string => typeof topic === "string"
              )
              if (topics.length > 0) {
                ensureAssistantMessage()
                setMessageTopics(assistantMessageId, topics)
              }
            }
          } catch {
            // Ignore malformed topic metadata.
          }
        } else {
          throw new Error(event.content)
        }
      }
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: request.controller.signal,
        body: JSON.stringify({
          messages: [{ role: "user", parts: [{ type: "text", text }] }],
          countryCode: cc,
        }),
      })
      if (!isCurrentRequest()) return

      if (!res.ok) {
        const errorMessage = await res
          .json()
          .then((data: { error?: unknown }) =>
            typeof data.error === "string" ? data.error : undefined
          )
          .catch(() => undefined)
        if (!isCurrentRequest()) return
        showAssistantMessage(copy.fallback(docsLink, errorMessage))
        setRequestNotice({
          kind: "error",
          text:
            locale === "en"
              ? "The response could not be completed."
              : "No se pudo completar la respuesta.",
        })
        return
      }

      if (!res.body) {
        showAssistantMessage(fallbackMessage)
        return
      }

      setTypingMode("thinking")

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ""

      while (true) {
        const { value, done } = await reader.read()
        if (!isCurrentRequest()) return
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const parsed = parseChatStreamBuffer(buffer)
        buffer = parsed.remainder
        handleEvents(parsed.events)
      }

      buffer += decoder.decode()
      handleEvents(parseChatStreamBuffer(buffer, true).events)

      if (!streamedText.trim()) {
        showAssistantMessage(fallbackMessage)
      }
    } catch (error) {
      if (
        request.controller.signal.aborted ||
        !isCurrentRequest() ||
        (error instanceof DOMException && error.name === "AbortError")
      ) {
        return
      }

      if (!streamedText.trim()) {
        showAssistantMessage(
          copy.fallback(
            docsLink,
            error instanceof Error ? error.message : undefined
          )
        )
      }
      setRequestNotice({
        kind: "error",
        text:
          locale === "en"
            ? "The response could not be completed."
            : "No se pudo completar la respuesta.",
      })
    } finally {
      if (activeRequestRef.current?.id !== request.id) return
      activeRequestRef.current = null
      setTyping(false)
      setTypingMode("idle")
      setStreamingReply(false)
      setHasStreamChunk(false)
      setLoading(false)
    }
  }

  const onStop = useCallback(() => {
    if (!activeRequestRef.current) return
    abortActiveRequest()
    setLoading(false)
    setTyping(false)
    setTypingMode("idle")
    setStreamingReply(false)
    setHasStreamChunk(false)
    setRequestNotice({
      kind: "cancelled",
      text: locale === "en" ? "Response stopped." : "Respuesta detenida.",
    })
  }, [
    abortActiveRequest,
    locale,
    setHasStreamChunk,
    setLoading,
    setStreamingReply,
    setTyping,
    setTypingMode,
  ])

  const sendText = async (text: string) => {
    if (!text || activeRequestRef.current) return
    append("user", text)

    if (shouldStartGuidedFlow(text, locale)) {
      setMode("settlement")
      return
    }

    await sendLegalQuery(text)
  }

  const onSend = async () => {
    const text = input.trim()
    if (!text || activeRequestRef.current) return
    setInput("")
    await sendText(text)
  }

  const cleanUrlParams = () => {
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href)
      url.searchParams.delete("tool")
      window.history.replaceState({}, "", url.toString())
    }
  }

  const handleToolComplete = (
    toolMessages: { role: "user" | "assistant"; text: string }[]
  ) => {
    for (const m of toolMessages) {
      append(m.role, m.text)
    }
    setMode("chat")
    cleanUrlParams()
  }

  const handleToolCancel = () => {
    setMode("chat")
    cleanUrlParams()
  }

  return (
    <LlmHomeView
      cc={cc}
      countryName={countryName}
      locale={locale}
      copy={copy}
      resetConversation={resetConversation}
      mode={mode}
      setMode={setMode}
      messages={messages}
      currencyLabel={currencyLabel}
      fmt={fmt}
      onToolComplete={handleToolComplete}
      onToolCancel={handleToolCancel}
      isTyping={isTyping}
      typingMode={typingMode}
      isStreamingReply={isStreamingReply}
      input={input}
      setInput={setInput}
      onSend={onSend}
      isLoading={isLoading}
      onStop={onStop}
      requestNotice={requestNotice}
    />
  )
}

import { Index } from "@upstash/vector"

let cached: Index | null = null

export function getVectorIndex(signal?: AbortSignal): Index {
  const url = process.env.UPSTASH_VECTOR_REST_URL
  const token = process.env.UPSTASH_VECTOR_REST_TOKEN
  if (!url || !token) {
    throw new Error(
      "Missing UPSTASH_VECTOR_REST_URL or UPSTASH_VECTOR_REST_TOKEN",
    )
  }

  if (signal) return new Index({ url, token, signal })
  if (cached) return cached

  cached = new Index({ url, token })
  return cached
}

export function hasVectorConfig(): boolean {
  return Boolean(
    process.env.UPSTASH_VECTOR_REST_URL && process.env.UPSTASH_VECTOR_REST_TOKEN,
  )
}

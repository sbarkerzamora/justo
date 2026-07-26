import Image from "next/image"
import { getTopicDocsLink } from "@/lib/legal-docs-link"
import type { Locale } from "@/lib/i18n"

export function AssistantSource({
  href,
  countryName,
  cc,
  locale,
  topics,
}: {
  href: string
  countryName: string
  cc: string
  locale: Locale
  topics?: string[]
}) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
      {topics && topics.length > 0 ? (
        <>
          {topics.map((topic, i) => {
            const link = getTopicDocsLink(cc, topic)
            return (
              <span key={topic}>
                {i > 0 && <span className="mr-2 text-muted-foreground">·</span>}
                {link ? (
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-medium text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
                  >
                    {topic.charAt(0).toUpperCase() + topic.slice(1)}
                  </a>
                ) : (
                  <span className="font-medium text-muted-foreground">
                    {topic}
                  </span>
                )}
              </span>
            )
          })}
        </>
      ) : (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-muted-foreground underline underline-offset-2 transition-colors hover:text-foreground"
        >
          {locale === "en" ? "Legal corpus" : "Corpus legal"}
        </a>
      )}
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <span className="mx-0.5">·</span>
        <span>{countryName}</span>
        <Image
          src={`https://flagcdn.com/w40/${cc}.png`}
          alt=""
          width={14}
          height={10}
          className="ml-0.5 h-2.5 w-3.5 shrink-0 rounded-[1px] border border-border/60 object-cover"
        />
      </span>
    </div>
  )
}

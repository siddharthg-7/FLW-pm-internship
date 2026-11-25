"use client"

import Image from "next/image"
import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"

export function RefJourney() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)

  const stepAssets = [
    { src: "/images/journey/journey-eligibility.jpg", rev: false },
    { src: "/images/journey/journey-clusters.jpg", rev: true },
    { src: "/images/journey/journey-apply.jpg", rev: false },
  ]

  const steps = copy.journey.steps.map((item, idx) => ({
    ...item,
    ...stepAssets[idx % stepAssets.length],
  }))

  return (
    <section className="section journey" id="journey">
      <div className="wrap">
        <div className="section__head reveal">
          <span className="eyebrow">{copy.journey.eyebrow}</span>
          <h2>{copy.journey.title}</h2>
          <p>{copy.journey.subtitle}</p>
        </div>

        <div className="journey__stack">
          {steps.map((item, idx) => (
            <article key={idx} className={`jcard ${item.rev ? "jcard--rev" : ""}`}>
              <div className={`jcard__text ${item.rev ? "reveal-r" : "reveal-l"}`}>
                <span className="eyebrow">{item.step}</span>
                <h3>{item.title}</h3>
                <p>{item.desc}</p>
              </div>
              <div className={`jcard__img ${item.rev ? "reveal-l" : "reveal-r"}`}>
                <Image
                  src={item.src}
                  alt={item.title}
                  width={540}
                  height={340}
                  className="w-full h-full object-cover"
                />
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

"use client"

import Image from "next/image"
import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"

export function RefAbout() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)

  const scrollToFaq = () => {
    const el = document.getElementById("faq")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <section className="section about" id="about">
      <div className="wrap">
        <div className="about__grid">
          <div className="about__copy reveal-l">
            <span className="badge">{copy.about.badge}</span>
            <h2>{copy.about.title}</h2>
            <p>{copy.about.p1}</p>
            <p>{copy.about.p2}</p>
            <button onClick={scrollToFaq} className="pill pill--ghost">
              <span>{copy.about.cta}</span>
              <span className="ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
          </div>

          <div className="about__media reveal-r">
            <div className="about__frame">
              <span className="about__chip about__chip--tl">{copy.about.chip1}</span>
              <span className="about__chip about__chip--tr">{copy.about.chip2}</span>
              <Image
                src="/images/about/about-main.jpg"
                alt="National PM Internship Infrastructure"
                width={560}
                height={340}
                className="w-full h-[320px] object-cover rounded-[var(--r-md)]"
              />
            </div>
            <div className="about__thumbs">
              <Image
                src="/images/about/thumb-factory.jpg"
                alt="Manufacturing"
                width={180}
                height={100}
                className="h-[96px] w-full object-cover rounded-[var(--r-sm)] border border-[var(--hair)]"
              />
              <Image
                src="/images/about/thumb-lab.jpg"
                alt="Research & Testing"
                width={180}
                height={100}
                className="h-[96px] w-full object-cover rounded-[var(--r-sm)] border border-[var(--hair)]"
              />
              <Image
                src="/images/about/thumb-office.jpg"
                alt="Corporate Operations"
                width={180}
                height={100}
                className="h-[96px] w-full object-cover rounded-[var(--r-sm)] border border-[var(--hair)]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

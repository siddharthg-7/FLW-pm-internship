"use client"

import { useState } from "react"
import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"

export function RefFaq() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const faqs = copy.faq.items

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx)
  }

  return (
    <section className="section" id="faq">
      <div className="wrap faq__grid">
        <div className="faq__intro reveal-l">
          <h2>{copy.faq.title}</h2>
          <p>{copy.faq.subtitle}</p>

          <div className="faq__support">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4L3 21l1.1-3.6A8.4 8.4 0 1 1 21 11.5Z" />
              <path d="M9 11h.01M12 11h.01M15 11h.01" />
            </svg>
            <h4>{copy.faq.portalTitle}</h4>
            <p>{copy.faq.portalDesc}</p>
            <a
              href="https://pminternship.mca.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="pill pill--moss"
            >
              <span>{copy.faq.portalCta}</span>
              <span className="ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                  <polyline points="15 3 21 3 21 9" />
                  <line x1="10" y1="14" x2="21" y2="3" />
                </svg>
              </span>
            </a>
          </div>
        </div>

        <div className="faq__list reveal-r">
          {faqs.map((faq, idx) => {
            const isOpen = openIndex === idx
            return (
              <div
                key={idx}
                className={`faq-item ${isOpen ? "open" : ""}`}
                onClick={() => toggle(idx)}
              >
                <div className="faq-item__q">
                  <h5>{faq.q}</h5>
                  <span className="faq-item__icon"></span>
                </div>
                <div className="faq-item__a">
                  <p>{faq.a}</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

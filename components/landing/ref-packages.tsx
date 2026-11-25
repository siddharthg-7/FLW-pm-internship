"use client"

import { useState } from "react"
import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"

export function RefPackages() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)
  const [activePlan, setActivePlan] = useState<"vocational" | "general" | "technical">("vocational")

  const plans = copy.packages.plans
  const current = plans[activePlan]

  const scrollToForm = () => {
    const el = document.getElementById("internship-form")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <section className="section" id="packages">
      <div className="wrap">
        <div className="section__head reveal">
          <span className="eyebrow">{copy.packages.eyebrow}</span>
          <h2>{copy.packages.title}</h2>
          <p>{copy.packages.subtitle}</p>
        </div>

        <div className="pkg__grid">
          {/* Active Detail Column */}
          <div className="pkg__detail reveal-l">
            <div>
              <h3>{current.title}</h3>
              <div className="pkg__features">
                {current.features.map((feat, idx) => (
                  <div key={idx} className="pkg__feature">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                    <span>{feat}</span>
                  </div>
                ))}
              </div>
            </div>

            <button onClick={scrollToForm} className="pill pill--moss">
              <span>{current.cta}</span>
              <span className="ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
          </div>

          {/* Selectable Streams Column */}
          <div className="pkg__plans reveal-r">
            <div
              className={`plan ${activePlan === "vocational" ? "active" : ""}`}
              onClick={() => setActivePlan("vocational")}
            >
              <div className="plan__meta">
                <div className="plan__radio">
                  <span className="plan__dot"></span>
                </div>
                <div className="plan__txt">
                  <h4>{plans.vocational.title}</h4>
                  <p>{plans.vocational.sub}</p>
                </div>
              </div>
              <div className="plan__price">{plans.vocational.stipend}</div>
            </div>

            <div
              className={`plan ${activePlan === "general" ? "active" : ""}`}
              onClick={() => setActivePlan("general")}
            >
              <div className="plan__meta">
                <div className="plan__radio">
                  <span className="plan__dot"></span>
                </div>
                <div className="plan__txt">
                  <h4>{plans.general.title}</h4>
                  <p>{plans.general.sub}</p>
                </div>
              </div>
              <div className="plan__price">{plans.general.stipend}</div>
            </div>

            <div
              className={`plan ${activePlan === "technical" ? "active" : ""}`}
              onClick={() => setActivePlan("technical")}
            >
              <div className="plan__meta">
                <div className="plan__radio">
                  <span className="plan__dot"></span>
                </div>
                <div className="plan__txt">
                  <h4>{plans.technical.title}</h4>
                  <p>{plans.technical.sub}</p>
                </div>
              </div>
              <div className="plan__price">{plans.technical.stipend}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

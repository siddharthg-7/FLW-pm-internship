"use client"

import { useState } from "react"

export function RefPackages() {
  const [activePlan, setActivePlan] = useState<"vocational" | "general" | "technical">("vocational")

  const plans = {
    vocational: {
      title: "Vocational & Polytechnic Stream",
      sub: "Mechanical, Electrical, Civil, ITI & 3-Year Diplomas",
      stipend: "₹5,000 / mo",
      cta: "Explore Vocational Opportunities",
      features: [
        "₹4,500 Monthly Central DBT Transfer",
        "₹500 Corporate CSR Monthly Top-Up",
        "₹6,000 One-time Incidentals Grant",
        "Automotive & Heavy Industry Shopfloor",
        "Accidental Insurance under PMSBY",
        "Government-backed Scheme Certificate",
      ],
    },
    general: {
      title: "General Undergraduate Stream",
      sub: "B.Com, B.Sc, B.A., BBA & Humanities Graduates",
      stipend: "₹5,000 / mo",
      cta: "Explore Corporate & Banking Roles",
      features: [
        "₹4,500 Monthly Central DBT Transfer",
        "₹500 Corporate CSR Monthly Top-Up",
        "₹6,000 One-time Incidentals Grant",
        "Retail Banking, Finance & Branch Operations",
        "Supply Chain & Corporate Logistics",
        "Zero Application Fee or Bond Commitment",
      ],
    },
    technical: {
      title: "Computing & Technical Stream",
      sub: "BCA, B.Sc Computer Science & Non-Premier Tech",
      stipend: "₹5,000 / mo",
      cta: "Explore Tech & Digital Openings",
      features: [
        "₹4,500 Monthly Central DBT Transfer",
        "₹500 Corporate CSR Monthly Top-Up",
        "₹6,000 One-time Incidentals Grant",
        "Enterprise IT & Digital Infrastructure",
        "Data Systems & Smart Manufacturing Telemetry",
        "Reserved from Premier-Institute Competition",
      ],
    },
  }

  const current = plans[activePlan]

  const scrollToForm = () => {
    const el = document.getElementById("internship-form")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <section className="section" id="packages">
      <div className="wrap">
        <div className="section__head reveal">
          <span className="eyebrow">Tailored Streams</span>
          <h2>Statutory Candidate Allocations</h2>
          <p>
            Choose your qualification stream to view your guaranteed statutory monthly stipend, grant entitlement, and corporate sector allocations.
          </p>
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

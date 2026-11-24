"use client"

import Image from "next/image"

export function RefJourney() {
  const steps = [
    {
      step: "Step 01 — Pre-Eligibility Verification",
      title: "Certainty before you apply",
      desc: "Instant mathematical rule checking against statutory scheme criteria (Age 21–24, educational stream, family income < ₹8L, non-IIT/IIM). No guessing, no wasted applications.",
      src: "/images/journey/journey-eligibility.jpg",
      rev: false,
    },
    {
      step: "Step 02 — Sector & District Matching",
      title: "Find opportunities near home",
      desc: "Filter verified corporate vacancies by your home district, preferred industrial cluster, and language preference across 28 states and Union Territories.",
      src: "/images/journey/journey-clusters.jpg",
      rev: true,
    },
    {
      step: "Step 03 — Official Portal Direct Application",
      title: "Pre-flight checklist & verified redirect",
      desc: "Review your Aadhaar mobile linkage and bank passbook for DBT, then redirect securely to the official Ministry portal at pminternship.mca.gov.in with 100% preparation.",
      src: "/images/journey/journey-apply.jpg",
      rev: false,
    },
  ]

  return (
    <section className="section journey" id="journey">
      <div className="wrap">
        <div className="section__head reveal">
          <span className="eyebrow">The Path to Opportunity</span>
          <h2>A 3-Step Journey Designed with Zero Friction</h2>
          <p>
            From your first eligibility check to verified official portal submission, we ensure you never face unexpected rejection.
          </p>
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

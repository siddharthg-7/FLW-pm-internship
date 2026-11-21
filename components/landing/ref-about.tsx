"use client"

export function RefAbout() {
  const scrollToFaq = () => {
    const el = document.getElementById("faq")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <section className="section about" id="about">
      <div className="wrap">
        <div className="about__grid">
          <div className="about__copy">
            <span className="badge">✶ Direct Benefit Transfer (DBT)</span>
            <h2>National Industry Experience with Complete Transparency</h2>
            <p>
              The Prime Minister&apos;s Internship Scheme is built on an uncompromising commitment: reserving high-value
              corporate training for youth from Tier-2, Tier-3, and rural institutions.
            </p>
            <p>
              By strictly excluding premier institutes (IIT/IIM/IISc) and charging zero application or processing fees,
              every statutory opportunity reaches genuine aspirants across India&apos;s 28 states.
            </p>
            <button onClick={scrollToFaq} className="pill pill--ghost">
              <span>Read Scheme Guidelines</span>
              <span className="ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
          </div>

          <div className="about__media">
            <div className="about__frame">
              <span className="about__chip about__chip--tl">100% Free Scheme</span>
              <span className="about__chip about__chip--tr">Aadhaar e-KYC</span>
              <div
                role="img"
                data-visual="field-2"
                aria-label="National PM Internship Infrastructure"
                className="procedural-visual"
              />
            </div>
            <div className="about__thumbs">
              <div role="img" data-visual="field-3" aria-label="Manufacturing" className="procedural-visual" />
              <div role="img" data-visual="field-1" aria-label="Digital Telemetry" className="procedural-visual" />
              <div role="img" data-visual="field-2" aria-label="Operations" className="procedural-visual" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

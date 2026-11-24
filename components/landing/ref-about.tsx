"use client"

import Image from "next/image"

export function RefAbout() {
  const scrollToFaq = () => {
    const el = document.getElementById("faq")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <section className="section about" id="about">
      <div className="wrap">
        <div className="about__grid">
          <div className="about__copy reveal-l">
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

          <div className="about__media reveal-r">
            <div className="about__frame">
              <span className="about__chip about__chip--tl">100% Free Scheme</span>
              <span className="about__chip about__chip--tr">Aadhaar e-KYC</span>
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

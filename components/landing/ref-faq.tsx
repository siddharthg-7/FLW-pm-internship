"use client"

import { useState } from "react"

export function RefFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0)

  const faqs = [
    {
      q: "What is the statutory age limit and how is it calculated?",
      a: "Candidates must be between 21 and 24 years of age on the scheme's application cutoff date. Proof of birth is verified via your High School (Class 10) marksheet or Aadhaar e-KYC on the official portal.",
    },
    {
      q: "How is the ₹5,000 monthly stipend paid out?",
      a: "The stipend is distributed monthly: ₹4,500 is credited directly by the Government of India via Direct Benefit Transfer (DBT) into your Aadhaar-linked bank account, while ₹500 is paid directly by the partner company through CSR funds. Additionally, you receive a ₹6,000 one-time grant upon joining.",
    },
    {
      q: "Are students from premier institutes (IIT, IIM, IISc) eligible?",
      a: "No. The scheme strictly excludes graduates of premier institutions (IIT, IIM, IISc, NLU, etc.) as well as candidates with higher degrees (MBA, CA, CMA, CS, MBBS, BDS) or regular government employees in their immediate family. This legally reserves 100% of openings for non-premier degree and diploma holders.",
    },
    {
      q: "Is there any application fee or registration charge?",
      a: "Zero fee. The Prime Minister's Internship Scheme is completely free. The Ministry of Corporate Affairs and partner companies never charge any fee for registration, selection, or placement. Never pay unauthorized intermediaries.",
    },
  ]

  const toggle = (idx: number) => {
    setOpenIndex(openIndex === idx ? null : idx)
  }

  return (
    <section className="section" id="faq">
      <div className="wrap faq__grid">
        <div className="faq__intro reveal-l">
          <h2>Common Questions About the Scheme</h2>
          <p>
            Clear, authoritative answers regarding eligibility criteria, DBT disbursement, and statutory rules.
          </p>

          <div className="faq__support">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 11.5a8.4 8.4 0 0 1-9 8.4L3 21l1.1-3.6A8.4 8.4 0 1 1 21 11.5Z" />
              <path d="M9 11h.01M12 11h.01M15 11h.01" />
            </svg>
            <h4>Official Scheme Portal</h4>
            <p>
              Applications and Aadhaar e-KYC must be completed on the official Ministry of Corporate Affairs portal.
            </p>
            <a
              href="https://pminternship.mca.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="pill pill--moss"
            >
              <span>Visit Official MCA Portal</span>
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

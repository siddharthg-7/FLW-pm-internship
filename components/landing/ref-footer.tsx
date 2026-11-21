"use client"

import Link from "next/link"
import { SchemeLogo } from "@/components/ui/scheme-logo"

export function RefFooter() {
  const scrollToForm = () => {
    const el = document.getElementById("internship-form")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer__top">
          {/* Professional Scheme Logo & Mandate */}
          <div className="footer__brand">
            <Link href="/" className="inline-block mb-3 hover:opacity-95 transition-opacity">
              <SchemeLogo lightMode={true} />
            </Link>
            <p>
              Authoritative discovery, provenance verification, and deterministic pre-eligibility engine for the Prime Minister&apos;s Internship Scheme.
            </p>
            <button onClick={scrollToForm} className="pill pill--moss !bg-[#1e3a8a] !text-white hover:!bg-[#172554]">
              <span>Find Vacancies</span>
              <span className="ico !bg-white/10 !text-white">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
          </div>

          {/* Scheme Streams */}
          <div className="footer__col">
            <h4>Scheme Streams</h4>
            <a href="#packages">Vocational & ITI</a>
            <a href="#packages">Polytechnic Diplomas</a>
            <a href="#packages">Commerce & Arts</a>
            <a href="#packages">Computing & Tech (BCA)</a>
          </div>

          {/* Entitlements */}
          <div className="footer__col">
            <h4>Entitlements</h4>
            <a href="#faq">₹5,000 Monthly Stipend</a>
            <a href="#faq">₹6,000 Joining Grant</a>
            <a href="#faq">PMSBY Insurance Cover</a>
            <a href="#faq">Direct Benefit Transfer (DBT)</a>
          </div>

          {/* Official Portals */}
          <div className="footer__col">
            <h4>Official Links</h4>
            <a href="https://pminternship.mca.gov.in" target="_blank" rel="noopener noreferrer">Official MCA Portal</a>
            <a href="https://www.mca.gov.in" target="_blank" rel="noopener noreferrer">Ministry of Corporate Affairs</a>
            <Link href="/admin">Administrator Portal</Link>
            <Link href="/student">Student Hub</Link>
          </div>
        </div>

        <div className="footer__bottom">
          <p>© 2026 Prime Minister&apos;s Internship Scheme Discovery Platform. All rights reserved.</p>
          <p>Government of India statutory CSR initiative for youth empowerment.</p>
        </div>
      </div>
    </footer>
  )
}

"use client"

import Link from "next/link"
import { SchemeLogo } from "@/components/ui/scheme-logo"
import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"

export function RefFooter() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)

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
            <p>{copy.footer.mandate}</p>
            <button onClick={scrollToForm} className="pill pill--moss !bg-[#1e3a8a] !text-white hover:!bg-[#172554]">
              <span>{copy.footer.findVacancies}</span>
              <span className="ico !bg-white/10 !text-white">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
          </div>

          {/* Scheme Streams */}
          <div className="footer__col">
            <h4>{copy.footer.col1Title}</h4>
            <a href="#packages">Vocational & ITI</a>
            <a href="#packages">Polytechnic Diplomas</a>
            <a href="#packages">Commerce & Arts</a>
            <a href="#packages">Computing & Tech (BCA)</a>
          </div>

          {/* Entitlements */}
          <div className="footer__col">
            <h4>{copy.footer.col2Title}</h4>
            <a href="#faq">₹5,000 Monthly Stipend</a>
            <a href="#faq">₹6,000 Joining Grant</a>
            <a href="#faq">PMSBY Insurance Cover</a>
            <a href="#faq">Direct Benefit Transfer (DBT)</a>
          </div>

          {/* Official Portals */}
          <div className="footer__col">
            <h4>{copy.footer.col3Title}</h4>
            <a href="https://pminternship.mca.gov.in" target="_blank" rel="noopener noreferrer">Official MCA Portal</a>
            <a href="https://www.mca.gov.in" target="_blank" rel="noopener noreferrer">Ministry of Corporate Affairs</a>
            <Link href="/admin">{copy.nav.adminPortal}</Link>
            <Link href="/student">{copy.nav.myMatches}</Link>
          </div>
        </div>

        <div className="footer__bottom">
          <p>{copy.footer.copyright}</p>
          <p>{copy.footer.disclaimer}</p>
        </div>
      </div>
    </footer>
  )
}

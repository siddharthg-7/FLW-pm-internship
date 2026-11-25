"use client"

import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"

export function RefAssurance() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)

  const companies = [
    "Tata Motors",
    "Reliance Industries",
    "Larsen & Toubro",
    "State Bank of India",
    "Mahindra & Mahindra",
    "HDFC Bank",
    "BHEL",
    "NTPC",
    "Maruti Suzuki",
    "Infosys CSR",
    "ITC Limited",
    "ONGC",
  ]
  const track = [...companies, ...companies]

  return (
    <div className="assurance">
      <div className="wrap">
        <p>{copy.assurance.heading}</p>
      </div>
      <div className="assurance__track">
        {track.map((item, idx) => (
          <span key={idx}>{item}</span>
        ))}
      </div>
    </div>
  )
}

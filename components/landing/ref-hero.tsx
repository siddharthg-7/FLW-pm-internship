"use client"

import Image from "next/image"
import { DotField } from "@/components/ui/dot-field"
import WavyRippleBackground from "@/components/lightswind/wavy-ripple-background"

export function RefHero() {
  const scrollToForm = () => {
    const el = document.getElementById("internship-form")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  const scrollToPackages = () => {
    const el = document.getElementById("packages")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  const marqueeCards = [
    {
      title: "Manufacturing & Automotive",
      desc: "Tata Motors, Maruti Suzuki, M&M • Pune, Chakan & Chennai clusters",
      src: "/images/sectors/manufacturing-automotive.jpg",
    },
    {
      title: "Banking & Financial Services",
      desc: "SBI, HDFC, ICICI • Operations, Branch & Compliance roles",
      src: "/images/sectors/banking-finance.jpg",
    },
    {
      title: "Digital Infrastructure & IT",
      desc: "Infosys, L&T Technology • Cloud, Telemetry & IT Support",
      src: "/images/sectors/digital-infrastructure.jpg",
    },
    {
      title: "Energy & Heavy Engineering",
      desc: "BHEL, NTPC, ONGC, L&T • Power, Plant & Civil Maintenance",
      src: "/images/sectors/energy-engineering.jpg",
    },
  ]

  // Double the list for seamless continuous infinite marquee
  const trackItems = [...marqueeCards, ...marqueeCards]

  const tickerItems = [
    "₹5,000 Monthly Stipend",
    "Central DBT Direct Transfer",
    "₹6,000 One-time Grant",
    "Top 500 Corporates",
    "100% Free Application",
    "28 States & UTs",
    "27 Regional Languages",
    "Statutory Government Assurance",
  ]
  const tickerTrack = [...tickerItems, ...tickerItems]

  return (
    <>
      <section className="hero" id="top">
        {/* 1. Base Layer: Interactive DotField WebGL Canvas (Ashoka Blue / Slate) */}
        <div className="absolute inset-0 z-0">
          <DotField
            gradientFrom="#0f2b48"
            gradientTo="#1e3a8a"
            glowColor="#d97706"
            dotRadius={1.2}
            dotSpacing={16}
            pattern="grid"
            cursorRadius={180}
            bulgeStrength={0.3}
            twist={0}
            glowRadius={130}
            glowIntensity={0.4}
            baseOpacity={0.22}
            waveAmplitude={0}
            sparkle={false}
            speed={0.35}
            interactive={true}
            holdToZoom={false}
            intro={true}
            lightMode={true}
            opacity={0.7}
          />
        </div>

        {/* 2. Middle Layer: Wavy Ripple WebGL Overlay (Subtle Gold/Navy) */}
        <WavyRippleBackground
          waveColor="#1e3a8a"
          backgroundColor="transparent"
          speed={0.9}
          frequency={15.0}
          amplitude={0.03}
          ringSharpness={3.0}
          maxOpacity={0.22}
          className="z-[1] pointer-events-none"
        />

        {/* 3. Ambient Drifting Blobs */}
        <div className="blob blob--1"></div>
        <div className="blob blob--2"></div>

        {/* 4. Foreground Hero Content */}
        <div className="hero__inner">
          {/* Trust Avatars & Badge */}
          <div className="trust">
            <div className="trust__avatars">
              <span className="trust__avatar-item">MCA</span>
              <span className="trust__avatar-item">DBT</span>
              <span className="trust__avatar-item">CSR</span>
              <span className="trust__avatar-item">GOI</span>
            </div>
            <p>
              Over <b>1.25 Crore Opportunities</b> backed by Government of India & Top 500 Corporates
            </p>
          </div>

          {/* Grand Serif Headline */}
          <h1 className="serif">
            Real corporate pathways for India&apos;s youth, <em>guaranteed</em>, across premier industry
          </h1>

          {/* Subtitle */}
          <p className="hero__sub">
            The Prime Minister&apos;s Internship Scheme provides 12-month corporate internships with a statutory
            ₹5,000 monthly stipend and ₹6,000 incidentals grant. Direct DBT transfers with zero application fee.
          </p>

          {/* Dual Pill Action Buttons */}
          <div className="hero__ctas">
            <button onClick={scrollToForm} className="pill pill--moss">
              <span>Find Opportunities</span>
              <span className="ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
            <button onClick={scrollToPackages} className="pill pill--ghost">
              <span>Check Stream Eligibility</span>
              <span className="ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M20 6 9 17l-5-5" />
                </svg>
              </span>
            </button>
          </div>
        </div>

        {/* Infinite Hero Marquee Track with Real Photography */}
        <div className="hero__marquee">
          <div className="marquee-track" id="heroTrack">
            {trackItems.map((item, idx) => (
              <div key={idx} className="mcard">
                <Image
                  src={item.src}
                  alt={item.title}
                  width={340}
                  height={440}
                  className="w-full h-full object-cover"
                  priority={idx < 4}
                />
                <div className="mcard__chip">
                  <h4>{item.title}</h4>
                  <p>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Infinite Ticker Ribbon */}
      <div className="ticker">
        <div className="ticker-track" id="tickerTrack">
          {tickerTrack.map((item, idx) => (
            <span key={idx}>
              {item}
              <i className="dot"></i>
            </span>
          ))}
        </div>
      </div>
    </>
  )
}

"use client"

import Image from "next/image"
import { DotField } from "@/components/ui/dot-field"
import WavyRippleBackground from "@/components/lightswind/wavy-ripple-background"
import { useLanguage } from "@/hooks/use-language"
import { getLandingCopy } from "@/lib/landing-i18n"

export function RefHero() {
  const { language } = useLanguage()
  const copy = getLandingCopy(language)

  const scrollToForm = () => {
    const el = document.getElementById("internship-form")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  const scrollToPackages = () => {
    const el = document.getElementById("packages")
    if (el) el.scrollIntoView({ behavior: "smooth" })
  }

  const sectorImages = [
    "/images/sectors/manufacturing-automotive.jpg",
    "/images/sectors/banking-finance.jpg",
    "/images/sectors/digital-infrastructure.jpg",
    "/images/sectors/energy-engineering.jpg",
  ]

  const marqueeCards = copy.hero.marquee.map((item, idx) => ({
    ...item,
    src: sectorImages[idx % sectorImages.length],
  }))

  // Double the list for seamless continuous infinite marquee
  const trackItems = [...marqueeCards, ...marqueeCards]

  const tickerItems = copy.hero.ticker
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
              {copy.hero.trustTextPrefix}
              <b>{copy.hero.trustTextBold}</b>
              {copy.hero.trustTextSuffix}
            </p>
          </div>

          {/* Grand Serif Headline */}
          <h1 className="serif">
            {copy.hero.headlineStart}
            <em>{copy.hero.headlineEm}</em>
            {copy.hero.headlineEnd}
          </h1>

          {/* Subtitle */}
          <p className="hero__sub">{copy.hero.subtitle}</p>

          {/* Dual Pill Action Buttons */}
          <div className="hero__ctas">
            <button onClick={scrollToForm} className="pill pill--moss">
              <span>{copy.hero.ctaPrimary}</span>
              <span className="ico">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </span>
            </button>
            <button onClick={scrollToPackages} className="pill pill--ghost">
              <span>{copy.hero.ctaSecondary}</span>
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

"use client"

import { useLanguage } from "@/hooks/use-language"
import { Button } from "@/components/ui/button"
import { ArrowRight, ShieldCheck, Sparkles, Building2, Wallet } from "lucide-react"
import { DotField } from "@/components/ui/dot-field"
import WavyRippleBackground from "@/components/lightswind/wavy-ripple-background"

export function HeroSection() {
  const { t } = useLanguage()

  const scrollToForm = () => {
    const formSection = document.getElementById("internship-form")
    if (formSection) {
      formSection.scrollIntoView({ behavior: "smooth" })
    }
  }

  return (
    <div className="relative w-full min-h-[620px] flex items-center justify-center py-16 sm:py-20 lg:py-24 overflow-hidden">
      {/* 1. Interactive DotField WebGL Canvas Background (Base Layer) */}
      <div className="absolute inset-0 z-0">
        <DotField
          gradientFrom="#1d4ed8"
          gradientTo="#0284c7"
          glowColor="#3b82f6"
          dotRadius={1.25}
          dotSpacing={16}
          pattern="grid"
          cursorRadius={200}
          bulgeStrength={0.35}
          twist={0}
          glowRadius={140}
          glowIntensity={0.5}
          baseOpacity={0.28}
          waveAmplitude={0}
          sparkle={false}
          speed={0.4}
          interactive={true}
          holdToZoom={false}
          intro={true}
          lightMode={true}
          opacity={0.85}
        />
      </div>

      {/* 2. Wavy Ripple WebGL Overlay (Middle Layer) */}
      <WavyRippleBackground
        waveColor="#3b82f6"
        backgroundColor="transparent"
        speed={1.2}
        frequency={18.0}
        amplitude={0.04}
        ringSharpness={3.5}
        maxOpacity={0.35}
        className="z-[1] pointer-events-none"
      />



      <div className="relative z-10 px-4 py-8 max-w-4xl mx-auto text-center pointer-events-auto">
        {/* Institutional Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 mb-6 rounded-full bg-white/90 border border-slate-200 shadow-xs text-slate-700 text-xs sm:text-sm font-medium backdrop-blur-md">
          <span className="flex h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
          <span className="font-semibold text-slate-900">Government of India</span>
          <span className="text-slate-400">•</span>
          <span>PM Internship Scheme 2024–2025</span>
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold mb-6 text-balance leading-tight text-slate-900 tracking-tight">
          {t.title}
        </h1>
        <p className="text-lg sm:text-xl sm:leading-relaxed mb-6 font-semibold text-balance text-slate-800 max-w-3xl mx-auto">
          {t.subtitle}
        </p>
        <p className="text-sm sm:text-base max-w-2xl mx-auto mb-10 text-pretty leading-relaxed text-slate-600">
          {t.description}
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Button
            size="lg"
            className="bg-blue-600 hover:bg-blue-700 text-white font-medium px-8 py-3.5 text-base gap-2 shadow-sm hover:shadow-md transition-all rounded-xl"
            onClick={scrollToForm}
          >
            {t.findInternships}
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="border-slate-300 bg-white/90 hover:bg-white text-slate-800 hover:text-blue-600 font-medium px-7 py-3.5 text-base backdrop-blur-sm shadow-xs transition-all rounded-xl"
            onClick={scrollToForm}
          >
            {t.learnMore}
          </Button>
        </div>

        {/* Institutional Trust Highlights */}
        <div className="mt-12 pt-8 border-t border-slate-200/70 max-w-3xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
          <div className="p-3 rounded-xl bg-white/70 border border-slate-200/60 backdrop-blur-xs shadow-xs">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <Wallet className="w-3.5 h-3.5 text-blue-600" />
              <span>Monthly Stipend</span>
            </div>
            <span className="text-sm sm:text-base font-bold text-slate-900">₹5,000 / mo</span>
          </div>

          <div className="p-3 rounded-xl bg-white/70 border border-slate-200/60 backdrop-blur-xs shadow-xs">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <Building2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Partner Orgs</span>
            </div>
            <span className="text-sm sm:text-base font-bold text-slate-900">Top 500 Cos</span>
          </div>

          <div className="p-3 rounded-xl bg-white/70 border border-slate-200/60 backdrop-blur-xs shadow-xs">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              <span>One-Time Grant</span>
            </div>
            <span className="text-sm sm:text-base font-bold text-slate-900">₹6,000 Support</span>
          </div>

          <div className="p-3 rounded-xl bg-white/70 border border-slate-200/60 backdrop-blur-xs shadow-xs">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
              <Sparkles className="w-3.5 h-3.5 text-blue-600" />
              <span>Matching</span>
            </div>
            <span className="text-sm sm:text-base font-bold text-blue-600">AI-Powered</span>
          </div>
        </div>
      </div>
    </div>
  )
}

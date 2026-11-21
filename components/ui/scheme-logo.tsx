"use client"

import React from "react"

interface SchemeLogoProps {
  className?: string
  showTagline?: boolean
  lightMode?: boolean
}

// 12 Double-Spoke Symmetry (representing 24 spokes of Ashoka Chakra)
// Fixed precision constants to guarantee identical SSR & client hydration output
const ASHOKA_SPOKES = [
  { deg: 0, x2: "29", y2: "16" },
  { deg: 30, x2: "27.26", y2: "22.5" },
  { deg: 60, x2: "22.5", y2: "27.26" },
  { deg: 90, x2: "16", y2: "29" },
  { deg: 120, x2: "9.5", y2: "27.26" },
  { deg: 150, x2: "4.74", y2: "22.5" },
  { deg: 180, x2: "3", y2: "16" },
  { deg: 210, x2: "4.74", y2: "9.5" },
  { deg: 240, x2: "9.5", y2: "4.74" },
  { deg: 270, x2: "16", y2: "3" },
  { deg: 300, x2: "22.5", y2: "4.74" },
  { deg: 330, x2: "27.26", y2: "9.5" },
]

export function SchemeLogo({ className = "", showTagline = true, lightMode = false }: SchemeLogoProps) {
  const primaryNavy = lightMode ? "#ffffff" : "#0f2b48"
  const saffronGold = "#d97706"
  const emeraldGreen = "#047857"
  const mutedText = lightMode ? "rgba(255, 255, 255, 0.75)" : "#64748b"

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      {/* Sovereign Geometric Emblem */}
      <div className="relative w-10 h-10 flex-shrink-0 flex items-center justify-center">
        {/* Outer Circular Gradient Shield */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-[#0f2b48] via-[#1e3a8a] to-[#047857] shadow-sm flex items-center justify-center p-0.5">
          <div className="w-full h-full rounded-[10px] bg-[#ffffff] flex items-center justify-center relative overflow-hidden">
            {/* National Tricolor Diagonal Subtle Accent */}
            <div className="absolute top-0 right-0 w-3 h-3 bg-[#d97706] rounded-bl-full opacity-80" />
            <div className="absolute bottom-0 left-0 w-3 h-3 bg-[#047857] rounded-tr-full opacity-80" />

            {/* Ashoka Wheel Vector */}
            <svg
              viewBox="0 0 32 32"
              className="w-6 h-6 text-[#0f2b48] relative z-10 transition-transform duration-500 hover:rotate-90"
              fill="none"
              stroke="currentColor"
            >
              {/* Central Hub */}
              <circle cx="16" cy="16" r="3" fill="#0f2b48" />
              <circle cx="16" cy="16" r="1.2" fill="#ffffff" />

              {/* Outer Rim */}
              <circle cx="16" cy="16" r="13" strokeWidth="1.6" stroke="#0f2b48" />
              <circle cx="16" cy="16" r="14.2" strokeWidth="0.8" stroke="#d97706" strokeDasharray="1.5 1.5" />

              {/* 12 Double-Spoke Symmetry (representing 24 spokes of Ashoka Chakra) */}
              {ASHOKA_SPOKES.map((spoke) => (
                <line
                  key={spoke.deg}
                  x1="16"
                  y1="16"
                  x2={spoke.x2}
                  y2={spoke.y2}
                  strokeWidth="1.1"
                  stroke="#1e3a8a"
                />
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Brand Typography */}
      <div className="flex flex-col text-left">
        <div className="flex items-center gap-1.5 leading-none">
          <span
            className="font-serif text-lg sm:text-xl font-bold tracking-tight"
            style={{ color: primaryNavy }}
          >
            PM INTERNSHIP
          </span>
          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-600 border border-amber-500/20">
            SCHEME
          </span>
        </div>
        {showTagline && (
          <span
            className="text-[10px] uppercase font-semibold tracking-[0.2em] mt-0.5"
            style={{ color: mutedText }}
          >
            Government of India
          </span>
        )}
      </div>
    </div>
  )
}

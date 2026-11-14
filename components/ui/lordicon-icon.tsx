"use client"

import React, { useEffect, useRef } from "react"
import type { AnimationItem } from "lottie-web"

interface LordiconIconProps {
  animationData: Record<string, unknown>
  size?: number
  className?: string
  loop?: boolean
  autoplay?: boolean
}

export function LordiconIcon({
  animationData,
  size = 48,
  className = "",
  loop = true,
  autoplay = true,
}: LordiconIconProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const animRef = useRef<AnimationItem | null>(null)

  useEffect(() => {
    let isCancelled = false

    import("lottie-web").then((lottieModule) => {
      if (isCancelled || !containerRef.current) return

      if (animRef.current) {
        animRef.current.destroy()
      }

      animRef.current = lottieModule.default.loadAnimation({
        container: containerRef.current,
        renderer: "svg",
        loop,
        autoplay,
        animationData,
      })
    })

    return () => {
      isCancelled = true
      if (animRef.current) {
        animRef.current.destroy()
        animRef.current = null
      }
    }
  }, [animationData, loop, autoplay])

  return (
    <div
      ref={containerRef}
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${className}`}
      onMouseEnter={() => {
        if (animRef.current) {
          animRef.current.goToAndPlay(0, true)
        }
      }}
    />
  )
}

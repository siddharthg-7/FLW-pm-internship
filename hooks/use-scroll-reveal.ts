"use client"

import { useEffect } from "react"

/**
 * Attaches an IntersectionObserver to elements matching .reveal, .reveal-l, .reveal-r
 * replicating the editorial scroll-triggered reveal animations from reference-design.
 */
export function useScrollReveal(dependencies: any[] = []) {
  useEffect(() => {
    if (typeof window === "undefined") return

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const elements = document.querySelectorAll<HTMLElement>(".reveal, .reveal-l, .reveal-r")

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach((el) => el.classList.add("is-visible"))
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible")
            observer.unobserve(entry.target)
          }
        })
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -30px 0px",
      }
    )

    elements.forEach((el) => {
      const rect = el.getBoundingClientRect()
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        el.classList.add("is-visible")
      } else {
        observer.observe(el)
      }
    })

    return () => {
      observer.disconnect()
    }
  }, dependencies)
}

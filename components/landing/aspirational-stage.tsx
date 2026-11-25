"use client"

import React, { useEffect, useRef, useState } from "react"
import { el, pen, shape, blot, paint, limb, shoe, place, inkDefs, run, f, pt, PEN, PAPER, type Vec } from "@/lib/line-art/ink"
import { gait } from "@/lib/line-art/gait"
import { spring, pendulum, pointerWind, ease, clamp } from "@/lib/line-art/motion"
import { palette, applyPalette, nightTint, rgb } from "@/lib/line-art/daynight"
import { Sparkles, Sun, Moon, Wind as WindIcon, Play, Pause } from "lucide-react"

export function AspirationalStage() {
  const containerRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement | null>(null)
  const [isPlaying, setIsPlaying] = useState(true)
  const [timeOfDay, setTimeOfDay] = useState(0.42) // Midday by default
  const [interactionHint, setInteractionHint] = useState("Move pointer for wind · Click candidates to interact")

  useEffect(() => {
    if (!containerRef.current) return

    const W = 960
    const H = 380
    const GROUND = 310
    const SCALE = 1.05

    // Create Root SVG
    const svg = el("svg", {
      viewBox: `0 0 ${W} ${H}`,
      role: "img",
      "aria-label": "Animated editorial line art of PM Internship Scheme aspirants walking toward industrial and commercial corporate hubs",
      class: "w-full h-auto select-none rounded-[var(--r-md)] border border-[var(--hair)] shadow-inner transition-colors duration-700",
      style: "background: var(--paper); touch-action: none;",
    })
    svgRef.current = svg
    containerRef.current.innerHTML = ""
    containerRef.current.appendChild(svg)

    const { filter } = inkDefs(svg, "scheme-stage")

    // --- Dynamic Sky Layer ---
    const skyRect = el("rect", { width: W, height: GROUND + 20, fill: "none", opacity: 0.8 }, svg)

    // Scene Group with Organic Wobble Filter
    const scene = el("g", { filter }, svg)

    // --- Background Industrial & Civic Elevation Architecture ---
    // 1. Tata / Maruti Heavy Engineering Bay (Sawtooth Roof & Steel Trusses)
    shape(scene, 1.1).setAttribute(
      "d",
      `M20 ${GROUND} L20 180 L60 140 L60 180 L100 140 L100 180 L140 140 L140 180 L180 140 L180 230 L260 230 L260 ${GROUND}Z`
    )
    pen(scene, 0.6).setAttribute(
      "d",
      `M20 180 L180 180 M40 160 L60 180 M80 160 L100 180 M120 160 L140 180 M160 160 L180 180`
    )
    // Factory shopfloor windows
    for (let i = 0; i < 4; i++) {
      shape(scene, 0.7).setAttribute("d", `M${36 + i * 36} 200 h22 v34 h-22 Z`)
      pen(scene, 0.45).setAttribute("d", `M${47 + i * 36} 200 v34 M${36 + i * 36} 217 h22`)
    }

    // 2. Central Civic Gateway & Ashoka Hub
    shape(scene, 1.2).setAttribute(
      "d",
      `M340 ${GROUND} L340 150 Q480 110 620 150 L620 ${GROUND} M380 ${GROUND} L380 180 Q480 150 580 180 L580 ${GROUND}Z`
    )
    // Central Pillar detailing
    pen(scene, 0.55).setAttribute("d", `M480 130 L480 165 M440 140 L440 170 M520 140 L520 170`)

    // Ashoka Chakra Emblem in Sky Elevation
    const chakraG = el("g", { transform: `translate(480, 78)` }, scene)
    el("circle", { cx: 0, cy: 0, r: 24, fill: PAPER, stroke: "currentColor", "stroke-width": 1.2 }, chakraG)
    el("circle", { cx: 0, cy: 0, r: 4.5, fill: "currentColor" }, chakraG)
    const spokeG = el("g", {}, chakraG)
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180
      pen(spokeG, 0.7).setAttribute(
        "d",
        `M${f(Math.cos(rad) * 4.5)} ${f(Math.sin(rad) * 4.5)} L${f(Math.cos(rad) * 24)} ${f(Math.sin(rad) * 24)}`
      )
    }

    // 3. Right: Commercial Banking Façade (Columns & Rupee Crest) + IT Cluster
    shape(scene, 1.1).setAttribute(
      "d",
      `M700 ${GROUND} L700 130 L930 130 L930 ${GROUND}Z`
    )
    // Classical Banking Pediment & Pillars
    shape(scene, 1.2).setAttribute("d", `M690 130 L815 80 L940 130 Z`)
    // Rupee symbol crest in pediment
    pen(scene, 0.9).setAttribute("d", `M810 102 h10 M810 108 h10 M813 102 c4 0 6 2 6 5 c0 4 -6 6 -6 6 l8 9`)
    for (let col = 0; col < 5; col++) {
      shape(scene, 0.8).setAttribute("d", `M${715 + col * 46} 130 h18 v${GROUND - 130} h-18 Z`)
    }

    // 4. Ground Promenade with Paving & Street Lamps
    pen(scene, 1.2).setAttribute("d", `M0 ${GROUND} L${W} ${GROUND} M0 ${GROUND + 12} L${W} ${GROUND + 12}`)
    pen(scene, 0.6).setAttribute(
      "d",
      Array.from({ length: 32 }, (_, i) => `M${i * 30 + 10} ${GROUND} l0 12`).join(" ")
    )

    // Street Lamps with Ambient Lights
    const lampPositions = [280, 660]
    lampPositions.forEach((lx) => {
      shape(scene, 0.9).setAttribute("d", `M${lx - 2} ${GROUND} L${lx - 1} 160 L${lx + 1} 160 L${lx + 2} ${GROUND}Z`)
      shape(scene, 0.8).setAttribute("d", `M${lx - 10} 160 L${lx + 10} 160 L${lx + 7} 145 L${lx - 7} 145Z`)
      pen(scene, 0.6).setAttribute("d", `M${lx} 145 L${lx} 138`)
    })

    // Tricolor Ribbon Banner on civic pillar
    const flagG = el("g", { transform: `translate(480, 160)` }, scene)
    const saffronRibbon = paint(flagG, "#d97706", 0.9)
    const whiteRibbon = paint(flagG, "#ffffff", 0.9)
    const emeraldRibbon = paint(flagG, "#047857", 0.9)

    // --- Candidate 1: Ramesh (Polytechnic Mechanical Diploma, Shopfloor Tooling & Blueprint) ---
    const figRamesh = el("g", { style: "cursor: pointer" }, scene)
    const rameshArmFar = limb(figRamesh, 3.6)
    const rameshLegs = [limb(figRamesh, 4.2), limb(figRamesh, 4.2)]
    const rameshShoes = [blot(figRamesh), blot(figRamesh)]
    const rameshApron = paint(figRamesh, "#1e3a8a", PEN * 0.8) // Deep industrial blue coat
    const rameshHead = el("ellipse", { rx: 3.8, ry: 4.8, fill: PAPER, stroke: "currentColor", "stroke-width": PEN }, figRamesh)
    const rameshCap = blot(figRamesh)
    const rameshArmNear = limb(figRamesh, 3.6)
    const rameshBlueprint = paint(figRamesh, "#d97706", PEN * 0.7) // Golden rolled blueprint

    // --- Candidate 2: Priya (Commerce / B.Com Graduate with Banking Portfolio) ---
    const figPriya = el("g", { style: "cursor: pointer" }, scene)
    const priyaArmFar = limb(figPriya, 3.4)
    const priyaLegs = [limb(figPriya, 4.0), limb(figPriya, 4.0)]
    const priyaShoes = [blot(figPriya), blot(figPriya)]
    const priyaJacket = paint(figPriya, "#047857", PEN * 0.8) // Tiranga emerald formal coat
    const priyaHead = el("ellipse", { rx: 3.6, ry: 4.6, fill: PAPER, stroke: "currentColor", "stroke-width": PEN }, figPriya)
    const priyaHair = blot(figPriya)
    const priyaArmNear = limb(figPriya, 3.4)
    const priyaPortfolio = paint(figPriya, "#78350f", PEN * 0.7) // Leather portfolio folder

    // --- Candidate 3: Ankit (BCA Computing Graduate with Laptop Bag) ---
    const figAnkit = el("g", { style: "cursor: pointer" }, scene)
    const ankitArmFar = limb(figAnkit, 3.6)
    const ankitLegs = [limb(figAnkit, 4.2), limb(figAnkit, 4.2)]
    const ankitShoes = [blot(figAnkit), blot(figAnkit)]
    const ankitJacket = shape(figAnkit)
    const ankitHead = el("ellipse", { rx: 3.7, ry: 4.7, fill: PAPER, stroke: "currentColor", "stroke-width": PEN }, figAnkit)
    const ankitArmNear = limb(figAnkit, 3.6)
    const ankitBag = paint(figAnkit, "#0f2b48", PEN * 0.7) // Tech navy messenger bag

    // Motion Physics & Gaits
    const walkRamesh = gait({ kind: "walk", stride: 22, period: 1.15 })
    const walkPriya = gait({ kind: "walk", stride: 20, period: 1.05 })
    const walkAnkit = gait({ kind: "walk", stride: 24, period: 0.98 })

    const wind = pointerWind(svg, 0.3)
    const rameshSwing = spring(45, 7)
    const priyaSwing = spring(50, 8)
    const ribbonSpring = pendulum(12, 1.4)

    let phaseRamesh = 0.2
    let xRamesh = 80
    let rameshTipT = -1

    let phasePriya = 0.7
    let xPriya = 360
    let priyaWaveT = -1

    let phaseAnkit = 0.4
    let xAnkit = 660
    let ankitCheckT = -1

    figRamesh.addEventListener("pointerdown", (e) => {
      e.stopPropagation()
      if (rameshTipT < 0) {
        rameshTipT = 0
        setInteractionHint("Ramesh (Polytechnic Mechanical): Verifying shopfloor tooling schematics")
      }
    })

    figPriya.addEventListener("pointerdown", (e) => {
      e.stopPropagation()
      if (priyaWaveT < 0) {
        priyaWaveT = 0
        setInteractionHint("Priya (B.Com Commerce): Presenting corporate branch management portfolio")
      }
    })

    figAnkit.addEventListener("pointerdown", (e) => {
      e.stopPropagation()
      if (ankitCheckT < 0) {
        ankitCheckT = 0
        setInteractionHint("Ankit (BCA Computing): Connecting to enterprise cloud telemetry hub")
      }
    })

    // Main 60 FPS Render Cycle
    const stopLoop = run((t, dt) => {
      wind.step(t)

      // Time of Day Palette Transition
      const currentTau = timeOfDay
      const pal = palette(currentTau)
      applyPalette(svg, pal)

      // Sky Background Gradient Tint
      skyRect.setAttribute("fill", rgb(pal.bottom))

      // Rotating Ashoka Chakra
      chakraG.setAttribute("transform", `translate(480, 78) rotate(${f((t * 12) % 360)})`)

      // Fluttering Tricolor Banner
      const rTheta = ribbonSpring.step(wind.value * 18 + Math.sin(t * 3) * 6, dt)
      const rW = 32
      saffronRibbon.setAttribute("d", `M0 0 Q${16 + rTheta} -4 ${rW} -2 L${rW} 6 Q${16 + rTheta} 4 0 8 Z`)
      whiteRibbon.setAttribute("d", `M0 8 Q${16 + rTheta} 4 ${rW} 6 L${rW} 14 Q${16 + rTheta} 12 0 16 Z`)
      emeraldRibbon.setAttribute("d", `M0 16 Q${16 + rTheta} 12 ${rW} 14 L${rW} 22 Q${16 + rTheta} 20 0 24 Z`)

      // --- Candidate 1: Ramesh Update ---
      let rameshGo = 1
      if (rameshTipT >= 0) {
        rameshTipT += dt
        rameshGo = rameshTipT < 0.3 ? 1 - ease(rameshTipT / 0.3) : rameshTipT < 1.1 ? 0 : ease((rameshTipT - 1.1) / 0.4)
        if (rameshTipT > 1.5) rameshTipT = -1
      }
      phaseRamesh += (dt / walkRamesh.period) * rameshGo
      xRamesh += walkRamesh.speed * SCALE * dt * rameshGo
      if (xRamesh > W + 60) xRamesh = -40
      place(figRamesh, xRamesh, GROUND, 1, SCALE)

      const pR = walkRamesh.pose(phaseRamesh, rameshGo)
      pR.feet.forEach((fo, i) => {
        rameshLegs[i].draw([pR.hip, fo.knee, fo.ankle], [0.3, 0.8])
        shoe(rameshShoes[i], fo.ankle, fo.pitch)
      })
      figRamesh.insertBefore(rameshLegs[pR.front].g, rameshApron)

      // Ramesh Apron and Rolled Blueprints
      const bR = pR.bob
      const shR: Vec = [41, 41 + bR]
      const kFR = pR.feet[pR.front].knee
      rameshApron.setAttribute(
        "d",
        `M${f(shR[0] - 6)} ${f(shR[1] + 1)} L${f(shR[0] + 5)} ${f(shR[1] + 1)} L${f(Math.max(kFR[0] + 2, 46))} 90 L30 90 L32 ${f(70 + bR)}Z`
      )
      rameshHead.setAttribute("cx", f(42))
      rameshHead.setAttribute("cy", f(31.5 + bR))
      rameshCap.setAttribute("d", `M36 ${f(29 + bR)} L48 ${f(29 + bR)} L46 ${f(25 + bR)} L38 ${f(25 + bR)}Z`)

      const armR = rameshSwing.step((pR.feet[0].ankle[0] - 40) * 0.9 * rameshGo, dt) * (Math.PI / 180)
      rameshArmFar.draw([[shR[0] - 1, shR[1] + 2], [shR[0] + 16 * Math.sin(-armR), shR[1] + 18], [shR[0] + 16 * Math.sin(-armR), shR[1] + 32]])
      rameshArmNear.draw([[shR[0] + 2, shR[1] + 2], [shR[0] + 15 * Math.sin(armR), shR[1] + 17], [shR[0] + 14 * Math.sin(armR), shR[1] + 32]])
      rameshBlueprint.setAttribute("d", `M${f(shR[0] + 12 * Math.sin(armR) - 4)} ${f(shR[1] + 24)} L${f(shR[0] + 12 * Math.sin(armR) + 16)} ${f(shR[1] + 36)} L${f(shR[0] + 12 * Math.sin(armR) + 14)} ${f(shR[1] + 38)} L${f(shR[0] + 12 * Math.sin(armR) - 6)} ${f(shR[1] + 26)}Z`)

      // --- Candidate 2: Priya Update ---
      let priyaGo = 1
      if (priyaWaveT >= 0) {
        priyaWaveT += dt
        priyaGo = priyaWaveT < 0.25 ? 1 - ease(priyaWaveT / 0.25) : priyaWaveT < 1.0 ? 0 : ease((priyaWaveT - 1.0) / 0.35)
        if (priyaWaveT > 1.4) priyaWaveT = -1
      }
      phasePriya += (dt / walkPriya.period) * priyaGo
      xPriya += walkPriya.speed * SCALE * dt * priyaGo
      if (xPriya > W + 60) xPriya = -40
      place(figPriya, xPriya, GROUND, 1, SCALE)

      const pP = walkPriya.pose(phasePriya, priyaGo)
      pP.feet.forEach((fo, i) => {
        priyaLegs[i].draw([pP.hip, fo.knee, fo.ankle], [0.3, 0.8])
        shoe(priyaShoes[i], fo.ankle, fo.pitch)
      })
      figPriya.insertBefore(priyaLegs[pP.front].g, priyaJacket)

      const bP = pP.bob
      const shP: Vec = [41, 41 + bP]
      priyaJacket.setAttribute(
        "d",
        `M${f(shP[0] - 5)} ${f(shP[1] + 1)} L${f(shP[0] + 5)} ${f(shP[1] + 1)} L${f(48)} 88 L34 88 L34 ${f(68 + bP)}Z`
      )
      priyaHead.setAttribute("cx", f(42))
      priyaHead.setAttribute("cy", f(31.5 + bP))
      priyaHair.setAttribute("d", `M36 ${f(32 + bP)} Q42 ${f(23 + bP)} 48 ${f(32 + bP)} Q49 ${f(38 + bP)} 44 ${f(38 + bP)} Q40 ${f(35 + bP)} 36 ${f(32 + bP)}Z`)

      const armP = priyaSwing.step((pP.feet[0].ankle[0] - 40) * 0.85 * priyaGo, dt) * (Math.PI / 180)
      priyaArmFar.draw([[shP[0] - 1, shP[1] + 2], [shP[0] + 15 * Math.sin(-armP), shP[1] + 17], [shP[0] + 15 * Math.sin(-armP), shP[1] + 30]])
      if (priyaWaveT >= 0 && priyaWaveT < 1.0) {
        // Waving hand
        priyaArmNear.draw([[shP[0] + 2, shP[1] + 2], [shP[0] + 14, shP[1] + 12], [shP[0] + 18 + Math.sin(t * 12) * 3, shP[1] - 4]])
      } else {
        priyaArmNear.draw([[shP[0] + 2, shP[1] + 2], [shP[0] + 15 * Math.sin(armP), shP[1] + 17], [shP[0] + 15 * Math.sin(armP), shP[1] + 30]])
      }
      priyaPortfolio.setAttribute(
        "d",
        `M${f(shP[0] + 14 * Math.sin(armP) - 3)} ${f(shP[1] + 26)} h12 v16 h-12 Z`
      )

      // --- Candidate 3: Ankit Update ---
      let ankitGo = 1
      if (ankitCheckT >= 0) {
        ankitCheckT += dt
        ankitGo = ankitCheckT < 0.3 ? 1 - ease(ankitCheckT / 0.3) : ankitCheckT < 1.1 ? 0 : ease((ankitCheckT - 1.1) / 0.35)
        if (ankitCheckT > 1.5) ankitCheckT = -1
      }
      phaseAnkit += (dt / walkAnkit.period) * ankitGo
      xAnkit += walkAnkit.speed * SCALE * dt * ankitGo
      if (xAnkit > W + 60) xAnkit = -40
      place(figAnkit, xAnkit, GROUND, 1, SCALE)

      const pA = walkAnkit.pose(phaseAnkit, ankitGo)
      pA.feet.forEach((fo, i) => {
        ankitLegs[i].draw([pA.hip, fo.knee, fo.ankle], [0.3, 0.8])
        shoe(ankitShoes[i], fo.ankle, fo.pitch)
      })
      figAnkit.insertBefore(ankitLegs[pA.front].g, ankitJacket)

      const bA = pA.bob
      const shA: Vec = [41, 41 + bA]
      ankitJacket.setAttribute(
        "d",
        `M${f(shA[0] - 6)} ${f(shA[1] + 1)} L${f(shA[0] + 6)} ${f(shA[1] + 1)} L${f(47)} 88 L33 88 L33 ${f(68 + bA)}Z`
      )
      ankitHead.setAttribute("cx", f(42))
      ankitHead.setAttribute("cy", f(31.5 + bA))

      ankitArmFar.draw([[shA[0] - 1, shA[1] + 2], [shA[0] + 16 * Math.sin(-armR), shA[1] + 18], [shA[0] + 16 * Math.sin(-armR), shA[1] + 32]])
      ankitArmNear.draw([[shA[0] + 2, shA[1] + 2], [shA[0] + 16 * Math.sin(armR), shA[1] + 18], [shA[0] + 16 * Math.sin(armR), shA[1] + 32]])
      ankitBag.setAttribute("d", `M${f(shA[0] - 6)} ${f(shA[1] + 4)} L${f(shA[0] + 10)} ${f(shA[1] + 24)} L${f(shA[0] + 4)} ${f(shA[1] + 26)} Z`)
    })

    return () => {
      stopLoop()
      svg.remove()
    }
  }, [timeOfDay])

  return (
    <section className="section !py-8 sm:!py-12" id="aspirations-stage">
      <div className="wrap">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 reveal">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-700 text-xs font-semibold mb-2 border border-amber-500/20">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Interactive Aspirational Journey · 60 FPS SVG Line Art</span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl text-[var(--moss)]">
              From Rural Campuses to Corporate Hubs
            </h2>
            <p className="text-sm text-[var(--muted)] max-w-2xl mt-1">
              Hand-inked vector representation of candidates progressing into automotive shopfloors, commercial banking, and digital infrastructure under the Prime Minister&apos;s Internship Scheme.
            </p>
          </div>

          {/* Interactive Controls Pill */}
          <div className="flex items-center gap-3 bg-[var(--surface)] border border-[var(--hair)] px-3 py-1.5 rounded-xl shadow-sm text-xs">
            <div className="flex items-center gap-1.5 text-[var(--muted)] font-medium">
              <Sun className="w-3.5 h-3.5 text-amber-500" />
              <span>Solar Cycle:</span>
            </div>
            <input
              type="range"
              min="0.15"
              max="0.85"
              step="0.01"
              value={timeOfDay}
              onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
              className="w-24 sm:w-32 accent-[#d97706] cursor-pointer"
              title="Scrub time from Dawn to Twilight"
            />
            <Moon className="w-3.5 h-3.5 text-indigo-700" />
          </div>
        </div>

        {/* The Animated SVG Stage Canvas */}
        <div className="relative group">
          <div ref={containerRef} className="w-full overflow-hidden rounded-[var(--r-md)] bg-[var(--surface)]" />

          {/* Ambient Interactive Status Pill */}
          <div className="absolute bottom-4 left-4 right-4 sm:right-auto flex items-center justify-between sm:justify-start gap-3 bg-white/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-[var(--hair)] shadow-sm text-xs text-[var(--moss)] font-medium">
            <div className="flex items-center gap-2">
              <WindIcon className="w-3.5 h-3.5 text-amber-600 animate-pulse" />
              <span className="truncate max-w-[280px] sm:max-w-md">{interactionHint}</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

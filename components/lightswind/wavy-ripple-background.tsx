"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

interface WavyRippleBackgroundProps {
  waveColor?: string
  backgroundColor?: string
  speed?: number
  frequency?: number
  amplitude?: number
  ringSharpness?: number
  maxOpacity?: number
  className?: string
}

// Parse a CSS hex/rgb color string into normalised [r, g, b] floats (0–1)
function parseColor(css: string): [number, number, number] {
  const hex = css.trim()
  if (hex.startsWith("#")) {
    const full =
      hex.length === 4
        ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`
        : hex
    const r = parseInt(full.slice(1, 3), 16) / 255
    const g = parseInt(full.slice(3, 5), 16) / 255
    const b = parseInt(full.slice(5, 7), 16) / 255
    return [r, g, b]
  }
  // Fallback: blue
  return [0.231, 0.51, 0.965]
}

export default function WavyRippleBackground({
  waveColor = "#3b82f6",
  backgroundColor = "transparent",
  speed = 1.2,
  frequency = 18.0,
  amplitude = 0.04,
  ringSharpness = 3.5,
  maxOpacity = 0.45,
  className,
}: WavyRippleBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const gl = canvas.getContext("webgl") || canvas.getContext("experimental-webgl") as WebGLRenderingContext | null
    if (!gl) return

    // ── Vertex shader ──────────────────────────────────────────
    const vsSource = `
      attribute vec2 aPosition;
      void main() {
        gl_Position = vec4(aPosition, 0.0, 1.0);
      }
    `

    // ── Fragment shader ─────────────────────────────────────────
    // Concentric rings expanding from bottom-centre.
    // frequency  → how many rings visible
    // amplitude  → wavy/wobbly deformation of each ring
    // ringSharpness → thin vs thick rings
    // maxOpacity → peak alpha of brightest ring
    const fsSource = `
      precision mediump float;

      uniform vec2  u_resolution;
      uniform float u_time;
      uniform vec3  u_waveColor;
      uniform float u_frequency;
      uniform float u_amplitude;
      uniform float u_ringSharpness;
      uniform float u_maxOpacity;

      void main() {
        vec2 uv = gl_FragCoord.xy / u_resolution;
        // Aspect-corrected coords centred at bottom-centre
        float aspect = u_resolution.x / u_resolution.y;
        vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.0);
        vec2 origin = vec2(0.0, 0.0); // bottom-centre in this space

        float d = length(p - origin);

        // Wavy distortion on the ring radius
        float angle = atan(p.y - origin.y, p.x - origin.x);
        float warp  = u_amplitude * sin(u_frequency * 0.5 * angle + u_time * 2.0);
        float rd    = d + warp;

        // Animated expanding rings
        float ring  = sin(rd * u_frequency - u_time * 3.0 * 1.0);
        // Sharpen into thin bright rings
        ring = pow(max(ring, 0.0), u_ringSharpness);

        // Fade with distance so outer rings are quieter
        float fade = exp(-d * 1.4);

        float alpha = ring * fade * u_maxOpacity;

        gl_FragColor = vec4(u_waveColor, alpha);
      }
    `

    // ── Shader helpers ─────────────────────────────────────────
    const compileShader = (type: number, src: string): WebGLShader | null => {
      const shader = gl.createShader(type)
      if (!shader) return null
      gl.shaderSource(shader, src)
      gl.compileShader(shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error("Shader error:", gl.getShaderInfoLog(shader))
        gl.deleteShader(shader)
        return null
      }
      return shader
    }

    const vs = compileShader(gl.VERTEX_SHADER, vsSource)
    const fs = compileShader(gl.FRAGMENT_SHADER, fsSource)
    if (!vs || !fs) return

    const program = gl.createProgram()!
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("Program link error:", gl.getProgramInfoLog(program))
      return
    }
    gl.useProgram(program)

    // Full-screen quad
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    )
    const posLoc = gl.getAttribLocation(program, "aPosition")
    gl.enableVertexAttribArray(posLoc)
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0)

    // Alpha blending so backgroundColor shows through
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)

    // Uniform locations
    const uRes   = gl.getUniformLocation(program, "u_resolution")
    const uTime  = gl.getUniformLocation(program, "u_time")
    const uColor = gl.getUniformLocation(program, "u_waveColor")
    const uFreq  = gl.getUniformLocation(program, "u_frequency")
    const uAmp   = gl.getUniformLocation(program, "u_amplitude")
    const uSharp = gl.getUniformLocation(program, "u_ringSharpness")
    const uOpac  = gl.getUniformLocation(program, "u_maxOpacity")

    const [wr, wg, wb] = parseColor(waveColor)

    // Resize handler
    const resize = () => {
      const w = canvas.clientWidth  * window.devicePixelRatio
      const h = canvas.clientHeight * window.devicePixelRatio
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width  = w
        canvas.height = h
        gl.viewport(0, 0, w, h)
      }
    }
    window.addEventListener("resize", resize)
    resize()

    // Render loop
    let raf: number
    const start = performance.now()

    const render = (now: number) => {
      const t = ((now - start) / 1000) * speed

      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)

      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime,  t)
      gl.uniform3f(uColor, wr, wg, wb)
      gl.uniform1f(uFreq,  frequency)
      gl.uniform1f(uAmp,   amplitude)
      gl.uniform1f(uSharp, ringSharpness)
      gl.uniform1f(uOpac,  maxOpacity)

      gl.drawArrays(gl.TRIANGLES, 0, 6)
      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", resize)
      gl.deleteProgram(program)
    }
  }, [waveColor, speed, frequency, amplitude, ringSharpness, maxOpacity])

  return (
    <div
      className={cn("absolute inset-0 w-full h-full", className)}
      style={{ backgroundColor }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full block"
        style={{ display: "block" }}
      />
    </div>
  )
}

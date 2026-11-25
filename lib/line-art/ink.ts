// ink.ts — pen, paper and drawing primitives for hand-drawn SVG line-art components.
// Conventions:
//  - Figures drawn in 95-unit space: feet on y = 120, facing +x, standing on x = 40.
//  - Ink is currentColor; paper fills get class "pp".
//  - Create nodes once during setup, then mutate attributes per frame.

export type Vec = [number, number];
export type Pt = readonly number[];
export type Attrs = Record<string, string | number>;

export const NS = 'http://www.w3.org/2000/svg';
export const INK = 'currentColor';
export const PAPER = '#fbf8f2';
export const INK_DAY = '#0f2b48';
export const PEN = 1.35;

export function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  parent?: Element | null
): SVGElementTagNameMap[K] {
  if (typeof document === 'undefined') {
    return {} as SVGElementTagNameMap[K];
  }
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, String(attrs[k]));
  if (attrs.fill === PAPER) n.classList.add('pp');
  if (parent) parent.appendChild(n);
  return n;
}

export const f = (n: number): string => n.toFixed(2);
export const pt = (p: readonly number[]): string => `${f(p[0])} ${f(p[1])}`;

/** Open pen stroke with rounded caps and joins. */
export const pen = (parent: Element, w = PEN): SVGPathElement =>
  el('path', { fill: 'none', stroke: INK, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);

/** Closed outline filled with paper to occlude objects behind. */
export const shape = (parent: Element, w = PEN): SVGPathElement =>
  el('path', { fill: PAPER, stroke: INK, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, parent);

/** Solid ink fill for shoes, hair, pupils, or accents. */
export const blot = (parent: Element): SVGPathElement => el('path', { fill: INK }, parent);

/** Closed outline with a flat color fill. */
export const paint = (parent: Element, colour: string, w = PEN): SVGPathElement =>
  el('path', { fill: colour, stroke: INK, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, parent);

export interface Limb {
  g: SVGGElement;
  draw(joints: readonly Pt[], endGap?: readonly [number, number]): void;
}

/**
 * A limb drawn as two separate open pen lines on either side of a soft curve,
 * open at the ends with paper fill between them.
 */
export function limb(parent: Element, width: number, w = PEN): Limb {
  const g = el('g', {}, parent);
  const fill = el('path', { fill: PAPER }, g);
  const a = pen(g, w), b = pen(g, w);
  const half = (width - w) / 2;
  return {
    g,
    draw(joints, endGap = [0.4, 0.9]) {
      const s = joints[0], e = joints[joints.length - 1];
      let c: Vec = [(s[0] + e[0]) / 2, (s[1] + e[1]) / 2];
      if (joints.length === 3) {
        const m = joints[1];
        c = [m[0] + 0.55 * (m[0] - c[0]), m[1] + 0.55 * (m[1] - c[1])];
      }
      const P: Vec[] = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16, u = 1 - t;
        P.push([u * u * s[0] + 2 * u * t * c[0] + t * t * e[0], u * u * s[1] + 2 * u * t * c[1] + t * t * e[1]]);
      }
      const side = (sgn: number): Vec[] => P.map((p, i) => {
        const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)];
        const dx = q[0] - o[0], dy = q[1] - o[1], l = Math.hypot(dx, dy) || 1;
        return [p[0] - (dy / l) * half * sgn, p[1] + (dx / l) * half * sgn];
      });
      const L = side(1), R = side(-1);
      fill.setAttribute('d', 'M' + L.map(pt).join('L') + 'L' + R.slice().reverse().map(pt).join('L') + 'Z');
      const cut = (arr: Vec[], gap: number) => arr.slice(0, arr.length - Math.round(gap * 2));
      a.setAttribute('d', 'M' + cut(L, endGap[0]).map(pt).join('L'));
      b.setAttribute('d', 'M' + cut(R, endGap[1]).map(pt).join('L'));
    },
  };
}

export function solid(l: Limb, colour = INK): Limb {
  const n = l.g.querySelector('path');
  if (n) { n.classList.remove('pp'); n.setAttribute('fill', colour); }
  return l;
}

export function joint(a: Pt, b: Pt, l1: number, l2: number, bend: 1 | -1 = 1): Vec {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const th = Math.atan2(dy, dx);
  const al = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const c1: Vec = [a[0] + l1 * Math.cos(th - al), a[1] + l1 * Math.sin(th - al)];
  const c2: Vec = [a[0] + l1 * Math.cos(th + al), a[1] + l1 * Math.sin(th + al)];
  return (c1[0] - c2[0]) * bend > 0 ? c1 : c2;
}

export const hang = (from: Pt, len: number, deg: number): Vec => {
  const r = (deg * Math.PI) / 180;
  return [from[0] + len * Math.sin(r), from[1] + len * Math.cos(r)];
};

export function shoe(node: SVGPathElement, ankle: Pt, toe = 0): void {
  const r = (toe * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const S = (x: number, y: number): Vec => [ankle[0] + x * c - y * s, ankle[1] + x * s + y * c];
  node.setAttribute('d', `M${pt(S(-1.6, -0.6))} L${pt(S(4.6, -0.2))} Q${pt(S(6.6, 0.4))} ${pt(S(5.6, 1.6))} L${pt(S(-1.4, 1.5))} Q${pt(S(-2.2, 0.5))} ${pt(S(-1.6, -0.6))}Z`);
}

export const place = (g: SVGGElement, x: number, y: number, dir: 1 | -1 = 1, s = 0.5): void =>
  g.setAttribute('transform', `translate(${f(x)} ${f(y)}) scale(${f(dir * s)} ${f(s)}) translate(-40 -120)`);

export const toScene = (x: number, y: number, dir: 1 | -1, lx: number, ly: number, s = 0.5): Vec =>
  [x + dir * s * (lx - 40), y + s * (ly - 120)];

export interface InkDefs { defs: SVGDefsElement; filter: string; stripes: string }

export function inkDefs(svg: SVGSVGElement, id = 'ink'): InkDefs {
  if (!svg.style.color) svg.style.color = INK_DAY;
  const defs = el('defs', {}, svg);
  const flt = el('filter', { id: `${id}-edge`, x: '-2%', y: '-2%', width: '104%', height: '104%' }, defs);
  el('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.6', numOctaves: 1, seed: 7, result: 'n' }, flt);
  el('feDisplacementMap', { in: 'SourceGraphic', in2: 'n', scale: 0.45, xChannelSelector: 'R', yChannelSelector: 'G', result: 'd' }, flt);
  el('feGaussianBlur', { in: 'd', stdDeviation: 0.12 }, flt);
  const stripes = el('pattern', { id: `${id}-stripes`, width: 4, height: 2.2, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-12)' }, defs);
  el('rect', { width: 4, height: 2.2, fill: PAPER }, stripes);
  el('rect', { width: 4, height: 1.0, fill: INK }, stripes);
  return { defs, filter: `url(#${id}-edge)`, stripes: `url(#${id}-stripes)` };
}

declare global {
  interface Window {
    __step?: (seconds?: number) => number;
  }
}

export function run(draw: (t: number, dt: number) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const q = new URLSearchParams(window.location.search);
  if (q.has('debug')) {
    let t = 0;
    draw(t, 1 / 60);
    window.__step = (s = 1) => {
      for (let i = 0, n = Math.round(s * 60); i < n; i++) draw((t += 1 / 60), 1 / 60);
      return t;
    };
    return () => {};
  }
  const frozen = q.has('t') ? Number(q.get('t')) : null;
  const still = frozen !== null || (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const t0 = performance.now();
  let id = 0, prev = 0;
  const tick = (now: number) => {
    const t = frozen ?? (now - t0) / 1000;
    draw(t, Math.min(0.05, t - prev));
    prev = t;
    if (!still) id = requestAnimationFrame(tick);
  };
  id = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(id);
}

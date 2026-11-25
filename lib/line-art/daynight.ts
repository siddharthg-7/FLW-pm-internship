// daynight.ts — dynamic sovereign celestial palette for line-art components.
// tau in [0, 1): 0 midnight, 0.25 dawn, 0.5 noon, 0.75 dusk.

export type RGB = [number, number, number];
type Ramp = Array<[pos: number, hex: string]>;

export const toRGB = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
export const rgb = (c: RGB): string => `rgb(${c.map((v) => Math.round(v)).join(',')})`;
export const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i] - v) * t) as RGB;
const lum = (c: RGB) => (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) / 255;
const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

export function ramp(keys: Ramp, u: number): RGB {
  u = ((u % 1) + 1) % 1;
  const n = keys.length;
  let i = n - 1;
  for (let j = 0; j < n; j++) if (keys[j][0] <= u) i = j;
  const [p0, c0] = keys[i], [p1, c1] = keys[(i + 1) % n];
  const span = (i + 1 < n ? p1 : p1 + 1) - p0;
  let x = u - p0;
  if (x < 0) x += 1;
  return mix(toRGB(c0), toRGB(c1), smooth(0, 1, x / span));
}

// Sovereign Sky Ramps: Navy, Saffron, Dawn Gold, Midnight Indigo
export const SKY_TOP: Ramp = [
  [0, '#0a192f'],
  [0.2, '#0f2b48'],
  [0.25, '#d97706'],
  [0.3, '#fed7aa'],
  [0.5, '#f8fafc'],
  [0.7, '#ffedd5'],
  [0.75, '#ea580c'],
  [0.82, '#1e293b'],
  [0.88, '#0a192f'],
];

export const SKY_BOTTOM: Ramp = [
  [0, '#0f2b48'],
  [0.2, '#1e3a8a'],
  [0.25, '#fbbf24'],
  [0.3, '#fef3c7'],
  [0.5, '#f1f5f9'],
  [0.7, '#fed7aa'],
  [0.75, '#c2410c'],
  [0.82, '#0f2b48'],
  [0.88, '#0f2b48'],
];

export const PAPERS: Ramp = [
  [0, '#0f172a'],
  [0.22, '#1e293b'],
  [0.28, '#fef9ee'],
  [0.5, '#fbf8f2'],
  [0.72, '#fef6e8'],
  [0.78, '#334155'],
  [0.85, '#0f172a'],
];

const INK_DARK = toRGB('#0f2b48'), INK_LIGHT = toRGB('#f8fafc');

export interface Palette {
  top: RGB;
  bottom: RGB;
  paper: RGB;
  ink: RGB;
  inkT: number;
  lamp: number;
  night: number;
  sunset: number;
}

export function palette(tau: number): Palette {
  const top = ramp(SKY_TOP, tau), bottom = ramp(SKY_BOTTOM, tau), paper = ramp(PAPERS, tau);
  const L = lum(paper);
  const inkT = smooth(0.56, 0.36, L);
  return {
    top,
    bottom,
    paper,
    inkT,
    ink: mix(INK_DARK, INK_LIGHT, inkT),
    lamp: smooth(0.78, 0.4, L),
    night: smooth(0.42, 0.1, lum(top)),
    sunset: Math.max(smooth(0.67, 0.735, tau) * smooth(0.79, 0.745, tau), smooth(0.215, 0.245, tau) * smooth(0.3, 0.26, tau)),
  };
}

export function applyPalette(svg: SVGSVGElement, P: Palette): void {
  svg.style.color = rgb(P.ink);
  svg.style.setProperty('--paper', rgb(P.paper));
}

export const nightTint = (colour: string, P: Palette, amount = 0.55): string =>
  rgb(mix(toRGB(colour), mix(toRGB(colour), [15, 23, 42], 0.6), P.inkT * amount));

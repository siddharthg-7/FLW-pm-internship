// motion.ts — spring, pendulum, and environmental wind physics.

export const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (e0: number, e1: number, x: number): number => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
export const ease = (t: number): number => smooth(0, 1, t);
export const minJerk = (s: number): number => s * s * s * (10 - 15 * s + 6 * s * s);

export interface Spring { x: number; v: number; step(target: number, dt: number): number; kick(v: number): void }

export function spring(stiffness = 40, damping = 6, x = 0): Spring {
  return {
    x, v: 0,
    step(target, dt) {
      this.v += (stiffness * (target - this.x) - damping * this.v) * dt;
      this.x += this.v * dt;
      return this.x;
    },
    kick(v) { this.v += v; },
  };
}

export interface Pendulum { a: number; v: number; step(force: number, dt: number): number; kick(v: number): void }

export function pendulum(stiffness = 10, damping = 1.1, a = 0): Pendulum {
  return {
    a, v: 0,
    step(force, dt) {
      this.v += (-this.a * stiffness + force - this.v * damping) * dt;
      this.a += this.v * dt;
      return this.a;
    },
    kick(v) { this.v += v; },
  };
}

export interface Wind { value: number; step(t: number): number }

export function pointerWind(target: EventTarget | null, base = 0.3): Wind {
  let aim = base, lastX: number | null = null, lastT = 0;
  const w: Wind = {
    value: base,
    step(t) {
      aim = lerp(aim, base + 0.25 * Math.sin(t * 0.21) + 0.15 * Math.sin(t * 0.67), 0.012);
      w.value = lerp(w.value, aim, 0.05);
      return w.value;
    },
  };
  if (typeof window !== 'undefined' && target) {
    target.addEventListener('pointermove', (e) => {
      const { clientX } = e as PointerEvent;
      const now = performance.now();
      if (lastX !== null) aim = clamp(aim + ((clientX - lastX) / Math.max(8, now - lastT)) * 0.8, -2.4, 2.4);
      lastX = clientX; lastT = now;
    });
  }
  return w;
}

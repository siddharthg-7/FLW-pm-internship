// gait.ts — walk and run kinematics for line-art characters.
import type { Vec } from './ink';

export type GaitKind = 'walk' | 'shuffle' | 'run';

export interface GaitOptions {
  kind?: GaitKind;
  period?: number;
  duty?: number;
  stride?: number;
  lift?: number;
  heelOff?: number;
  heelKick?: number;
  thigh?: number;
  shin?: number;
  ankleY?: number;
  ground?: number;
  toe?: number;
}

export interface Foot { ankle: Vec; knee: Vec; pitch: number; stance: boolean }
export interface Pose { hip: Vec; feet: [Foot, Foot]; front: 0 | 1; bob: number }
export interface Gait extends Required<GaitOptions> {
  speed: number;
  pose(phase: number, go?: number): Pose;
}

const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const smooth = (e0: number, e1: number, x: number) => {
  const t = clamp((x - e0) / (e1 - e0), 0, 1);
  return t * t * (3 - 2 * t);
};
const minJerk = (s: number) => s * s * s * (10 - 15 * s + 6 * s * s);

function knee(hip: Vec, ankle: Vec, l1: number, l2: number): Vec {
  const dx = ankle[0] - hip[0], dy = ankle[1] - hip[1];
  const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01);
  const th = Math.atan2(dy, dx);
  const al = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  const c1: Vec = [hip[0] + l1 * Math.cos(th - al), hip[1] + l1 * Math.sin(th - al)];
  const c2: Vec = [hip[0] + l1 * Math.cos(th + al), hip[1] + l1 * Math.sin(th + al)];
  return c1[0] > c2[0] ? c1 : c2;
}

export const GAIT_PRESETS: Record<GaitKind, Required<Omit<GaitOptions, 'kind'>>> = {
  walk: { period: 1.0, duty: 0.62, stride: 24, lift: 3.4, heelOff: 15, heelKick: 0, thigh: 23, shin: 23, ankleY: 118.4, ground: 120, toe: 4.2 },
  shuffle: { period: 0.9, duty: 0.64, stride: 18, lift: 2.4, heelOff: 12, heelKick: 0, thigh: 23, shin: 23, ankleY: 116, ground: 120, toe: 4.2 },
  run: { period: 0.5, duty: 0.36, stride: 16, lift: 12, heelOff: 10, heelKick: 3.5, thigh: 13, shin: 13, ankleY: 118, ground: 120, toe: 3 },
};

export function gait(opts: GaitOptions = {}): Gait {
  const kind = opts.kind ?? 'walk';
  const o = { ...GAIT_PRESETS[kind], ...opts, kind };
  const { period, duty, stride: S, lift, heelOff, heelKick, thigh, shin, ankleY, ground, toe } = o;
  const reach = (thigh + shin) * 0.983;
  const restHip = ankleY - reach;
  const speed = S / (duty * period);

  const foot = (u: number): Omit<Foot, 'knee'> => {
    u = ((u % 1) + 1) % 1;
    if (u < duty) {
      const x = 40 + S / 2 - (S * u) / duty;
      const peel = smooth(duty - 0.14, duty, u);
      const th = (heelOff * peel * Math.PI) / 180;
      const px = x + toe, py = ground, ox = -toe, oy = ankleY - ground;
      return { ankle: [px + ox * Math.cos(th) - oy * Math.sin(th), py + ox * Math.sin(th) + oy * Math.cos(th)], pitch: heelOff * peel, stance: true };
    }
    const s = (u - duty) / (1 - duty);
    const x = 40 - S / 2 + S * minJerk(s) - heelKick * Math.sin(Math.PI * Math.min(1, s * 1.6));
    const y = ankleY - lift * Math.pow(Math.sin(Math.PI * Math.pow(s, heelKick ? 0.7 : 1)), 1.2);
    return { ankle: [x, y], pitch: heelOff * Math.pow(1 - smooth(0, 0.55, s), 1.4), stance: false };
  };

  return {
    ...o,
    speed,
    pose(phase: number, go = 1): Pose {
      const f0 = foot(phase), f1 = foot(phase + 0.5);
      const grounded = (f: Omit<Foot, 'knee'>) => {
        const dx = f.ankle[0] - 40;
        return Math.sqrt(Math.max(0, reach * reach - dx * dx));
      };
      const h0 = f0.stance ? f0.ankle[1] - grounded(f0) : 999;
      const h1 = f1.stance ? f1.ankle[1] - grounded(f1) : 999;
      let hipY = Math.min(h0, h1);
      if (hipY > 900) hipY = restHip + (ground - ankleY) * 0.4;
      hipY = clamp(hipY, restHip - 1, restHip + 6);
      const hip: Vec = [40, hipY];
      const bob = hipY - restHip;

      const feet: [Foot, Foot] = [
        { ...f0, ankle: [40 + (f0.ankle[0] - 40) * go, f0.ankle[1]], knee: knee(hip, f0.ankle, thigh, shin) },
        { ...f1, ankle: [40 + (f1.ankle[0] - 40) * go, f1.ankle[1]], knee: knee(hip, f1.ankle, thigh, shin) },
      ];
      const front: 0 | 1 = feet[0].ankle[0] >= feet[1].ankle[0] ? 0 : 1;
      return { hip, feet, front, bob };
    },
  };
}

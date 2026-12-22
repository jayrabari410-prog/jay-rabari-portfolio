/**
 * A single-circuit 400 kV lattice tower, in metres.
 * x runs across the line, y is height, z runs along the line.
 */

export type Vec3 = readonly [number, number, number];

export interface Member {
  a: Vec3;
  b: Vec3;
  /** 0 bracing, 1 secondary, 2 main leg */
  weight: 0 | 1 | 2;
}

export const TOWER_HEIGHT = 36;
export const BASE_HALF_WIDTH = 4.7;

const WAIST = 21.5;
const WAIST_HALF = 1.25;
const BEAM_LOW = 29.6;
const BEAM_HIGH = 31.8;
const BEAM_FULL = 6.6;
const BEAM_TIP = 12.4;

/** Where the red, yellow and blue conductors hang, left to right. */
export const PHASE_POINTS: readonly Vec3[] = [
  [-12.1, 26, 0],
  [0, 26.2, 0],
  [12.1, 26, 0],
];

export const EARTH_POINTS: readonly Vec3[] = [
  [-7.4, TOWER_HEIGHT, 0],
  [7.4, TOWER_HEIGHT, 0],
];

/** Insulator strings: straight at the ends, a V in the centre window. */
export const INSULATORS: readonly (readonly [Vec3, Vec3])[] = [
  [[-12.1, BEAM_LOW, 0], PHASE_POINTS[0]],
  [[-2.7, BEAM_LOW, 0], PHASE_POINTS[1]],
  [[2.7, BEAM_LOW, 0], PHASE_POINTS[1]],
  [[12.1, BEAM_LOW, 0], PHASE_POINTS[2]],
];

const along = (a: Vec3, b: Vec3, t: number): Vec3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

export function buildTower(): Member[] {
  const members: Member[] = [];
  const add = (a: Vec3, b: Vec3, weight: Member["weight"] = 0) => {
    members.push({ a, b, weight });
  };

  // Body: four tapering legs, braced panel by panel.
  const levels = [0, 6.8, 12.2, 16.2, 19.2, WAIST];
  const corner = (i: number, y: number): Vec3 => {
    const h = BASE_HALF_WIDTH + (WAIST_HALF - BASE_HALF_WIDTH) * (y / WAIST);
    return [i === 0 || i === 3 ? -h : h, y, i < 2 ? -h : h];
  };
  for (let l = 0; l < levels.length - 1; l++) {
    const low = levels[l];
    const high = levels[l + 1];
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      add(corner(i, low), corner(i, high), 2);
      add(corner(i, high), corner(j, high), 1);
      if (l === 0) {
        // Open base: braces rise from both feet to the middle of the first ring.
        const middle = along(corner(i, high), corner(j, high), 0.5);
        for (const foot of [i, j]) {
          add(corner(foot, low), middle, 1);
          add(corner(foot, high * 0.5), along(corner(foot, low), middle, 0.5));
          add(corner(foot, high), along(corner(foot, low), middle, 0.5));
        }
      } else {
        add(corner(i, low), corner(j, high));
        add(corner(j, low), corner(i, high));
      }
    }
  }

  // Fork: two trusses open from the waist to make the centre-phase window.
  for (const side of [-1, 1]) {
    for (const face of [-1, 1]) {
      const outerLow: Vec3 = [side * WAIST_HALF, WAIST, face * WAIST_HALF];
      const outerHigh: Vec3 = [side * BEAM_FULL, BEAM_LOW, face * 1.05];
      const innerLow: Vec3 = [0, WAIST + 2, face * 1.2];
      const innerHigh: Vec3 = [side * 4.3, BEAM_LOW, face * 1.05];
      add(outerLow, outerHigh, 2);
      add(innerLow, innerHigh, 1);
      add(outerLow, innerLow, 1);
      const steps = 5;
      for (let s = 0; s < steps; s++) {
        const t0 = s / steps;
        const t1 = (s + 1) / steps;
        if (s % 2 === 0) add(along(innerLow, innerHigh, t0), along(outerLow, outerHigh, t1));
        else add(along(outerLow, outerHigh, t0), along(innerLow, innerHigh, t1));
      }
    }
    for (const t of [0.4, 0.8]) {
      const x = side * (WAIST_HALF + (BEAM_FULL - WAIST_HALF) * t);
      const y = WAIST + (BEAM_LOW - WAIST) * t;
      add([x, y, -1.15], [x, y, 1.15]);
    }
  }

  // Bridge: a truss that tapers to the outer phases.
  const outward = (x: number) =>
    Math.max(0, (Math.abs(x) - BEAM_FULL) / (BEAM_TIP - BEAM_FULL));
  const top = (x: number) => BEAM_HIGH + (BEAM_LOW + 0.15 - BEAM_HIGH) * outward(x);
  const deep = (x: number) => 1.05 + (0.12 - 1.05) * outward(x);
  const stations = [-12.4, -10.3, -8.4, -6.6, -4.4, -2.2, 0, 2.2, 4.4, 6.6, 8.4, 10.3, 12.4];
  for (const face of [-1, 1]) {
    for (let i = 0; i < stations.length - 1; i++) {
      const x0 = stations[i];
      const x1 = stations[i + 1];
      const low0: Vec3 = [x0, BEAM_LOW, face * deep(x0)];
      const low1: Vec3 = [x1, BEAM_LOW, face * deep(x1)];
      const high0: Vec3 = [x0, top(x0), face * deep(x0)];
      const high1: Vec3 = [x1, top(x1), face * deep(x1)];
      add(low0, low1, 1);
      add(high0, high1, 1);
      if (i % 2 === 0) add(low0, high1);
      else add(high0, low1);
      if (i > 0) add(low0, high0);
    }
  }

  // Peaks carry the two earth wires above the phases.
  for (const [i, side] of [-1, 1].entries()) {
    const tip = EARTH_POINTS[i];
    for (const face of [-1, 1]) {
      const inner: Vec3 = [side * 5.4, BEAM_HIGH, face * 1.05];
      const outer: Vec3 = [side * 8.4, top(8.4), face * deep(8.4)];
      add(inner, tip, 1);
      add(outer, tip, 1);
      add(along(inner, tip, 0.45), along(outer, tip, 0.5));
    }
  }

  return members;
}

/** Short-line model: resistance only, conditions fixed at the sending end. */

export const POWER_MW = 100;
export const POWER_FACTOR = 0.9;
/** ACSR Zebra conductor, DC resistance at 20 °C. */
export const OHM_PER_KM = 0.0674;
export const VOLTAGES_KV = [33, 66, 132, 220, 400, 765] as const;

export interface LineResult {
  /** Current in each phase conductor. */
  amps: number;
  lossMw: number;
  arrivesMw: number;
  /** Loss divided by power sent. Above 1 the line cannot carry the load. */
  share: number;
}

export function solveLine(kv: number, km: number): LineResult {
  const amps = (POWER_MW * 1e6) / (Math.sqrt(3) * kv * 1e3 * POWER_FACTOR);
  const heat = (3 * amps ** 2 * OHM_PER_KM * km) / 1e6;
  const lossMw = Math.min(heat, POWER_MW);
  return { amps, lossMw, arrivesMw: POWER_MW - lossMw, share: heat / POWER_MW };
}

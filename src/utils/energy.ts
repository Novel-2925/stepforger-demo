export const MAX_ENERGY = 50;
export const REGEN_AMOUNT = 6;
export const REGEN_MS = 60_000;

export function applyRegen(
energy: number,
updatedAt: number,
now: number)
: {energy: number;energyUpdatedAt: number;} | null {
  if (energy >= MAX_ENERGY) return null;
  const ticks = Math.floor((now - updatedAt) / REGEN_MS);
  if (ticks <= 0) return null;
  return {
    energy: Math.min(MAX_ENERGY, energy + ticks * REGEN_AMOUNT),
    energyUpdatedAt: updatedAt + ticks * REGEN_MS
  };
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

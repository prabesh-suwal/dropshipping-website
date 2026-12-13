export interface DayRange {
  min: number;
  max: number;
}

/** Reads "30–38 days" (en dash or hyphen) or "7 days"; null if there is no number. */
export function parseDayRange(text: string): DayRange | null {
  const range = text.match(/(\d+)\s*[–-]\s*(\d+)/);
  if (range) return { min: Number(range[1]), max: Number(range[2]) };
  const single = text.match(/(\d+)/);
  return single ? { min: Number(single[1]), max: Number(single[1]) } : null;
}

/**
 * How long the race animation takes for a lane. Proportional enough that sea
 * visibly loses to air, but compressed so the slowest lane is still a few
 * seconds rather than a wait.
 */
export function raceSeconds(days: number): number {
  return 1.2 + 0.12 * Math.max(0, days);
}

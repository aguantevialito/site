/** Limitador en memoria (por proceso). Suficiente para frenar fuerza bruta basica. */
const hits = new Map<string, { count: number; reset: number }>();

export function tooMany(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const e = hits.get(key);
  if (!e || e.reset < now) {
    hits.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  e.count++;
  return e.count > max;
}

export function clearHits(key: string) {
  hits.delete(key);
}

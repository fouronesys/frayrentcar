// Limita a quien prueba combinaciones de teléfono y código (memoria del proceso).
const WINDOW_MS = 15 * 60_000;
const MAX_FAILED_PAIRS = 10;
const failures = new Map<string, { since: number; pairs: Set<string> }>();

function entryFor(ip: string) {
  const now = Date.now();
  let entry = failures.get(ip);
  if (!entry || now - entry.since > WINDOW_MS) {
    if (failures.size > 5000) failures.clear();
    entry = { since: now, pairs: new Set() };
    failures.set(ip, entry);
  }
  return entry;
}

export const isLookupBlocked = (ip: string) =>
  entryFor(ip).pairs.size >= MAX_FAILED_PAIRS;

// Repetir el mismo par erróneo no suma: la app reintenta sus propias reservas.
export const recordLookupFailure = (ip: string, pair: string) => {
  entryFor(ip).pairs.add(pair);
};

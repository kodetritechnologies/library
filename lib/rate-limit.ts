const hits = new Map<string, { count: number; resetAt: number }>();
const MAX_KEYS = 5_000;
let lastPrune = 0;

function pruneExpired(now: number) {
  if (now - lastPrune < 30_000 && hits.size < MAX_KEYS) return;
  lastPrune = now;
  for (const [k, v] of hits) {
    if (now > v.resetAt) hits.delete(k);
  }
  // If still oversized under heavy unique-key traffic, evict oldest entries
  if (hits.size >= MAX_KEYS) {
    const excess = hits.size - Math.floor(MAX_KEYS * 0.75);
    let removed = 0;
    for (const k of hits.keys()) {
      hits.delete(k);
      removed += 1;
      if (removed >= excess) break;
    }
  }
}

export function checkRateLimit(
  key: string,
  limit = 10,
  windowMs = 60_000
): { allowed: boolean; remaining: number } {
  const now = Date.now();
  pruneExpired(now);

  const entry = hits.get(key);

  if (!entry || now > entry.resetAt) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1 };
  }

  if (entry.count >= limit) {
    return { allowed: false, remaining: 0 };
  }

  entry.count += 1;
  return { allowed: true, remaining: limit - entry.count };
}

export function getClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "unknown";
}

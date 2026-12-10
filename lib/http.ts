// Small fetch helper with timeout + one retry on 429/5xx and a tiny in-memory TTL cache.
type Entry = { exp: number; val: unknown };
const cache = new Map<string, Entry>();

export async function getJson<T>(
  url: string,
  opts: { headers?: Record<string, string>; ttlMs?: number; method?: string; body?: string; timeoutMs?: number } = {}
): Promise<T> {
  const key = `${opts.method ?? "GET"} ${url} ${opts.body ?? ""}`;
  const ttl = opts.ttlMs ?? 0;
  if (ttl > 0) {
    const hit = cache.get(key);
    if (hit && hit.exp > Date.now()) return hit.val as T;
  }
  let lastErr: unknown;
  for (let attempt = 0; attempt < 3; attempt++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 12000);
    try {
      const res = await fetch(url, {
        method: opts.method ?? "GET",
        headers: { accept: "application/json", ...(opts.headers ?? {}) },
        body: opts.body,
        signal: ctrl.signal,
        cache: "no-store",
      });
      if (res.status === 429 || res.status >= 500) {
        lastErr = new Error(`HTTP ${res.status} from ${new URL(url).host}`);
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${new URL(url).host}`);
      const val = (await res.json()) as T;
      if (ttl > 0) cache.set(key, { exp: Date.now() + ttl, val });
      return val;
    } catch (e) {
      lastErr = e;
      if (attempt === 2) break;
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    } finally {
      clearTimeout(t);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(String(lastErr));
}

export function chunk<T>(arr: T[], n: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

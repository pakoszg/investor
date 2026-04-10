export interface AppConfig {
  port: number;
  massiveApiKey?: string;
  fredApiKey?: string;
  secUserAgent: string;
  cacheTtlMs: number;
  staleTtlMs: number;
}

export function loadConfig(): AppConfig {
  return {
    port: Number.parseInt(process.env.PORT ?? "4000", 10),
    massiveApiKey: process.env.MASSIVE_API_KEY,
    fredApiKey: process.env.FRED_API_KEY,
    secUserAgent:
      process.env.SEC_USER_AGENT ??
      "investing-mvp/0.1 (contact: set SEC_USER_AGENT in your environment)",
    cacheTtlMs: Number.parseInt(process.env.CACHE_TTL_MS ?? `${1000 * 60 * 60 * 24}`, 10),
    staleTtlMs: Number.parseInt(process.env.STALE_TTL_MS ?? `${1000 * 60 * 60 * 24 * 3}`, 10)
  };
}

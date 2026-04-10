interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  staleUntil: number;
  refreshing?: Promise<void>;
}

interface CacheOptions<T> {
  ttlMs: number;
  staleMs: number;
  fetcher: () => Promise<T>;
}

export class SwrCache {
  private readonly map = new Map<string, CacheEntry<unknown>>();

  async getOrSet<T>(key: string, options: CacheOptions<T>): Promise<T> {
    const now = Date.now();
    const existing = this.map.get(key) as CacheEntry<T> | undefined;

    if (existing && now < existing.expiresAt) {
      return existing.value;
    }

    if (existing && now < existing.staleUntil) {
      if (!existing.refreshing) {
        existing.refreshing = this.refresh(key, options).finally(() => {
          const current = this.map.get(key) as CacheEntry<T> | undefined;
          if (current) {
            current.refreshing = undefined;
          }
        });
      }
      return existing.value;
    }

    try {
      const value = await options.fetcher();
      this.map.set(key, {
        value,
        expiresAt: now + options.ttlMs,
        staleUntil: now + options.staleMs
      });
      return value;
    } catch (error) {
      if (existing) {
        return existing.value;
      }
      throw error;
    }
  }

  private async refresh<T>(key: string, options: CacheOptions<T>): Promise<void> {
    const value = await options.fetcher();
    const now = Date.now();
    this.map.set(key, {
      value,
      expiresAt: now + options.ttlMs,
      staleUntil: now + options.staleMs
    });
  }
}

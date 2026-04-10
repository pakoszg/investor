const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export class ProviderRateLimiter {
  private readonly nextAvailable = new Map<string, number>();

  constructor(private readonly minIntervalMsByProvider: Record<string, number>) {}

  async run<T>(provider: string, task: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const next = this.nextAvailable.get(provider) ?? now;
    const interval = this.minIntervalMsByProvider[provider] ?? 0;
    const waitMs = Math.max(0, next - now);

    this.nextAvailable.set(provider, Math.max(now, next) + interval);

    if (waitMs > 0) {
      await wait(waitMs);
    }

    return task();
  }
}

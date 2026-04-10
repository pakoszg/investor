import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MassiveClient } from "../src/providers/massiveClient";
import { ProviderRateLimiter } from "../src/utils/rateLimiter";

describe("MassiveClient", () => {
  const limiter = new ProviderRateLimiter({ massive: 0 });

  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("uses api.massive.com for daily aggregates", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "OK",
          results: [{ t: 1704067200000, o: 1, h: 2, l: 1, c: 2, v: 10 }]
        }),
        { status: 200 }
      )
    );

    const client = new MassiveClient("test-key", limiter);
    await client.getDailyBars("SPY", "2026-01-01", "2026-01-31");

    const firstCall = fetchMock.mock.calls[0];
    expect(firstCall).toBeDefined();
    expect(String(firstCall?.[0])).toContain("https://api.massive.com/v2/aggs/ticker/SPY/range/1/day/2026-01-01/2026-01-31");
  });

  it("uses api.massive.com for ticker search", async () => {
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: "OK",
          results: [{ ticker: "GOOG", name: "Alphabet Inc." }]
        }),
        { status: 200 }
      )
    );

    const client = new MassiveClient("test-key", limiter);
    await client.searchTickers("GOOG", 5);

    const firstCall = fetchMock.mock.calls[0];
    expect(firstCall).toBeDefined();
    expect(String(firstCall?.[0])).toContain("https://api.massive.com/v3/reference/tickers?");
  });

  it("throws a clear error when MASSIVE_API_KEY is missing", async () => {
    const client = new MassiveClient(undefined, limiter);

    await expect(client.searchTickers("GOOG")).rejects.toThrow("Missing MASSIVE_API_KEY.");
  });
});

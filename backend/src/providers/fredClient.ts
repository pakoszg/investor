import type { TimePoint } from "@investing/shared";

import { fetchJson } from "../utils/http.js";
import { ProviderRateLimiter } from "../utils/rateLimiter.js";

interface FredObservationsResponse {
  observations: Array<{
    date: string;
    value: string;
  }>;
}

export class FredClient {
  constructor(
    private readonly apiKey: string | undefined,
    private readonly rateLimiter: ProviderRateLimiter
  ) {}

  async getSeriesObservations(seriesId: string, startDate?: string): Promise<TimePoint[]> {
    if (!this.apiKey) {
      throw new Error("Missing FRED_API_KEY.");
    }

    const params = new URLSearchParams({
      series_id: seriesId,
      api_key: this.apiKey,
      file_type: "json"
    });

    if (startDate) {
      params.set("observation_start", startDate);
    }

    const url = `https://api.stlouisfed.org/fred/series/observations?${params.toString()}`;

    const response = await this.rateLimiter.run("fred", () =>
      fetchJson<FredObservationsResponse>(url, undefined, 20_000)
    );

    return response.observations
      .filter((row) => row.value !== ".")
      .map((row) => ({
        date: row.date,
        value: Number.parseFloat(row.value)
      }))
      .filter((row) => Number.isFinite(row.value));
  }
}

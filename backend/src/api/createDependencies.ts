import { loadConfig } from "../config/env.js";
import { FredClient } from "../providers/fredClient.js";
import { MassiveClient } from "../providers/massiveClient.js";
import { SecClient } from "../providers/secClient.js";
import type { AppDependencies } from "./createApp.js";
import { MarketService } from "../services/marketService.js";
import { StockService } from "../services/stockService.js";
import { SwrCache } from "../utils/cache.js";
import { ProviderRateLimiter } from "../utils/rateLimiter.js";

export interface RuntimeDependencies extends AppDependencies {
  port: number;
}

export function createDependencies(): RuntimeDependencies {
  const config = loadConfig();
  const cache = new SwrCache();
  const limiter = new ProviderRateLimiter({
    fred: 250,
    massive: 250,
    sec: 350
  });

  if (!config.massiveApiKey) {
    throw new Error("Missing MASSIVE_API_KEY.");
  }

  const fredClient = new FredClient(config.fredApiKey, limiter);
  const massiveClient = new MassiveClient(config.massiveApiKey, limiter);
  const secClient = new SecClient(config.secUserAgent, limiter);

  return {
    port: config.port,
    marketService: new MarketService(
      fredClient,
      massiveClient,
      cache,
      config.cacheTtlMs,
      config.staleTtlMs
    ),
    stockService: new StockService(
      massiveClient,
      secClient,
      cache,
      config.cacheTtlMs,
      config.staleTtlMs
    )
  };
}

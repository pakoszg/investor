import cors from "cors";
import express from "express";

import type { ApiErrorPayload } from "@investing/shared";

import { createMarketRouter, type MarketServicePort } from "../routes/marketRoutes.js";
import { createStockRouter, type StockServicePort } from "../routes/stockRoutes.js";

export interface AppDependencies {
  marketService: MarketServicePort;
  stockService: StockServicePort;
}

export function createApp(dependencies: AppDependencies) {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, timestamp: new Date().toISOString() });
  });

  app.use("/api/market", createMarketRouter(dependencies.marketService));
  app.use("/api/stocks", createStockRouter(dependencies.stockService));

  app.use((error: unknown, _req: express.Request, res: express.Response<ApiErrorPayload>, _next: express.NextFunction) => {
    const detail = error instanceof Error ? error.message : "Unknown server error";
    const status = detail.includes("Missing") ? 503 : 500;

    res.status(status).json({
      error: "Request failed",
      detail
    });
  });

  return app;
}

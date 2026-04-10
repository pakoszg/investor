import { Router } from "express";

import type { RangeOption } from "@investing/shared";

import { parseRange } from "../utils/range.js";

export interface MarketServicePort {
  getSp500(range: RangeOption): Promise<unknown>;
  getSignalsForSp500(): Promise<unknown>;
  getBuffettIndicator(): Promise<unknown>;
  compareIndexToEtf(range: RangeOption, etf: string): Promise<unknown>;
}

export function createMarketRouter(marketService: MarketServicePort): Router {
  const router = Router();

  router.get("/sp500", async (req, res, next) => {
    try {
      const range = parseRange(req.query.range as string | undefined);
      const data = await marketService.getSp500(range);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  router.get("/signals/sp500", async (_req, res, next) => {
    try {
      const data = await marketService.getSignalsForSp500();
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  router.get("/buffett-indicator", async (_req, res, next) => {
    try {
      const data = await marketService.getBuffettIndicator();
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  router.get("/compare", async (req, res, next) => {
    try {
      const index = (req.query.index as string | undefined)?.toUpperCase() ?? "SP500";
      const etf = (req.query.etf as string | undefined)?.toUpperCase() ?? "SPY";
      const range = parseRange(req.query.range as string | undefined) as RangeOption;

      if (index !== "SP500") {
        res.status(400).json({
          error: "Unsupported index",
          detail: "Only SP500 is available in v1."
        });
        return;
      }

      const data = await marketService.compareIndexToEtf(range, etf);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

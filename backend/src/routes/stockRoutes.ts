import { Router } from "express";

import type { RangeOption } from "@investing/shared";

import { parseRange } from "../utils/range.js";

export interface StockServicePort {
  search(query: string): Promise<unknown>;
  getPrice(symbol: string, range: RangeOption): Promise<unknown>;
  getBalanceSheet(symbol: string, limit?: number): Promise<unknown>;
  getBuffettAnalysis(symbol: string): Promise<unknown>;
}

export function createStockRouter(stockService: StockServicePort): Router {
  const router = Router();

  router.get("/search", async (req, res, next) => {
    try {
      const query = String(req.query.q ?? "");
      const data = await stockService.search(query);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  router.get("/:symbol/price", async (req, res, next) => {
    try {
      const symbol = req.params.symbol;
      const range = parseRange(req.query.range as string | undefined);
      const data = await stockService.getPrice(symbol, range);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  router.get("/:symbol/balance-sheet", async (req, res, next) => {
    try {
      const symbol = req.params.symbol;
      const period = String(req.query.period ?? "annual");
      const limit = Number.parseInt(String(req.query.limit ?? "8"), 10);

      if (period !== "annual") {
        res.status(400).json({
          error: "Unsupported period",
          detail: "Only period=annual is supported in v1."
        });
        return;
      }

      const data = await stockService.getBalanceSheet(symbol, Number.isFinite(limit) ? limit : 8);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  router.get("/:symbol/analysis/buffett", async (req, res, next) => {
    try {
      const symbol = req.params.symbol;
      const data = await stockService.getBuffettAnalysis(symbol);
      res.json(data);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

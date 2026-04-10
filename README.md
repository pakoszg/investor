# Investing MVP (Express + TypeScript + Vite)

MVP for Buffett-style stock analysis and market context with:
- S&P 500 market analysis and signal panel
- SP500 vs SPY normalized chart
- Stock page with picker, price chart, balance sheet, and Buffett-style rule table
- No auth and no database (in-memory cache only)

## Stack
- Backend: Express + TypeScript (`/backend`)
- Frontend: Vite + React + TypeScript (`/frontend`)
- Shared API types: workspace package (`/packages/shared`)

## Data Providers
- FRED: SP500, GDP, NCBEILQ027S, VIXCLS
- Massive: stock/ETF prices + ticker search
- SEC EDGAR: ticker mapping + company facts

## Quick Start
1. Install dependencies:
   - `npm install`
2. Copy and fill environment:
   - `cp .env.example .env`
   - Optional backend-local copy: `cp backend/.env.example backend/.env`
3. Start backend + frontend:
   - `npm run dev`
4. Open frontend:
   - `http://localhost:5173`

## Scripts
- `npm run dev` - run backend and frontend concurrently
- `npm run build` - build shared, backend, frontend
- `npm run test` - run backend and frontend tests

## API Endpoints
- `GET /api/market/sp500?range=1M|3M|1Y|5Y`
- `GET /api/market/signals/sp500`
- `GET /api/market/buffett-indicator`
- `GET /api/market/compare?index=SP500&etf=SPY&range=1Y`
- `GET /api/stocks/search?q=GOOG`
- `GET /api/stocks/:symbol/price?range=1Y`
- `GET /api/stocks/:symbol/balance-sheet?period=annual&limit=8`
- `GET /api/stocks/:symbol/analysis/buffett`

## Notes
- SEC requests require a proper `SEC_USER_AGENT`.
- Massive API key is required at startup: `MASSIVE_API_KEY`.
- The in-memory cache uses stale-while-revalidate behavior for daily analysis use.
- Backend auto-loads env files in this order: `backend/.env`, then `../.env` (root).

## Massive Migration Note
- This app uses Massive host URLs (`api.massive.com`) with the same endpoint paths used previously.
- Env var has migrated from legacy naming to `MASSIVE_API_KEY` only.

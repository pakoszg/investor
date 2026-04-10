import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";

import { DashboardPage } from "./pages/DashboardPage";
import { MarketPage } from "./pages/MarketPage";
import { StockPage } from "./pages/StockPage";

function NavLink({ to, label }: { to: string; label: string }) {
  const location = useLocation();
  const active = location.pathname === to;

  return (
    <Link className={active ? "nav-link nav-link-active" : "nav-link"} to={to}>
      {label}
    </Link>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Long-Horizon Screener</p>
          <h1>Investing Terminal</h1>
        </div>
        <nav className="topnav">
          <NavLink to="/" label="Dashboard" />
          <NavLink to="/market/sp500" label="S&P 500" />
          <NavLink to="/stock/GOOG" label="Stock" />
        </nav>
      </header>

      <main className="content">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/market/sp500" element={<MarketPage />} />
          <Route path="/stock/:symbol" element={<StockPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

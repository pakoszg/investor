import { useEffect, useState } from "react";

import type { StockSearchResponse } from "@investing/shared";

import { apiClient } from "../api/client";

interface StockPickerProps {
  value: string;
  onChange: (value: string) => void;
  onSelect: (symbol: string) => void;
  searchFn?: (query: string) => Promise<StockSearchResponse>;
  debounceMs?: number;
}

export function StockPicker({
  value,
  onChange,
  onSelect,
  searchFn,
  debounceMs = 220
}: StockPickerProps) {
  const [results, setResults] = useState<StockSearchResponse["results"]>([]);

  useEffect(() => {
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return;
    }

    const task = setTimeout(() => {
      const runner = searchFn ?? apiClient.searchStocks;
      runner(trimmed)
        .then((response) => {
          setResults(response.results.slice(0, 5));
        })
        .catch(() => {
          setResults([]);
        });
    }, debounceMs);

    return () => {
      clearTimeout(task);
    };
  }, [value, searchFn, debounceMs]);

  return (
    <div className="stock-picker">
      <form
        className="controls"
        onSubmit={(event) => {
          event.preventDefault();
          const symbol = value.trim().toUpperCase();
          if (symbol) {
            onSelect(symbol);
            setResults([]);
          }
        }}
      >
        <input
          aria-label="Symbol"
          value={value}
          onChange={(event) => onChange(event.target.value.toUpperCase())}
          placeholder="Type a ticker"
        />
        <button type="submit">Open</button>
      </form>

      {results.length > 0 ? (
        <div className="suggestions" role="listbox" aria-label="Suggestions">
          {results.map((result) => (
            <button
              type="button"
              key={result.symbol}
              className="suggestion"
              onClick={() => {
                onSelect(result.symbol.toUpperCase());
                setResults([]);
              }}
            >
              {result.symbol} - {result.name}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { StockPicker } from "../components/StockPicker";

describe("StockPicker", () => {
  it("submits typed symbol", () => {
    const onSelect = vi.fn();
    const onChange = vi.fn();

    render(<StockPicker value="GOOG" onChange={onChange} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole("button", { name: "Open" }));

    expect(onSelect).toHaveBeenCalledWith("GOOG");
  });

  it("shows suggestions and selects one", async () => {
    const onSelect = vi.fn();
    const searchFn = vi.fn().mockResolvedValue({
      query: "GO",
      results: [
        { symbol: "GOOG", name: "Alphabet" },
        { symbol: "GOOGL", name: "Alphabet Class A" }
      ]
    });

    const Wrapper = () => {
      const [value, setValue] = React.useState("GO");
      return (
        <StockPicker
          value={value}
          onChange={setValue}
          onSelect={onSelect}
          searchFn={searchFn}
          debounceMs={0}
        />
      );
    };

    render(<Wrapper />);

    await waitFor(() => {
      expect(screen.getByText("GOOG - Alphabet")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText("GOOG - Alphabet"));
    expect(onSelect).toHaveBeenCalledWith("GOOG");
  });
});

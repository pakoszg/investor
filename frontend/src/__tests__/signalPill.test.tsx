import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SignalPill } from "../components/SignalPill";

describe("SignalPill", () => {
  it("renders state class", () => {
    render(<SignalPill state="overbought" />);

    const pill = screen.getByTestId("signal-pill");
    expect(pill).toHaveClass("state-overbought");
    expect(pill).toHaveTextContent("overbought");
  });
});

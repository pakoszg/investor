import { afterEach, describe, expect, it } from "vitest";

import { createDependencies } from "../src/api/createDependencies";

const originalMassiveApiKey = process.env.MASSIVE_API_KEY;

afterEach(() => {
  if (originalMassiveApiKey === undefined) {
    delete process.env.MASSIVE_API_KEY;
  } else {
    process.env.MASSIVE_API_KEY = originalMassiveApiKey;
  }
});

describe("createDependencies", () => {
  it("throws when MASSIVE_API_KEY is missing", () => {
    delete process.env.MASSIVE_API_KEY;

    expect(() => createDependencies()).toThrow("Missing MASSIVE_API_KEY.");
  });

  it("initializes when MASSIVE_API_KEY is set", () => {
    process.env.MASSIVE_API_KEY = "test-key";

    expect(() => createDependencies()).not.toThrow();
  });
});

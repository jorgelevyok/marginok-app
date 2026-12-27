import { describe, expect, it } from "vitest";
import { formatDecimal, formatMoney, formatPercent } from "./format";

describe("formatMoney", () => {
  it("formats Argentine pesos with two decimals", () => {
    expect(formatMoney("3990.00")).toMatch(/3\.990,00/);
    expect(formatMoney("1680.50")).toMatch(/1\.680,50/);
  });

  it("represents undefined and invalid values consistently", () => {
    expect(formatMoney(null)).toBe("—");
    expect(formatMoney("NaN")).toBe("—");
  });
});

describe("formatPercent", () => {
  it("formats percentages with two decimals", () => {
    expect(formatPercent("28.57")).toBe("28,57 %");
    expect(formatPercent("-12.93")).toBe("-12,93 %");
  });

  it("labels undefined margins", () => {
    expect(formatPercent(null)).toBe("Indefinido");
  });
});

describe("formatDecimal", () => {
  it("keeps two decimal places", () => {
    expect(formatDecimal("10.10")).toBe("10,10");
  });
});

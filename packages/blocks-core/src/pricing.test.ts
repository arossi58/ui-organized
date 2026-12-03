import { describe, expect, it } from "vitest";
import { resolveTierPrice } from "./pricing.js";

const monthly = { amount: "$12", unit: "/ month" };
const yearly = { amount: "$120", unit: "/ year", note: "Two months free" };

describe("resolveTierPrice", () => {
  it("gives a single price in every period, and with none", () => {
    expect(resolveTierPrice(monthly, "year")).toBe(monthly);
    expect(resolveTierPrice(monthly, undefined)).toBe(monthly);
  });

  it("gives a record's entry for the period", () => {
    const price = { month: monthly, year: yearly };
    expect(resolveTierPrice(price, "month")).toBe(monthly);
    expect(resolveTierPrice(price, "year")).toBe(yearly);
  });

  it("gives a record's first entry when there is no period", () => {
    expect(resolveTierPrice({ year: yearly, month: monthly })).toBe(yearly);
  });

  it("gives nothing for a period the record lacks, rather than another period's price", () => {
    expect(resolveTierPrice({ month: monthly }, "year")).toBeUndefined();
    expect(resolveTierPrice({ month: monthly }, "toString")).toBeUndefined();
  });

  it("tells a price whose amount is an object (a React element) from a record", () => {
    const element = { type: "span", props: { children: "$12" } };
    const price = { amount: element };
    expect(resolveTierPrice(price, "month")).toBe(price);
  });

  it("reads a period named amount as a record key", () => {
    const price = { amount: monthly, other: yearly };
    expect(resolveTierPrice(price, "amount")).toBe(monthly);
    expect(resolveTierPrice(price, "other")).toBe(yearly);
  });
});

import { describe, expect, it } from "vitest";
import {
  PAGINATION_COMPACT_ATTRIBUTE,
  PAGINATION_FULL_WIDTH_PROPERTY,
  defaultPaginationCompactLabel,
  fitPagination,
} from "./pagination.js";

describe("fitPagination", () => {
  /** A root whose list is `room` wide and holds items at these [left, right] boxes. */
  const pagination = (room: number, items: [number, number][], compact = false) => {
    const attributes = new Map<string, string>(compact ? [[PAGINATION_COMPACT_ATTRIBUTE, ""]] : []);
    const properties = new Map<string, string>();
    const list = {
      clientWidth: room,
      querySelectorAll: () =>
        items.map(([left, right]) => ({
          getBoundingClientRect: () => ({ left, right, width: right - left }),
        })),
    };
    const root = {
      getAttribute: (name: string) => attributes.get(name) ?? null,
      setAttribute: (name: string, value: string) => void attributes.set(name, value),
      removeAttribute: (name: string) => void attributes.delete(name),
      style: {
        setProperty: (name: string, value: string) => void properties.set(name, value),
        removeProperty: (name: string) => {
          const value = properties.get(name) ?? "";
          properties.delete(name);
          return value;
        },
      },
      querySelector: () => list,
    };
    fitPagination(root);
    return {
      compact: attributes.has(PAGINATION_COMPACT_ATTRIBUTE),
      width: properties.get(PAGINATION_FULL_WIDTH_PROPERTY),
    };
  };

  it("keeps every number when the row fits", () => {
    expect(
      pagination(300, [
        [0, 32],
        [36, 68],
        [72, 104],
      ]),
    ).toEqual({ compact: false, width: undefined });
  });

  it("goes compact when the items span more than the row, and keeps the full width", () => {
    expect(
      pagination(100, [
        [0, 32],
        [36, 68],
        [72, 104.2],
      ]),
    ).toEqual({ compact: true, width: "105px" });
  });

  it("decides afresh, so a row that fits again leaves the compact form", () => {
    expect(
      pagination(
        300,
        [
          [0, 32],
          [36, 68],
        ],
        true,
      ),
    ).toEqual({ compact: false, width: undefined });
  });

  it("measures the span the same way right to left", () => {
    expect(
      pagination(100, [
        [72, 104],
        [36, 68],
        [-10, 32],
      ]),
    ).toEqual({ compact: true, width: "114px" });
  });

  it("skips items that are not painted", () => {
    expect(
      pagination(100, [
        [0, 32],
        [500, 500],
        [36, 68],
      ]),
    ).toEqual({ compact: false, width: undefined });
  });

  it("does nothing without layout", () => {
    expect(
      pagination(0, [
        [0, 32],
        [36, 900],
      ]),
    ).toEqual({ compact: false, width: undefined });
  });

  it("says which page of how many by default", () => {
    expect(defaultPaginationCompactLabel(3, 9)).toBe("Page 3 of 9");
  });
});

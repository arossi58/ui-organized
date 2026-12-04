import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getMode,
  getTheme,
  initModes,
  initTheme,
  setMode,
  setTheme,
  toggleTheme,
} from "./theme.js";

type Scheme = "dark" | "light" | "no-preference";

/** Minimal browser stand-ins: <html> attributes, localStorage, matchMedia. */
function stubBrowser(initial: Scheme) {
  let scheme: Scheme = initial;
  const attrs = new Map<string, string>();
  const store = new Map<string, string>();
  const listeners = new Set<() => void>();

  vi.stubGlobal("document", {
    documentElement: {
      getAttribute: (k: string) => attrs.get(k) ?? null,
      setAttribute: (k: string, v: string) => void attrs.set(k, v),
      removeAttribute: (k: string) => void attrs.delete(k),
    },
  });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
    get length() {
      return store.size;
    },
    key: (i: number) => [...store.keys()][i] ?? null,
  });
  vi.stubGlobal("window", {
    matchMedia: (q: string) => ({
      get matches() {
        return q.includes(scheme);
      },
      addEventListener: (_: string, fn: () => void) => listeners.add(fn),
      removeEventListener: (_: string, fn: () => void) => listeners.delete(fn),
    }),
  });

  return {
    attrs,
    store,
    listeners,
    changeScheme(next: Scheme) {
      scheme = next;
      for (const fn of [...listeners]) fn();
    },
  };
}

describe("initTheme", () => {
  let env: ReturnType<typeof stubBrowser>;
  beforeEach(() => {
    env = stubBrowser("dark");
  });
  afterEach(() => {
    setTheme("system"); // detach any listener before the globals go
    vi.unstubAllGlobals();
  });

  it("follows a dark OS preference without persisting it", () => {
    expect(initTheme()).toBe("dark");
    expect(getTheme()).toBe("dark");
    expect(env.store.size).toBe(0);
  });

  it("resolves no-preference to the light fallback, not dark", () => {
    env = stubBrowser("no-preference");
    expect(initTheme()).toBe("light");
  });

  it("honours an explicit fallback, positionally or as an option", () => {
    env = stubBrowser("no-preference");
    expect(initTheme("dark")).toBe("dark");
    expect(initTheme({ fallback: "dark" })).toBe("dark");
  });

  it("tracks OS changes until the user chooses", () => {
    initTheme();
    env.changeScheme("light");
    expect(getTheme()).toBe("light");

    toggleTheme(); // explicit choice: dark, persisted, stops following
    expect(getTheme()).toBe("dark");
    expect(env.store.get("ds-theme")).toBe("dark");
    env.changeScheme("light");
    expect(getTheme()).toBe("dark");
  });

  it("prefers a stored choice over the OS", () => {
    env.store.set("ds-theme", "light");
    expect(initTheme()).toBe("light");
    env.changeScheme("dark");
    expect(getTheme()).toBe("light");
  });

  it('setTheme("system") forgets the choice and follows the OS again', () => {
    setTheme("light");
    setTheme("system");
    expect(env.store.has("ds-theme")).toBe(false);
    expect(getTheme()).toBe("dark");
    env.changeScheme("light");
    expect(getTheme()).toBe("light");
  });
});

describe("setMode", () => {
  let env: ReturnType<typeof stubBrowser>;
  beforeEach(() => {
    env = stubBrowser("dark");
  });
  afterEach(() => {
    setTheme("system");
    vi.unstubAllGlobals();
  });

  it("sets a group's attribute on <html> and remembers it", () => {
    expect(getMode("density")).toBeNull();
    setMode("density", "mobile");
    expect(env.attrs.get("data-density")).toBe("mobile");
    expect(getMode("density")).toBe("mobile");
    expect(env.store.get("ds-mode:density")).toBe("mobile");
  });

  it("hands a group back to the stylesheet with null", () => {
    setMode("brand", "globex");
    setMode("brand", null);
    expect(env.attrs.has("data-brand")).toBe(false);
    expect(env.store.has("ds-mode:brand")).toBe(false);
  });

  it("is setTheme for the colour group, and stops following the OS", () => {
    initTheme();
    expect(env.listeners.size).toBe(1);
    setMode("theme", "light");
    expect(getTheme()).toBe("light");
    expect(env.store.get("ds-theme")).toBe("light");
    expect(env.listeners.size).toBe(0);
    env.changeScheme("light");
    setMode("theme", null);
    expect(env.attrs.has("data-theme")).toBe(false);
    expect(env.store.has("ds-theme")).toBe(false);
    env.changeScheme("dark");
    expect(env.attrs.has("data-theme")).toBe(false);
  });

  it("restores every remembered group but colour, which initTheme owns", () => {
    env.store.set("ds-mode:brand", "globex");
    env.store.set("ds-mode:density", "mobile");
    env.store.set("ds-mode:theme", "dark");
    env.store.set("ds-mode:Bad Group", "x");
    env.store.set("unrelated", "y");
    expect(initModes()).toEqual({ brand: "globex", density: "mobile" });
    expect(env.attrs.get("data-brand")).toBe("globex");
    expect(env.attrs.has("data-theme")).toBe(false);
  });

  it("refuses a group id that can't be an attribute", () => {
    expect(() => setMode("Brand", "a")).toThrow(/isn't a mode group id/);
    expect(() => getMode("data-brand ")).toThrow(/isn't a mode group id/);
  });
});

describe("setMode outside the browser", () => {
  it("does nothing", () => {
    expect(() => setMode("brand", "globex")).not.toThrow();
    expect(getMode("brand")).toBeNull();
    expect(initModes()).toEqual({});
  });
});

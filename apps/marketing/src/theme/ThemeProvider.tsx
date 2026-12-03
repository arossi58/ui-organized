/**
 * Site-wide theme: a brand color + light/dark mode, applied to the document
 * root and shared with the nav's theme menu.
 *
 * Light/dark is driven by `data-theme` on `<html>`: the shipped
 * `@ui-organized/tokens/variables.css` already defines every semantic token for both
 * themes against the default (grey) neutral the site uses, including the
 * *translucent* control surfaces (e.g. `--color-interactive-ui-default` is a
 * 6%-alpha tint), so we let that cascade own them untouched.
 *
 * Only the brand hue changes per the user's choice, so we override just the
 * brand-derived tokens, resolved through the design system's single source of
 * truth, `resolveSemanticColors` from `@ui-organized/utils`. Overriding the
 * full set would replace those translucent surfaces with opaque hexes (the
 * resolver has no alpha), which inverts inputs/switches/secondary buttons
 * between light and dark — so we deliberately don't. `--site-orange` (the
 * marketing accent) is re-pointed at the brand primary so sections follow too.
 *
 * The override is a `<style id="site-brand">` with a block per mode
 * (`siteBrandCss`), not inline values on `<html>`, so inverse sections and
 * `data-theme` islands get the brand in their own mode.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { BRAND_OPTIONS, DEFAULT_BRAND, getBrandOption, type BrandOption } from "./brandOptions";
import { siteBrandCss } from "./siteBrandCss";

export type ThemeMode = "light" | "dark";

interface ThemeContextValue {
  mode: ThemeMode;
  brand: string;
  /** Resolved primary-color hex of the active brand (swatch / accent). */
  brandHex: string;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
  setBrand: (name: string) => void;
  options: BrandOption[];
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "ui-org-site-theme";
/** The `<style>` in `<head>` that carries the brand override. */
const BRAND_STYLE_ID = "site-brand";

interface StoredTheme {
  /** Absent until the visitor explicitly picks light/dark — until then the site
   * follows the OS `prefers-color-scheme`. */
  mode?: ThemeMode;
  brand: string;
}

/** The OS color-scheme preference; defaults to light where it can't be read. */
function systemMode(): ThemeMode {
  if (typeof window === "undefined" || !window.matchMedia) return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

interface InitialTheme {
  mode: ThemeMode;
  brand: string;
  /** Whether `mode` came from an explicit stored choice (vs. the OS default). */
  explicitMode: boolean;
}

function readStored(): InitialTheme {
  const fallback: InitialTheme = {
    mode: systemMode(),
    brand: DEFAULT_BRAND,
    explicitMode: false,
  };
  if (typeof localStorage === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<StoredTheme>;
    const hasMode = parsed.mode === "dark" || parsed.mode === "light";
    return {
      // No stored mode → follow the OS preference so the default matches what the
      // visitor already uses; a stored mode is a deliberate override we keep.
      mode: hasMode ? (parsed.mode as ThemeMode) : systemMode(),
      brand: getBrandOption(parsed.brand).name,
      explicitMode: hasMode,
    };
  } catch {
    return fallback;
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(readStored, []);
  const [mode, setModeState] = useState<ThemeMode>(initial.mode);
  const [brand, setBrand] = useState<string>(initial.brand);
  // Whether the visitor has deliberately chosen a mode. Until they do, `mode`
  // tracks the OS preference (and isn't persisted), so the site's default always
  // matches the visitor's system theme.
  const [explicitMode, setExplicitMode] = useState<boolean>(initial.explicitMode);

  // Picking light/dark is a deliberate override: remember it and stop following
  // the OS from here on.
  const setMode = useCallback((next: ThemeMode) => {
    setExplicitMode(true);
    setModeState(next);
  }, []);
  const toggleMode = useCallback(() => {
    setExplicitMode(true);
    setModeState((m) => (m === "dark" ? "light" : "dark"));
  }, []);

  // Until the visitor makes an explicit choice, follow live OS color-scheme
  // changes so the site stays in sync with their system theme.
  useEffect(() => {
    if (explicitMode || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = (e: MediaQueryListEvent) => setModeState(e.matches ? "dark" : "light");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [explicitMode]);

  // Apply before paint so brand + mode land together with no flash.
  useLayoutEffect(() => {
    document.documentElement.setAttribute("data-theme", mode);
  }, [mode]);

  // Both modes are in the sheet, so a mode switch doesn't rewrite it.
  useLayoutEffect(() => {
    let style = document.getElementById(BRAND_STYLE_ID);
    if (!style) {
      style = document.createElement("style");
      style.id = BRAND_STYLE_ID;
      document.head.appendChild(style);
    }
    style.textContent = siteBrandCss(brand);
  }, [brand]);

  useEffect(() => {
    try {
      // Persist the brand always; persist `mode` only once it's an explicit
      // choice, so a visitor who never toggles keeps following their OS theme
      // across reloads instead of being pinned to whatever it happened to be.
      const payload: StoredTheme = explicitMode ? { mode, brand } : { brand };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      /* storage unavailable (private mode) — the live attribute/vars still hold */
    }
  }, [mode, brand, explicitMode]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      brand,
      brandHex: getBrandOption(brand).hex,
      setMode,
      toggleMode,
      setBrand,
      options: BRAND_OPTIONS,
    }),
    [mode, brand, setMode, toggleMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}

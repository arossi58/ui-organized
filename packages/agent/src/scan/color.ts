/**
 * Colour parsing, contrast and distance, for every notation a theme is likely to
 * use. Hand-written because the scanner is copied into projects as one file with
 * no dependencies.
 */

/** Linear-light sRGB, 0–1 per channel (unclamped for wide-gamut input), plus alpha. */
export interface Color {
  r: number;
  g: number;
  b: number;
  a: number;
}

const NAMED: Record<string, string> = {
  white: "#fff", black: "#000", red: "#f00", green: "#008000", blue: "#00f", gray: "#808080", grey: "#808080",
  silver: "#c0c0c0", orange: "#ffa500", yellow: "#ff0", purple: "#800080", pink: "#ffc0cb", navy: "#000080",
  teal: "#008080", maroon: "#800000", lightgray: "#d3d3d3", lightgrey: "#d3d3d3", darkgray: "#a9a9a9",
  darkgrey: "#a9a9a9", dimgray: "#696969", whitesmoke: "#f5f5f5", tomato: "#ff6347", crimson: "#dc143c",
};

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number): number => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const clamp = (n: number): number => Math.min(1, Math.max(0, n));

/** `50%` of `whole`, or the plain number. */
function amount(part: string | undefined, whole = 1): number {
  if (part === undefined || part === "none") return 0;
  return part.endsWith("%") ? (parseFloat(part) / 100) * whole : parseFloat(part);
}

function angle(part: string | undefined): number {
  if (!part || part === "none") return 0;
  const n = parseFloat(part);
  if (part.endsWith("turn")) return n * 360;
  if (part.endsWith("rad") && !part.endsWith("grad")) return (n * 180) / Math.PI;
  return n;
}

function fromOklab(L: number, A: number, B: number, a: number): Color {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return {
    r: 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    g: -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    b: -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    a,
  };
}

function fromHsl(h: number, s: number, l: number, a: number): Color {
  const k = (n: number): number => (n + (((h % 360) + 360) % 360) / 30) % 12;
  const f = (n: number): number => l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return { r: toLinear(f(0)), g: toLinear(f(8)), b: toLinear(f(4)), a };
}

export function parseColor(input: string): Color | null {
  let value = input.trim().toLowerCase();
  if (value === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  value = NAMED[value] ?? value;

  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(value)?.[1];
  if (hex) {
    const full = hex.length <= 4 ? [...hex].map((c) => c + c).join("") : hex;
    const at = (i: number): number => parseInt(full.slice(i, i + 2), 16) / 255;
    return { r: toLinear(at(0)), g: toLinear(at(2)), b: toLinear(at(4)), a: full.length === 8 ? at(6) : 1 };
  }

  const fn = /^(rgba?|hsla?|oklch|oklab)\(([^()]*)\)$/.exec(value);
  // shadcn and older Tailwind themes store bare HSL channels: `222 47% 11%`.
  const bare = /^(-?[\d.]+)(?:deg)?\s+([\d.]+%)\s+([\d.]+%)$/.exec(value);
  if (bare) return fromHsl(parseFloat(bare[1]!), amount(bare[2]), amount(bare[3]), 1);
  if (!fn) return null;
  const parts = fn[2]!.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.some((p) => p !== "none" && Number.isNaN(parseFloat(p)))) return null;
  const a = parts[3] === undefined ? 1 : clamp(amount(parts[3]));
  switch (fn[1]) {
    case "rgb":
    case "rgba": {
      const ch = (p: string): number => toLinear(clamp(p.endsWith("%") ? parseFloat(p) / 100 : parseFloat(p) / 255));
      return { r: ch(parts[0]!), g: ch(parts[1]!), b: ch(parts[2]!), a };
    }
    case "hsl":
    case "hsla": {
      const pct = (p: string): number => parseFloat(p) / 100;
      return fromHsl(angle(parts[0]), pct(parts[1]!), pct(parts[2]!), a);
    }
    case "oklab":
      return fromOklab(amount(parts[0]), amount(parts[1], 0.4), amount(parts[2], 0.4), a);
    default: {
      const h = (angle(parts[2]) * Math.PI) / 180;
      const c = amount(parts[1], 0.4);
      return fromOklab(amount(parts[0]), c * Math.cos(h), c * Math.sin(h), a);
    }
  }
}

/** `fg` over an opaque `bg`, blended in gamma space the way browsers do. */
export function composite(fg: Color, bg: Color): Color {
  if (fg.a >= 1) return fg;
  const mix = (f: number, b: number): number =>
    toLinear(toGamma(clamp(f)) * fg.a + toGamma(clamp(b)) * (1 - fg.a));
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a: 1 };
}

const luminance = (c: Color): number => 0.2126 * clamp(c.r) + 0.7152 * clamp(c.g) + 0.0722 * clamp(c.b);

/** WCAG 2 contrast ratio, `fg` composited over `bg`. */
export function contrast(fg: Color, bg: Color): number {
  const a = luminance(composite(fg, bg));
  const b = luminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function toOklab(c: Color): [number, number, number] {
  const [r, g, b] = [clamp(c.r), clamp(c.g), clamp(c.b)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export interface Lch {
  l: number;
  c: number;
  /** Degrees. Meaningless when `c` is near zero. */
  h: number;
}

export function toLch(color: Color): Lch {
  const [l, a, b] = toOklab(color);
  return { l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}

/**
 * The sRGB colour at that lightness and hue, giving up chroma until it fits, and
 * rounded to 8 bits so the ratio measured is the ratio of the hex that ships.
 */
export function fromLch({ l, c, h }: Lch): Color {
  const at = (chroma: number): Color => fromOklab(l, chroma * Math.cos((h * Math.PI) / 180), chroma * Math.sin((h * Math.PI) / 180), 1);
  const fits = (x: Color): boolean => [x.r, x.g, x.b].every((n) => n >= -0.0005 && n <= 1.0005);
  let [low, high] = [0, c];
  if (fits(at(c))) low = c;
  else for (let i = 0; i < 20; i++) fits(at((low + high) / 2)) ? (low = (low + high) / 2) : (high = (low + high) / 2);
  return parseColor(toHex(at(low)))!;
}

export function toHex(c: Color): string {
  const byte = (n: number): string => Math.round(255 * toGamma(clamp(n))).toString(16).padStart(2, "0");
  return `#${byte(c.r)}${byte(c.g)}${byte(c.b)}`;
}

/** Distance in OKLab. Under about 0.02 two swatches are hard to tell apart. */
export function distance(x: Color, y: Color): number {
  // OKLab stretches near-black: #000 and #030303 come out further apart than two
  // blues anyone could name. Within a few 8-bit steps, nobody can tell.
  const step = Math.max(...(["r", "g", "b"] as const).map((k) => Math.abs(toGamma(clamp(x[k])) - toGamma(clamp(y[k])))));
  if (step < 5 / 255 && x.a === y.a) return step / 2;
  const [p, q] = [toOklab(x), toOklab(y)];
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2], (x.a - y.a) * 0.5);
}

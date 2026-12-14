/**
 * Drawn pictures for the ProductHeader stories and the docs' usage examples:
 * a planter on a shelf, in four glazes and from four distances. Inline SVG,
 * so nothing is fetched and every render is the same. Each alt describes what
 * is drawn, as a real image's would.
 */
import type { ProductHeaderImage } from "@ui-organized/react-blocks";

interface Glaze {
  wall: string;
  shelf: string;
  pot: string;
  leaf: string;
}

const GLAZES = {
  moss: { wall: "#e7ecdf", shelf: "#b9c2a8", pot: "#6f8f6a", leaf: "#3f6b46" },
  clay: { wall: "#f3e3d6", shelf: "#d8b99f", pot: "#b9714f", leaf: "#4f7a52" },
  slate: { wall: "#e3e8ee", shelf: "#b4bfcb", pot: "#56687d", leaf: "#44705a" },
  sand: { wall: "#f4ecd8", shelf: "#dcc9a0", pot: "#c9a86a", leaf: "#587f4e" },
} satisfies Record<string, Glaze>;

export type GlazeName = keyof typeof GLAZES;

/** The colour each glaze's swatch shows. */
export const GLAZE_COLORS: Record<GlazeName, string> = {
  moss: GLAZES.moss.pot,
  clay: GLAZES.clay.pot,
  slate: GLAZES.slate.pot,
  sand: GLAZES.sand.pot,
};

/** A square picture of a planter in `glaze`, `scale` times its usual size, as a data URL. */
export function drawnPlanter(glaze: GlazeName, scale = 1, size = 1200): string {
  const { wall, shelf, pot, leaf } = GLAZES[glaze];
  const s = size;
  const w = Math.round(s * 0.34 * scale);
  const h = Math.round(s * 0.3 * scale);
  const x = Math.round((s - w) / 2);
  const floor = Math.round(s * 0.74);
  const y = floor - h;
  const cx = s / 2;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}">` +
    `<rect width="${s}" height="${s}" fill="${wall}"/>` +
    `<rect y="${floor}" width="${s}" height="${s - floor}" fill="${shelf}"/>` +
    `<path d="M${cx} ${y} C${cx - w * 0.7} ${y - h * 0.5} ${cx - w * 0.6} ${y - h * 1.3} ${cx - w * 0.1} ${y - h * 1.1} C${cx - w * 0.2} ${y - h * 0.6} ${cx} ${y - h * 0.3} ${cx} ${y} Z" fill="${leaf}"/>` +
    `<path d="M${cx} ${y} C${cx + w * 0.7} ${y - h * 0.6} ${cx + w * 0.7} ${y - h * 1.5} ${cx + w * 0.15} ${y - h * 1.4} C${cx + w * 0.25} ${y - h * 0.8} ${cx + w * 0.05} ${y - h * 0.4} ${cx} ${y} Z" fill="${leaf}"/>` +
    `<path d="M${x} ${y} H${x + w} L${x + w * 0.86} ${floor} H${x + w * 0.14} Z" fill="${pot}"/>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const picture = (glaze: GlazeName, scale: number, alt: string): ProductHeaderImage => ({
  src: drawnPlanter(glaze, scale),
  alt,
  width: 1200,
  height: 1200,
});

/** Four pictures of one planter, from the shelf to close up. */
export const PLANTER_IMAGES: ProductHeaderImage[] = [
  picture("moss", 1, "A green planter with two leaves on a shelf"),
  picture("moss", 1.5, "The planter from closer, its rim level with the leaves"),
  picture("moss", 0.7, "The planter small on a long shelf"),
  picture("moss", 2, "The planter's glaze, close up"),
];

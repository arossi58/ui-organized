/**
 * Drawn pictures for the Gallery stories and the docs' usage examples: hills
 * under a sky, at the sizes and shapes a photo comes in. Inline SVG, so
 * nothing is fetched and every render is the same. Each alt describes what is
 * drawn, as a real image's would.
 */
import type { GalleryImage } from "@ui-organized/react-blocks";

interface Scene {
  sky: string;
  sun: string;
  far: string;
  near: string;
}

const SCENES = {
  dawn: { sky: "#f3d9c6", sun: "#fff4e6", far: "#c9a3a0", near: "#8c6f7b" },
  day: { sky: "#cfe3f1", sun: "#ffffff", far: "#9fbcd1", near: "#6d93ad" },
  meadow: { sky: "#dde8d5", sun: "#f7f8ef", far: "#a7c0a0", near: "#6f8f6a" },
  dusk: { sky: "#cdc7e8", sun: "#f6eef9", far: "#9690c2", near: "#625d96" },
  dunes: { sky: "#f1e4c6", sun: "#fffaf0", far: "#d8b98a", near: "#b08b5c" },
  coast: { sky: "#d3ecec", sun: "#ffffff", far: "#8fc4c6", near: "#4f8f9a" },
  frost: { sky: "#e3eaf1", sun: "#ffffff", far: "#b9c7d4", near: "#8a9cae" },
  night: { sky: "#2f3a56", sun: "#e9ecf5", far: "#46557a", near: "#1f2840" },
} satisfies Record<string, Scene>;

export type SceneName = keyof typeof SCENES;

/** A `width` × `height` picture of `scene` as a data URL. */
export function drawnPicture(scene: SceneName, width: number, height: number): string {
  const { sky, sun, far, near } = SCENES[scene];
  const w = width;
  const h = height;
  const r = Math.round(Math.min(w, h) * 0.09);
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">` +
    `<rect width="${w}" height="${h}" fill="${sky}"/>` +
    `<circle cx="${Math.round(w * 0.7)}" cy="${Math.round(h * 0.3)}" r="${r}" fill="${sun}"/>` +
    `<path d="M0 ${h * 0.62} L${w * 0.22} ${h * 0.44} L${w * 0.46} ${h * 0.6} L${w * 0.72} ${h * 0.4} L${w} ${h * 0.56} V${h} H0 Z" fill="${far}"/>` +
    `<path d="M0 ${h * 0.8} Q${w * 0.3} ${h * 0.66} ${w * 0.56} ${h * 0.77} T${w} ${h * 0.72} V${h} H0 Z" fill="${near}"/>` +
    `</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function picture(
  id: string,
  scene: SceneName,
  width: number,
  height: number,
  alt: string,
  caption?: string,
): GalleryImage {
  return { id, src: drawnPicture(scene, width, height), alt, width, height, caption };
}

/** Eight pictures in four shapes, each with a caption. */
export const GALLERY_IMAGES: GalleryImage[] = [
  picture("dawn", "dawn", 1600, 1200, "Hills under a pale pink dawn sky", "First light"),
  picture("day", "day", 1200, 1600, "Blue ridges under a clear sky", "Midday"),
  picture("meadow", "meadow", 1600, 1600, "Green hills under a soft sun", "The meadow"),
  picture("dusk", "dusk", 1600, 900, "Violet hills at dusk", "Dusk"),
  picture("dunes", "dunes", 1200, 1600, "Sand dunes in warm light", "The dunes"),
  picture("coast", "coast", 1600, 1200, "Teal hills by the sea", "The coast"),
  picture("frost", "frost", 1600, 1600, "Grey hills on a frosty morning", "Frost"),
  picture("night", "night", 1600, 1067, "Dark hills under a full moon", "Moonrise"),
];

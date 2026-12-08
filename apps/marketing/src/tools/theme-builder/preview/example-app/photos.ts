/**
 * The example app's photographs: CC0 and public-domain stock found through
 * Openverse, cropped and encoded as WebP, and Vinny, the signed-in founder, who
 * is the project owner's cat. `images/CREDITS.md` lists where each one came
 * from. Imported, not referenced by path, so Vite fingerprints them
 * and a page's photos load with that page's chunk.
 *
 * Photos do not re-theme, which is the point: the theme shows on everything
 * around them, the way it does in a real product.
 */
import pod2 from "./images/products/pod-2.webp";
import podMax from "./images/products/pod-max.webp";
import lightBar from "./images/products/light-bar.webp";
import soilSensor from "./images/products/soil-sensor.webp";
import herbPack from "./images/products/herb-pack.webp";
import saladPack from "./images/products/salad-pack.webp";
import chiliPack from "./images/products/chili-pack.webp";
import nutrients from "./images/products/nutrients.webp";
import planter from "./images/products/planter.webp";
import wallKit from "./images/products/wall-kit.webp";
import sprout from "./images/lifestyle/sprout.webp";
import kitchenWindow from "./images/lifestyle/kitchen-window.webp";
import herbsAbove from "./images/lifestyle/herbs-above.webp";
import hero from "./images/landing/hero.webp";
import filmPoster from "./images/landing/film-poster.webp";
import tourMonitor from "./images/landing/tour-monitor.webp";
import tourHarvest from "./images/landing/tour-harvest.webp";
import cover from "./images/blog/cover.webp";
import windowsill from "./images/blog/windowsill.webp";
import thriving from "./images/blog/thriving.webp";
import postChili from "./images/blog/post-chili.webp";
import postSensor from "./images/blog/post-sensor.webp";
import postSalad from "./images/blog/post-salad.webp";
import postMint from "./images/blog/post-mint.webp";
import postPesto from "./images/blog/post-pesto.webp";
import postLeds from "./images/blog/post-leds.webp";
import postHoliday from "./images/blog/post-holiday.webp";
import postChives from "./images/blog/post-chives.webp";
import vinny from "./images/avatars/vinny.webp";
import vinnyLarge from "./images/avatars/vinny-large.webp";
import carmela from "./images/avatars/carmela.webp";
import adriana from "./images/avatars/adriana.webp";
import christopher from "./images/avatars/christopher.webp";
import meadow from "./images/avatars/meadow.webp";
import silvio from "./images/avatars/silvio.webp";
import c03 from "./images/avatars/c03.webp";
import c05 from "./images/avatars/c05.webp";
import c06 from "./images/avatars/c06.webp";
import c09 from "./images/avatars/c09.webp";
import c10 from "./images/avatars/c10.webp";
import c12 from "./images/avatars/c12.webp";
import { CUSTOMERS, TEAM } from "./data";

export interface Photo {
  src: string;
  /** What the photo shows, for when it carries meaning. Empty when it is decoration. */
  alt: string;
  width: number;
  height: number;
}

const photo = (src: string, alt: string, width: number, height: number): Photo => ({ src, alt, width, height });

// ─── Store ────────────────────────────────────────────────────────────────────

/** One per product in `data.ts`, keyed by product id. 800 × 600. */
export const PRODUCT_PHOTOS: Record<string, Photo> = {
  "pod-2": photo(pod2, "Five young herbs in white pots on a kitchen counter", 800, 600),
  "pod-max": photo(podMax, "A dense bed of sage, mint and other kitchen herbs", 800, 600),
  "light-bar": photo(lightBar, "Leafy houseplants under a black pendant lamp", 800, 600),
  "soil-sensor": photo(soilSensor, "Two cupped hands holding dark, damp soil", 800, 600),
  "herb-pack": photo(herbPack, "Pale green seedlings just breaking through the soil", 800, 600),
  "salad-pack": photo(saladPack, "Rows of frilly green lettuce growing close together", 800, 600),
  "chili-pack": photo(chiliPack, "Bright red chili peppers hanging on a leafy plant", 800, 600),
  nutrients: photo(nutrients, "A watering can pouring onto a young plant", 800, 600),
  planter: photo(planter, "A spiky plant in a plain white ceramic pot", 800, 600),
  "wall-kit": photo(wallKit, "Small potted plants hung on a trellis against a wall", 800, 600),
};

/** Life-around-the-product shots, for galleries and features. 800 × 600. */
export const LIFESTYLE_PHOTOS: Photo[] = [
  photo(sprout, "A single green sprout rising from dark soil", 800, 600),
  photo(kitchenWindow, "A bright kitchen with a small plant on the window ledge", 800, 600),
  photo(herbsAbove, "Fresh mint in a pot, seen from above", 800, 600),
];

// ─── Landing page ─────────────────────────────────────────────────────────────

export const LANDING_PHOTOS = {
  hero: photo(hero, "A potted herb on a sunny windowsill", 640, 640),
  filmPoster: photo(filmPoster, "Close-up of a glossy basil leaf", 960, 540),
  grow: photo(sprout, "A single green sprout rising from dark soil", 800, 600),
  monitor: photo(tourMonitor, "Someone checking their phone at a kitchen table", 800, 600),
  harvest: photo(tourHarvest, "Basil leaves beside ripe red tomatoes", 800, 600),
};

// ─── Blog ─────────────────────────────────────────────────────────────────────

export const BLOG_PHOTOS = {
  cover: photo(cover, "A bushy basil plant with bright green leaves", 1024, 576),
  windowsill: photo(windowsill, "Potted plants lined up on a windowsill", 600, 600),
  thriving: photo(thriving, "A thick bunch of healthy basil", 600, 600),
};

/** One per post in `BlogPage.data.ts`'s MORE_POSTS, keyed by post id. 600 × 400. */
export const POST_PHOTOS: Record<string, Photo> = {
  chili: photo(postChili, "Red chili peppers growing among green leaves", 600, 400),
  sensor: photo(postSensor, "A garden trowel resting in fresh soil", 600, 400),
  salads: photo(postSalad, "A bowl of mixed salad", 600, 400),
  "pod-max": photo(podMax, "A dense bed of sage, mint and other kitchen herbs", 800, 600),
  mint: photo(postMint, "A close-up of fresh mint leaves", 600, 400),
  pesto: photo(postPesto, "A jar of homemade basil pesto", 600, 400),
  spectrum: photo(postLeds, "A potted plant under a desk lamp", 600, 400),
  holiday: photo(postHoliday, "A plant and a mug on a sunny window ledge", 600, 400),
  chives: photo(postChives, "Purple chive flowers in bloom", 600, 400),
};

// ─── People ───────────────────────────────────────────────────────────────────
// Every teammate has a photo; about half the customers do, as in a real store,
// and the rest fall back to their initials.

const BY_ID: Record<string, string> = {
  vinny,
  carmela,
  adriana,
  christopher,
  meadow,
  silvio,
  c03,
  c05,
  c06,
  c09,
  c10,
  c12,
};

/**
 * The signed-in person's photo for the profile cropper, 480 × 220. The cropper
 * shows an image at its natural size, so this is cut to its viewport's shape
 * with the face in the middle.
 */
export const ME_PHOTO_LARGE = vinnyLarge;

/**
 * A person's photo by their id (`"meadow"`, `"c03"`) or their name as written in
 * `data.ts`, or undefined, so `<Avatar src>` falls back to initials.
 */
export function personPhoto(idOrName: string | undefined): string | undefined {
  if (!idOrName) return undefined;
  if (BY_ID[idOrName]) return BY_ID[idOrName];
  const person = TEAM.find((m) => m.name === idOrName) ?? CUSTOMERS.find((c) => c.name === idOrName);
  return person ? BY_ID[person.id] : undefined;
}

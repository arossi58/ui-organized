import type { ComponentType } from "react";
import { Gallery as RGallery } from "@ui-organized/react-blocks";
import GalleryFixture from "../fixtures/GalleryFixture.svelte";
import VueGalleryFixture from "../fixtures/vue/GalleryFixture.vue";
import { GALLERY_CASES } from "../../browser/fixtures/blockGallery.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * Pictures in a grid, in columns or one at a time, each a button when there is
 * a lightbox. `slots` (`actions` only): see blockGallery.ts. Captions are
 * strings, rendered as text in every framework.
 */
const spec: ParitySpec = {
  component: "Gallery",
  react: ({ slots, ...p }) => <RGallery {...(p as any)} {...slotProps(slots)} />,
  svelte: GalleryFixture as unknown as ComponentType<any>,
  vue: VueGalleryFixture as unknown as ComponentType<any>,
  cases: GALLERY_CASES,
};

export default spec;

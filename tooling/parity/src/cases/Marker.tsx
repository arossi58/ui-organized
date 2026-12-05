import type { ComponentType } from "react";
import { Marker as RMarker } from "@ui-organized/react";
import MarkerFixture from "../fixtures/MarkerFixture.svelte";
import VueMarkerFixture from "../fixtures/vue/MarkerFixture.vue";
import type { ParitySpec } from "./spec.js";

const spec: ParitySpec = {
  component: "Marker",
  react: (p) => <RMarker {...(p as any)}>Today</RMarker>,
  svelte: MarkerFixture as unknown as ComponentType<any>,
  vue: VueMarkerFixture as unknown as ComponentType<any>,
  stylesheets: ["Marker/Marker.css"],
  cases: [
    { name: "default", props: {} },
    { name: "border", props: { variant: "border" } },
    { name: "separator", props: { variant: "separator" } },
    { name: "separator start", props: { variant: "separator", align: "start" } },
    { name: "start", props: { align: "start" } },
    { name: "end", props: { align: "end" } },
    { name: "icon", props: { icon: "check" } },
    { name: "live", props: { live: true } },
    { name: "pending", props: { pending: true, align: "start" } },
    {
      name: "border, icon and pending",
      props: { variant: "border", icon: "check", pending: true },
    },
  ],
};

export default spec;

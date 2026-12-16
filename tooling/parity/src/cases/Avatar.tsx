import type { ComponentType } from "react";
import { Avatar as RAvatar } from "@ui-organized/react";
import AvatarFixture from "../fixtures/AvatarFixture.svelte";
import VueAvatarFixture from "../fixtures/vue/AvatarFixture.vue";
import type { ParitySpec } from "./spec.js";

const spec: ParitySpec = {
  component: "Avatar",
  react: (p) => <RAvatar {...p} />,
  svelte: AvatarFixture as unknown as ComponentType<any>,
  vue: VueAvatarFixture as unknown as ComponentType<any>,
  cases: [
    { name: "initials from name", props: { name: "Vinny Rossi" } },
    { name: "single name", props: { name: "Vinny" } },
    ...(["xs", "sm", "md", "lg", "xl"] as const).map((size) => ({
      name: `size/${size}`,
      props: { size, name: "Vinny Rossi" },
    })),
    ...(["circle", "rounded", "square"] as const).map((shape) => ({
      name: `shape/${shape}`,
      props: { shape, name: "Vinny Rossi" },
    })),
    { name: "with image", props: { src: "/a.png", name: "Vinny Rossi" } },
    ...(["online", "away", "busy", "offline"] as const).map((status) => ({
      name: `status/${status}`,
      props: { name: "Vinny Rossi", status },
    })),
    { name: "status label", props: { name: "Vinny Rossi", status: "busy", statusLabel: "In a meeting" } },
    { name: "verified", props: { name: "Vinny Rossi", verified: true } },
    { name: "status + verified", props: { name: "Vinny Rossi", size: "lg", status: "online", verified: true } },
  ],
};

export default spec;

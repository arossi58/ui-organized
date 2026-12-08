import { AlignHorizontalSpaceAround, Layers, type LucideIcon } from "lucide-react";
import type { ModeGroup } from "@ui-organized/tokens/theme-document";

/** The icon a group's header menu and Themes page section carry. */
export function groupIcon(group: ModeGroup): LucideIcon {
  return group.kind === "density" ? AlignHorizontalSpaceAround : Layers;
}

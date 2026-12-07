import { useMemo } from "react";
import { useBuilderStore } from "./state/themeState";
import { isLightDark } from "./utils/buildConfig";

/**
 * Whether the builder shows its mode controls: the Modes section, what the
 * panels edit, and a preview picker per group.
 *
 * Behind `?modes=1` until the Figma plugin and react-vite that read a theme
 * with mode groups are published, so the builder can't hand anyone a file
 * their tools refuse. A theme that already has modes, loaded from a file,
 * shows them whatever the URL says: hiding them would leave no way to see or
 * undo what the export will write.
 */
export function useModesUi(): boolean {
  const flag = useMemo(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("modes") === "1",
    [],
  );
  const hasModes = useBuilderStore((s) => !isLightDark(s));
  return flag || hasModes;
}

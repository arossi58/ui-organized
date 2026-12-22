// The per-name warning reaches production (#226), as the missing-set one
// does: an app upgraded from 5.x, whose names were the design system's own,
// renders blank icons in its production build.
import { afterEach, describe, expect, it, vi } from "vitest";
import { resetIconSetWarnings, warnMissingIcon } from "./warn-missing-icon-set.js";

afterEach(() => {
  resetIconSetWarnings();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("warnMissingIcon", () => {
  it("in development, names the icons registered and how to register one, once a name", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    warnMissingIcon("lucide", "settings", ["x", "search"]);
    warnMissingIcon("lucide", "settings", ["x", "search"]);
    expect(warn).toHaveBeenCalledTimes(1);
    const message = String(warn.mock.calls[0]![0]);
    expect(message).toContain('<uioIcon name="settings"> renders nothing');
    expect(message).toContain("Registered for lucide: x, search.");
    expect(message).toContain(
      'import { registerIcons } from "@ui-organized/angular/icons/lucide";',
    );
  });

  it("in production, says so in one line, once a name", () => {
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    warnMissingIcon("lucide", "settings", ["x"]);
    warnMissingIcon("lucide", "settings", ["x"]);
    warnMissingIcon("tabler", "settings", []);
    expect(warn.mock.calls).toEqual([
      [
        '[@ui-organized/angular] <uioIcon name="settings"> renders nothing: no "lucide" icon is registered ' +
          "under that name. Names are lucide's own since 6.0.0: register it with `registerIcons` " +
          'from "@ui-organized/angular/icons/lucide".',
      ],
      [
        '[@ui-organized/angular] <uioIcon name="settings"> renders nothing: no "tabler" icon is registered ' +
          "under that name. Names are tabler's own since 6.0.0: register it with `registerIcons` " +
          'from "@ui-organized/angular/icons/tabler".',
      ],
    ]);
  });
});

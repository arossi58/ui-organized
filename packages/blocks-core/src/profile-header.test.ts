import { describe, expect, it } from "vitest";
import { blockProfileHeaderStyles, profileDetailKey, profileStatKey } from "./profile-header.js";

describe("ProfileHeader", () => {
  it("defaults to a plain header, at the start edge, on the default surface, with the largest avatar", () => {
    expect(blockProfileHeaderStyles()).toBe(
      "block-profile-header block-profile-header--plain block-profile-header--align-start block-profile-header--tone-default block-profile-header--avatar-xl",
    );
  });

  it("names every layout, alignment, tone and avatar size", () => {
    expect(
      blockProfileHeaderStyles({
        layout: "cover",
        align: "center",
        tone: "inverse",
        avatarSize: "lg",
      }),
    ).toBe(
      "block-profile-header block-profile-header--cover block-profile-header--align-center block-profile-header--tone-inverse block-profile-header--avatar-lg",
    );
    expect(blockProfileHeaderStyles({ tone: "subtle" })).toContain(
      "block-profile-header--tone-subtle",
    );
    expect(blockProfileHeaderStyles({ tone: "none" })).toContain("block-profile-header--tone-none");
  });

  it("keys a stat by its label", () => {
    expect(profileStatKey({ label: "Followers" })).toBe("Followers");
  });

  it("keys a detail by its place and label, so two alike stay apart", () => {
    expect(profileDetailKey({ label: "Lisbon" }, 0)).toBe("0-Lisbon");
    expect(profileDetailKey({ label: "Lisbon", icon: "map-pin" }, 1)).toBe("1-Lisbon");
  });
});

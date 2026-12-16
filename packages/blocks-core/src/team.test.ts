import { describe, expect, it } from "vitest";
import { blockTeamStyles, teamColumns, teamMemberKey, teamWallLink } from "./team.js";

describe("Team", () => {
  it("defaults to a centred grid", () => {
    expect(blockTeamStyles()).toBe("block-team block-team--grid block-team--align-center");
  });

  it("names every variant and alignment", () => {
    expect(blockTeamStyles({ variant: "cards", align: "start" })).toBe(
      "block-team block-team--cards block-team--align-start",
    );
    expect(blockTeamStyles({ variant: "list" })).toBe(
      "block-team block-team--list block-team--align-center",
    );
    expect(blockTeamStyles({ variant: "wall" })).toBe(
      "block-team block-team--wall block-team--align-center",
    );
  });

  it("gives a grid four columns and cards three, unless told otherwise", () => {
    expect(teamColumns(undefined)).toBe(4);
    expect(teamColumns("grid")).toBe(4);
    expect(teamColumns("cards")).toBe(3);
    expect(teamColumns("list")).toBe(4);
    expect(teamColumns("cards", 2)).toBe(2);
    expect(teamColumns("grid", 3)).toBe(3);
  });

  it("keys a member by its id, or its name", () => {
    expect(teamMemberKey({ name: "Vinny Rossi" })).toBe("Vinny Rossi");
    expect(teamMemberKey({ id: "vinny", name: "Vinny Rossi" })).toBe("vinny");
  });

  it("links a wall avatar to the member's first link, only when it goes somewhere", () => {
    const site = { label: "Website", href: "#site" };
    const mail = { label: "Email", href: "mailto:vinny@example.com", icon: "mail" };
    expect(teamWallLink([site, mail])).toBe(site);
    expect(teamWallLink(undefined)).toBeUndefined();
    expect(teamWallLink([])).toBeUndefined();
    // A first link with nowhere to go is no link, and a later one never stands in.
    expect(teamWallLink([{ label: "Profile" }, mail])).toBeUndefined();
  });

  it("asks the adapter what goes somewhere, such as a router link", () => {
    const router = { label: "Profile", to: "/people/vinny" };
    expect(teamWallLink([router], (link) => link.to != null)).toBe(router);
    expect(teamWallLink([router])).toBeUndefined();
  });
});

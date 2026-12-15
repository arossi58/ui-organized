import { describe, expect, it } from "vitest";
import {
  blockIntegrationsStyles,
  filterIntegrations,
  integrationMatches,
  integrationsColumns,
  integrationsResultsLabel,
  normalizeIntegrationText,
  resolveIntegrationsCategory,
} from "./integrations.js";
import * as core from "./index.js";
import type { BlockIntegrationCategoryData, BlockIntegrationItemData } from "./showcase.js";

const CATEGORIES: BlockIntegrationCategoryData[] = [
  { id: "chat", label: "Communication" },
  { id: "storage", label: "Files and storage" },
  { id: "dev", label: "Developer tools" },
];

const ITEMS: BlockIntegrationItemData[] = [
  { name: "Relay", description: "Post updates to a channel.", categories: ["chat"] },
  { name: "Vault", description: "Back up every export.", categories: ["storage"] },
  { name: "Pipeline", description: "Run a build on each change.", categories: ["dev", "chat"] },
  { name: "Café", description: "A plain one, with no category." },
];

const names = (items: { name: string }[]) => items.map((item) => item.name);

describe("blockIntegrationsStyles", () => {
  it("defaults to the grid, with the heading at the start", () => {
    expect(blockIntegrationsStyles()).toBe(
      "block-integrations block-integrations--grid block-integrations--align-start",
    );
  });

  it("names every variant and alignment", () => {
    expect(blockIntegrationsStyles({ variant: "cards", align: "center" })).toBe(
      "block-integrations block-integrations--cards block-integrations--align-center",
    );
  });

  it("is exported from the package with its helpers", () => {
    expect(core.blockIntegrationsStyles).toBe(blockIntegrationsStyles);
    expect(core.filterIntegrations).toBe(filterIntegrations);
    expect(core.integrationMatches).toBe(integrationMatches);
    expect(core.integrationsColumns).toBe(integrationsColumns);
    expect(core.integrationsResultsLabel).toBe(integrationsResultsLabel);
    expect(core.resolveIntegrationsCategory).toBe(resolveIntegrationsCategory);
  });
});

describe("integrationsColumns", () => {
  it("is four tiles across, or three cards", () => {
    expect(integrationsColumns(undefined)).toBe(4);
    expect(integrationsColumns("grid")).toBe(4);
    expect(integrationsColumns("cards")).toBe(3);
  });

  it("keeps the columns it is given", () => {
    expect(integrationsColumns("grid", 2)).toBe(2);
    expect(integrationsColumns("cards", 4)).toBe(4);
  });
});

describe("resolveIntegrationsCategory", () => {
  it("keeps a category the filter lists", () => {
    expect(resolveIntegrationsCategory(CATEGORIES, "storage")).toBe("storage");
  });

  it("is every category for null, unset, or an id the filter doesn't list", () => {
    expect(resolveIntegrationsCategory(CATEGORIES, null)).toBeNull();
    expect(resolveIntegrationsCategory(CATEGORIES, undefined)).toBeNull();
    expect(resolveIntegrationsCategory(CATEGORIES, "billing")).toBeNull();
    expect(resolveIntegrationsCategory([], "chat")).toBeNull();
  });
});

describe("filterIntegrations", () => {
  it("keeps everything with no category and no query", () => {
    expect(names(filterIntegrations(ITEMS, {}, CATEGORIES))).toEqual(names(ITEMS));
    expect(names(filterIntegrations(ITEMS, { category: null, query: "   " }, CATEGORIES))).toEqual(
      names(ITEMS),
    );
  });

  it("keeps the integrations in a category, in their own order", () => {
    expect(names(filterIntegrations(ITEMS, { category: "chat" }, CATEGORIES))).toEqual([
      "Relay",
      "Pipeline",
    ]);
    expect(names(filterIntegrations(ITEMS, { category: "storage" }, CATEGORIES))).toEqual([
      "Vault",
    ]);
    // A category no integration is in leaves nothing.
    expect(filterIntegrations(ITEMS, { category: "billing" }, CATEGORIES)).toEqual([]);
  });

  it("matches the query against the name and the description, ignoring case", () => {
    expect(names(filterIntegrations(ITEMS, { query: "VAULT" }, CATEGORIES))).toEqual(["Vault"]);
    expect(names(filterIntegrations(ITEMS, { query: "a build" }, CATEGORIES))).toEqual([
      "Pipeline",
    ]);
  });

  it("matches the query against the labels of an integration's categories", () => {
    expect(names(filterIntegrations(ITEMS, { query: "communication" }, CATEGORIES))).toEqual([
      "Relay",
      "Pipeline",
    ]);
    // Without the filter's list there are no labels to match.
    expect(filterIntegrations(ITEMS, { query: "communication" })).toEqual([]);
  });

  it("needs every word of the query, in any field and any order", () => {
    expect(names(filterIntegrations(ITEMS, { query: "developer change" }, CATEGORIES))).toEqual([
      "Pipeline",
    ]);
    expect(filterIntegrations(ITEMS, { query: "relay vault" }, CATEGORIES)).toEqual([]);
  });

  it("ignores accents and extra white space", () => {
    expect(names(filterIntegrations(ITEMS, { query: "  cafe  " }, CATEGORIES))).toEqual(["Café"]);
    expect(names(filterIntegrations(ITEMS, { query: "CAFÉ" }, CATEGORIES))).toEqual(["Café"]);
  });

  it("applies the category and the query together", () => {
    expect(
      names(filterIntegrations(ITEMS, { category: "chat", query: "build" }, CATEGORIES)),
    ).toEqual(["Pipeline"]);
    expect(filterIntegrations(ITEMS, { category: "storage", query: "build" }, CATEGORIES)).toEqual(
      [],
    );
  });

  it("returns the items it was given, so an adapter keeps its own fields", () => {
    const rich = ITEMS.map((item) => ({ ...item, logo: Symbol(item.name) }));
    const [first] = filterIntegrations(rich, { query: "relay" }, CATEGORIES);
    expect(first).toBe(rich[0]);
  });

  it("skips fields that aren't text", () => {
    expect(
      integrationMatches({ name: { type: "span" }, description: "Plain text" }, { query: "span" }),
    ).toBe(false);
    expect(
      integrationMatches({ name: { type: "span" }, description: "Plain text" }, { query: "plain" }),
    ).toBe(true);
  });
});

describe("normalizeIntegrationText", () => {
  it("lowers the case, drops accents and collapses white space", () => {
    expect(normalizeIntegrationText("  Über\tCafé  Crème ")).toBe("uber cafe creme");
  });
});

describe("integrationsResultsLabel", () => {
  it("puts the count in place of every {count}", () => {
    expect(integrationsResultsLabel("{count} results", 3)).toBe("3 results");
    expect(integrationsResultsLabel("{count} of {count}", 0)).toBe("0 of 0");
    expect(integrationsResultsLabel("Updated", 5)).toBe("Updated");
  });
});

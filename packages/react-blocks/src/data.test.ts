/**
 * blocks-core's data shapes are valid React props.
 *
 * Every port re-exports blocks-core's `BlockLinkData`, `BlockFeatureItemData`,
 * `BlockMetricItemData` and `BlockFooterColumnData`, and React widens their
 * text to `ReactNode`. So data written for any port has to be data React takes
 * too. The typed declarations below fail `tsc` (this package's `typecheck`)
 * the moment a shape stops being assignable to React's own type, and the
 * renders show the same values reach the page.
 */
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  BlockFeatureItemData,
  BlockFooterColumnData,
  BlockLinkData,
  BlockMetricItemData,
} from "@ui-organized/blocks-core";
import { registerIconSet, registerLibraryIcons, type StatProps } from "@ui-organized/react";
import { FeatureGrid, Footer, Metrics } from "./index.js";
import type { BlockLink, FeatureItem, FooterColumn, MetricItem } from "./index.js";

// An icon registered by name, as an app's icon-library import does, so the
// feature's `icon: string` has something to resolve to.
registerIconSet({ library: "lucide", outline: {}, svgProps: () => ({}) });
registerLibraryIcons("lucide", {
  check: (props: Record<string, unknown>) =>
    createElement("svg", { ...props, "data-icon": "check" }),
});

const LINK: BlockLinkData = { id: "docs", label: "Docs", href: "/docs", current: true };

const FEATURE: BlockFeatureItemData = {
  id: "totals",
  title: "Live totals",
  description: "Updated as they happen.",
  icon: "check",
  action: { label: "How totals work", href: "/totals" },
  span: { columns: 2, rows: 2 },
};

const METRIC: BlockMetricItemData = {
  id: "teams",
  label: "Teams on board",
  value: "12,400",
  delta: "+18%",
  trend: "up",
  sentiment: "positive",
  trendLabel: "Up",
  description: "since last year",
};

const COLUMN: BlockFooterColumnData = { id: "product", title: "Product", links: [LINK] };

// Each declaration compiles only while the blocks-core shape is assignable to
// React's type.
const link: BlockLink = LINK;
const feature: FeatureItem = FEATURE;
const metric: MetricItem = METRIC;
const column: FooterColumn = COLUMN;

describe("blocks-core data shapes", () => {
  it("spell trend and sentiment as Stat does", () => {
    // Both directions: a value Stat gains, or one blocks-core gains, fails here.
    expectTypeOf<NonNullable<BlockMetricItemData["trend"]>>().toEqualTypeOf<
      NonNullable<StatProps["trend"]>
    >();
    expectTypeOf<NonNullable<BlockMetricItemData["sentiment"]>>().toEqualTypeOf<
      NonNullable<StatProps["sentiment"]>
    >();
  });

  it("render as FeatureGrid items", () => {
    const html = renderToStaticMarkup(
      createElement(FeatureGrid, { title: "Features", variant: "bento", items: [feature] }),
    );
    expect(html).toContain("Live totals");
    expect(html).toContain('data-icon="check"');
    expect(html).toContain("block-feature--span-2");
    expect(html).toContain('href="/totals"');
  });

  it("render as Metrics items", () => {
    const html = renderToStaticMarkup(createElement(Metrics, { items: [metric] }));
    expect(html).toContain("12,400");
    expect(html).toContain("Up, ");
  });

  it("render as Footer columns and links", () => {
    const html = renderToStaticMarkup(
      createElement(Footer, { columns: [column], legalLinks: [link] }),
    );
    expect(html).toContain("Product");
    expect(html.match(/aria-current="page"/g)).toHaveLength(2);
  });
});

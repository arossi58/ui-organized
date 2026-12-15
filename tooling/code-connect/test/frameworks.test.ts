/**
 * Per-framework samples.
 *
 * Two things are being defended here. First, that the derived Svelte/Vue/Angular
 * samples are actually valid in those frameworks — the syntax differences are
 * small enough to be plausible and wrong. Second, that coverage is honest: a
 * component a framework does not export must resolve to nothing, because the
 * only alternative anyone reaches for is showing React's sample under another
 * framework's name.
 */
import { describe, it, expect } from "vitest";
import { jsxFromArgs } from "../src/ai-context.js";
import {
  DOC_FRAMEWORKS,
  FRAMEWORK_INFO,
  frameworkSample,
  frameworkSymbol,
  frameworkUsage,
  importStatement,
  isDocFramework,
  parseAngularInputAliases,
  parseAngularInputs,
  parseAngularSelectors,
  parseAngularSlots,
  parseBarrelExports,
  resolveTarget,
  slotNamesOf,
  slotsFromNames,
  surfaceFromSources,
  svelteSlotNames,
  textSlotNamesOf,
  unsupportedArgs,
  vueSlotNames,
  type FrameworkSurface,
  type FrameworkTarget,
} from "../src/frameworks.js";

const SVELTE: FrameworkSurface = { exports: ["Button", "Card", "CardHeader", "IconProvider"] };
const VUE: FrameworkSurface = { exports: ["Button", "Icon", "IconProvider"] };
const ANGULAR: FrameworkSurface = {
  exports: ["UioButton", "UioTag", "UioCard", "UioSkeleton"],
  selectors: {
    UioButton: { element: "button", attribute: "uioButton" },
    UioTag: { element: "span", attribute: "uioTag" },
    UioCard: { element: "div", attribute: "uioCard" },
  },
  inputs: {
    UioButton: ["intent", "size", "disabled", "items", "label", "class"],
    UioTag: ["size"],
    UioCard: [],
  },
};

function target(framework: FrameworkTarget["framework"], codeName: string): FrameworkTarget {
  const surface = framework === "angular" ? ANGULAR : framework === "vue" ? VUE : SVELTE;
  const resolved = resolveTarget(framework, codeName, surface);
  if (!resolved) throw new Error(`${codeName} is not in the ${framework} fixture`);
  return resolved;
}

describe("the framework set", () => {
  it("names a package and a language for every framework", () => {
    for (const framework of DOC_FRAMEWORKS) {
      expect(FRAMEWORK_INFO[framework].packageName).toMatch(/^@ui-organized\//);
      expect(FRAMEWORK_INFO[framework].language).toBeTruthy();
    }
  });

  it("rejects anything that isn't one", () => {
    expect(isDocFramework("svelte")).toBe(true);
    expect(isDocFramework("solid")).toBe(false);
    expect(isDocFramework(undefined)).toBe(false);
  });
});

describe("reading a package's public surface", () => {
  it("takes value exports and leaves type exports alone", () => {
    const barrel = `
      export { Button } from "./components/Button/index.js";
      export type { ButtonProps } from "./components/Button/index.js";
      export {
        Card, CardHeader, CardBody,
      } from "./components/Card/index.js";
      export { default as IconProvider } from "./context/IconProvider.svelte";
      export { UioTag, type TagVariant } from "./lib/tag/tag.js";
    `;
    expect(parseBarrelExports(barrel)).toEqual([
      "Button",
      "Card",
      "CardHeader",
      "CardBody",
      "IconProvider",
      "UioTag",
    ]);
    expect(parseBarrelExports(barrel)).not.toContain("ButtonProps");
    expect(parseBarrelExports(barrel)).not.toContain("TagVariant");
  });

  it("reads a directive's real inputs, alias included", () => {
    const source = `
      @Directive({ selector: "label[uioSwitch]" })
      export class UioSwitch {
        readonly checked = model(false);
        readonly label = input<string | undefined>(undefined);
        // Written \`aria-label\` in a template, not \`ariaLabel\`.
        readonly ariaLabel = input<string | undefined>(undefined, { alias: "aria-label" });
        protected readonly disabledInput = input(false, { alias: "disabled" });
      }

      @Directive({ selector: "[uioCardHeader]" })
      export class UioCardHeader {}
    `;
    expect(parseAngularInputs([source])).toEqual({
      UioSwitch: ["checked", "label", "aria-label", "disabled"],
      // Present and empty, not absent: a directive that takes no props is not
      // the same as one this parse never saw, and only the second means
      // "don't filter".
      UioCardHeader: [],
    });
  });

  it("reads the host element out of an Angular selector", () => {
    const source = `
      @Directive({
        selector: "button[uioButton], a[uioButton]",
        standalone: true,
      })
      export class UioButton {}

      @Directive({ selector: "[uioCard]", standalone: true })
      export class UioCard {}

      @Directive({ selector: "[uioCardHeader]", standalone: true })
      export class UioCardHeader {}
    `;
    expect(parseAngularSelectors([source])).toEqual({
      // The first alternative is the canonical form, `<button uioButton>`, and
      // every alternative is kept so a spec can say `<a uioButton>` works too.
      UioButton: { element: "button", attribute: "uioButton", elements: ["button", "a"] },
      // A bare attribute selector matches any element, so a sample has to pick
      // one — `div`, not a `<uio-card>` element that does not exist.
      UioCard: { element: "div", attribute: "uioCard" },
      UioCardHeader: { element: "div", attribute: "uioCardHeader" },
    });
  });

  it("puts a bare attribute directive on the element its own html example uses", () => {
    // `[uioSection]` takes any host, but a sample written as `<div uioSection>`
    // teaches the wrong element. The example fence is the author's choice; a
    // tag named in prose (`<footer uioSection>`) or a longer attribute that
    // starts the same way (`uioSectionInner`) is not.
    const source = `
      /**
       * React's \`render={<footer />}\` is \`<footer uioSection>\` here.
       *
       * \`\`\`html
       * <div uioSectionInner></div>
       * <section uioSection tone="subtle">
       *   <h2>Features</h2>
       * </section>
       * \`\`\`
       */
      @Component({ selector: "[uioSection]", standalone: true, template: "" })
      export class UioSection {}
    `;
    expect(parseAngularSelectors([source])).toEqual({
      UioSection: { element: "section", attribute: "uioSection" },
    });
  });

  it("reads a component that is its own element, and gives it no attribute", () => {
    // The overlays are written this way — they own the host that projects their
    // content. Rejecting the form made nine shipped, parity-tested components
    // read as "not available in Angular" on their own docs pages.
    const source = `
      @Component({ selector: "uio-dialog", standalone: true })
      export class UioDialog {}

      @Component({ selector: "uio-toast-region", standalone: true })
      export class UioToastRegion {}
    `;
    expect(parseAngularSelectors([source])).toEqual({
      UioDialog: { element: "uio-dialog" },
      UioToastRegion: { element: "uio-toast-region" },
    });
  });
});

describe("coverage", () => {
  it("matches an Angular export that differs only in the casing of an initialism", () => {
    // Angular's style guide capitalises an initialism as a word, so `QRCode` is
    // `UioQrCode`. Treating that as absent printed "not available in Angular"
    // over a component the parity gate compares against React on every run.
    const surface: FrameworkSurface = {
      exports: ["UioQrCode"],
      selectors: { UioQrCode: { element: "div", attribute: "uioQrCode" } },
    };
    expect(resolveTarget("angular", "QRCode", surface)?.symbol).toBe("UioQrCode");
  });

  it("follows the alias for a component Angular composes differently", () => {
    // `ToastProvider` has no Angular counterpart by design: the provider is a
    // root-injected service, and what a template writes is the region.
    const surface: FrameworkSurface = {
      exports: ["UioToaster", "UioToastRegion"],
      selectors: { UioToastRegion: { element: "uio-toast-region" } },
    };
    expect(resolveTarget("angular", "ToastProvider", surface)?.symbol).toBe("UioToastRegion");
  });

  it("still reports a class with no selector as unavailable", () => {
    // A service, a context or a token — something no template ever writes, so
    // there is no sample to generate for it.
    const surface: FrameworkSurface = { exports: ["UioToaster"], selectors: {} };
    expect(resolveTarget("angular", "Toaster", surface)).toBeUndefined();
  });

  it("prefixes Angular symbols and leaves the others alone", () => {
    expect(frameworkSymbol("angular", "Button")).toBe("UioButton");
    expect(frameworkSymbol("svelte", "Button")).toBe("Button");
    expect(frameworkSymbol("vue", "RadioGroup")).toBe("RadioGroup");
  });

  it("resolves a component the framework exports", () => {
    expect(resolveTarget("svelte", "Button", SVELTE)).toEqual({
      framework: "svelte",
      symbol: "Button",
    });
    expect(resolveTarget("angular", "Tag", ANGULAR)).toEqual({
      framework: "angular",
      symbol: "UioTag",
      selector: { element: "span", attribute: "uioTag" },
      inputs: ["size"],
    });
  });

  it("returns nothing for a component the framework does not ship", () => {
    // The whole point: no fallback to React, no nearest match. A caller that
    // gets `undefined` has to say so on the page.
    expect(resolveTarget("svelte", "Carousel", SVELTE)).toBeUndefined();
    expect(resolveTarget("vue", "Card", VUE)).toBeUndefined();
    expect(resolveTarget("angular", "Accordion", ANGULAR)).toBeUndefined();
  });

  it("returns nothing for an Angular export with no parsed selector", () => {
    // Exported but unparsed means we do not know which element it attaches to,
    // and a guessed `<div uioSkeleton>` on something that is really a `<span>`
    // is a sample that renders wrong with no error.
    expect(resolveTarget("angular", "Skeleton", ANGULAR)).toBeUndefined();
  });
});

describe("usage", () => {
  const args = { intent: "primary", size: "md", disabled: true, children: "Save" };
  const order = ["intent", "size", "disabled"];

  it("renders Svelte with a bare boolean and unquoted braces", () => {
    expect(frameworkUsage(target("svelte", "Button"), args, order)).toBe(
      '<Button intent="primary" size="md" disabled>Save</Button>',
    );
  });

  it("renders Vue with kebab-cased props and bound literals", () => {
    expect(frameworkUsage(target("vue", "Button"), args, order)).toBe(
      '<Button intent="primary" size="md" :disabled="true">Save</Button>',
    );
    expect(frameworkUsage(target("vue", "Button"), { iconPosition: "right" })).toBe(
      '<Button icon-position="right" />',
    );
  });

  it("puts the Angular directive on the caller's own element", () => {
    // Not `<uio-button>`: these are attribute directives, and a custom element
    // that does not exist renders as an unstyled unknown tag with no error.
    expect(frameworkUsage(target("angular", "Button"), args, order)).toBe(
      '<button uioButton intent="primary" size="md" [disabled]="true">Save</button>',
    );
  });

  it("never self-closes an Angular element", () => {
    // `<span uioTag />` is parsed as an unclosed `<span>` that swallows the rest
    // of the template.
    expect(frameworkUsage(target("angular", "Tag"), { size: "sm" })).toBe(
      '<span uioTag size="sm"></span>',
    );
    expect(frameworkUsage(target("angular", "Card"), {})).toBe("<div uioCard></div>");
  });

  it("spells Vue's IconProvider style prop icon-style", () => {
    // Vue reserves `style`: a `style="solid"` arrives as a parsed style object,
    // which is truthy, is not "solid", and renders outline icons silently.
    expect(frameworkUsage(target("vue", "IconProvider"), { style: "solid" })).toBe(
      '<IconProvider icon-style="solid" />',
    );
    // Every other framework keeps the React spelling.
    expect(frameworkUsage(target("svelte", "IconProvider"), { style: "solid" })).toBe(
      '<IconProvider style="solid" />',
    );
  });

  it("writes className as class outside React", () => {
    expect(frameworkUsage(target("svelte", "Button"), { className: "wide" })).toBe(
      '<Button class="wide" />',
    );
    expect(frameworkUsage(target("vue", "Button"), { className: "wide" })).toBe(
      '<Button class="wide" />',
    );
  });

  it("serializes object args as a template expression, not JSON", () => {
    // Single-quoted strings on purpose: the literal lands inside a
    // double-quoted attribute, where a JSON double quote would close it and
    // truncate the sample.
    const items = [{ value: "a", label: "A" }];
    expect(frameworkUsage(target("vue", "Button"), { items })).toBe(
      `<Button :items="[{ label: 'A', value: 'a' }]" />`,
    );
    expect(frameworkUsage(target("angular", "Button"), { items })).toBe(
      `<button uioButton [items]="[{ label: 'A', value: 'a' }]"></button>`,
    );
    expect(frameworkUsage(target("svelte", "Button"), { items })).toBe(
      `<Button items={[{ label: 'A', value: 'a' }]} />`,
    );
  });

  it("writes an arg that names its own source as that code, in every dialect", () => {
    // How a map's 100 KB of shapes is written: by the name it is imported as.
    const items = { type: "Topology", [Symbol.for("@ui-organized/code-source")]: "world" };
    expect(jsxFromArgs("Button", { items })).toBe("<Button items={world} />");
    expect(frameworkUsage(target("svelte", "Button"), { items })).toBe("<Button items={world} />");
    expect(frameworkUsage(target("vue", "Button"), { items })).toBe('<Button :items="world" />');
    expect(frameworkUsage(target("angular", "Button"), { items })).toBe(
      '<button uioButton [items]="world"></button>',
    );
  });

  it("marks unprintable children as a comment the dialect understands", () => {
    const node = { $$typeof: Symbol.for("react.element"), type: "div" };
    expect(frameworkUsage(target("svelte", "Card"), { children: node })).toBe(
      "<Card><!-- content --></Card>",
    );
    expect(frameworkUsage(target("angular", "Card"), { children: node })).toBe(
      "<div uioCard><!-- content --></div>",
    );
  });

  it("notes dropped handlers as a comment, not a JS line comment", () => {
    const usage = frameworkUsage(target("svelte", "Button"), {
      children: "Go",
      onclick: () => {},
    });
    expect(usage).toBe("<Button>Go</Button>\n<!-- + your own event handlers -->");
  });

  it("escapes a quote rather than closing the attribute early", () => {
    expect(frameworkUsage(target("vue", "Button"), { label: 'a "quoted" word' })).toBe(
      '<Button label="a &quot;quoted&quot; word" />',
    );
  });

  it("drops an arg the component has no input for", () => {
    // Angular\'s UioTag in this fixture only takes `size`. An `intent` attribute
    // on a real `<span>` is not an error, not a warning, and has no effect —
    // exactly the failure a reader would never catch.
    expect(frameworkUsage(target("angular", "Tag"), { intent: "primary", size: "sm" })).toBe(
      '<span uioTag size="sm"></span>',
    );
  });

  it("reports which args were dropped, so a caller can refuse to render", () => {
    expect(unsupportedArgs(target("angular", "Tag"), { intent: "primary", size: "sm" })).toEqual([
      "intent",
    ]);
    expect(unsupportedArgs(target("angular", "Button"), { intent: "primary" })).toEqual([]);
    // No inputs known for a framework means "do not filter", not "takes nothing".
    expect(unsupportedArgs(target("svelte", "Button"), { anything: 1 })).toEqual([]);
  });

  it("filters on the name the framework actually uses", () => {
    // `className` is `class` in the template, and that is the name the input
    // list carries.
    expect(unsupportedArgs(target("angular", "Button"), { className: "wide" })).toEqual([]);
  });

  it("agrees with jsxFromArgs for React", () => {
    // The switcher must not change what the React docs have always shown.
    const cases: Array<Record<string, unknown>> = [
      args,
      { className: "wide", children: 3 },
      { config: { b: 1, a: 2 } },
      { children: { $$typeof: Symbol.for("react.element"), type: "div" } },
      { onClick: () => {}, children: "Go" },
      {
        intent: "destructive-ghost",
        size: "lg",
        icon: "arrow-right",
        iconPosition: "right",
        children: "A reasonably long button label here",
      },
    ];
    for (const c of cases) {
      expect(frameworkUsage({ framework: "react", symbol: "Button" }, c, order)).toBe(
        jsxFromArgs("Button", c, order),
      );
    }
  });
});

describe("complete samples", () => {
  it("wraps Svelte in a script block", () => {
    expect(frameworkSample(target("svelte", "Button"), { children: "Save" })).toBe(
      [
        '<script lang="ts">',
        '  import { Button } from "@ui-organized/svelte";',
        "</script>",
        "",
        "<Button>Save</Button>",
      ].join("\n"),
    );
  });

  it("wraps Vue in script setup plus a template", () => {
    expect(frameworkSample(target("vue", "Button"), { children: "Save" })).toBe(
      [
        '<script setup lang="ts">',
        'import { Button } from "@ui-organized/vue";',
        "</script>",
        "",
        "<template>",
        "  <Button>Save</Button>",
        "</template>",
      ].join("\n"),
    );
  });

  it("imports a symbol from the package that exports it, not the library", () => {
    // The data table is its own package per framework. A surface is the union
    // of both barrels, so the import line has to follow the symbol.
    const surface: FrameworkSurface = {
      exports: ["Button", "DataTable"],
      packages: { DataTable: "@ui-organized/vue-table" },
    };
    const table = resolveTarget("vue", "DataTable", surface)!;
    expect(frameworkSample(table, {})).toContain(
      'import { DataTable } from "@ui-organized/vue-table";',
    );
    const button = resolveTarget("vue", "Button", surface)!;
    expect(frameworkSample(button, {})).toContain('import { Button } from "@ui-organized/vue";');
  });

  it("wraps Angular in a standalone component that imports the directive", () => {
    // Without the `imports` array the directive silently does nothing — the
    // element renders, unstyled, and nothing reports a problem.
    const sample = frameworkSample(target("angular", "Button"), { children: "Save" });
    expect(sample).toContain('import { Component } from "@angular/core";');
    expect(sample).toContain('import { UioButton } from "@ui-organized/angular";');
    expect(sample).toContain("imports: [UioButton],");
    expect(sample).toContain("<button uioButton>Save</button>");
  });

  it("lets React keep the manifest's own import line", () => {
    const sample = frameworkSample(
      { framework: "react", symbol: "Button" },
      { children: "Save" },
      [],
      { importStatement: "import { Button } from '@ui-organized/react';" },
    );
    expect(sample).toBe("import { Button } from '@ui-organized/react';\n\n<Button>Save</Button>");
  });

  it("builds an import line per framework", () => {
    expect(importStatement("svelte", ["Button"])).toBe(
      'import { Button } from "@ui-organized/svelte";',
    );
    expect(importStatement("angular", ["UioCard", "UioCardHeader"])).toBe(
      'import { UioCard, UioCardHeader } from "@ui-organized/angular";',
    );
  });
});

// ─── Slots ───────────────────────────────────────────────────────────────────

/** What a story holds for `actions={<Button />}`. */
const NODE = { $$typeof: Symbol.for("react.element"), type: "button" };

const CTA_ARGS = { title: "Start building today", actions: NODE };

describe("reading each framework's slots", () => {
  it("takes Svelte's Snippet props, alone or in a union, and nothing else", () => {
    expect(
      svelteSlotNames([
        { name: "actions", type: "Snippet" },
        { name: "label", type: "string | Snippet" },
        { name: "title", type: "string" },
        // Its content depends on the props it is handed, which a placeholder can't use.
        { name: "trigger", type: "Snippet<[DialogPropsFn]>" },
      ]),
    ).toEqual(["actions", "label"]);
    expect(svelteSlotNames([{ name: "orientation", type: "string" }])).toEqual([]);
  });

  it("reads Vue's from the template's slot tags", () => {
    const hero = `
      <script setup lang="ts">
      // An example in a comment is not a slot: <slot name="ghost" />
      defineSlots<{ actions?: () => unknown }>();
      </script>
      <template>
        <!-- <slot name="commented" /> -->
        <slot name="start-addon" />
        <div><slot name="actions"></slot></div>
        <slot />
        <slot v-if="open" />
        <slot name="item-media" :item="item" :index="index" />
      </template>`;
    expect(vueSlotNames(hero)).toEqual(["start-addon", "actions", "default"]);
    expect(vueSlotNames("<template><hr /></template>")).toEqual([]);
  });

  it("files each library's recorded names under React's prop names", () => {
    const vue = slotNamesOf({
      components: [
        { codeName: "Hero", slots: ["start-addon", "actions", "default"] },
        { codeName: "Divider" },
      ],
    });
    expect(vue).toEqual({ Hero: ["start-addon", "actions", "default"] });
    expect(slotsFromNames("vue", vue)).toEqual({
      Hero: {
        startAddon: { name: "start-addon" },
        actions: { name: "actions" },
        children: { name: "default" },
      },
    });
    // A Svelte snippet prop already has React's name.
    expect(slotsFromNames("svelte", { CallToAction: ["actions", "children"] })).toEqual({
      CallToAction: { actions: { name: "actions" }, children: { name: "children" } },
    });
  });

  it("finds Angular's markers that the host itself projects", () => {
    const source = `
      @Directive({ selector: "[uioHeroActions]", standalone: true })
      export class UioHeroActions {}
      @Directive({ selector: "[uioHeroContent]", standalone: true })
      export class UioHeroContent {}
      @Directive({ selector: "ng-template[uioHeroAside]", standalone: true })
      export class UioHeroAside {}
      @Directive({ selector: "ng-template[uioHeroItemMedia]", standalone: true })
      export class UioHeroItemMedia {}
      @Directive({ selector: "[uioHeroTitle]", standalone: true })
      export class UioHeroTitle {}
      @Component({
        selector: "[uioHero]",
        template: \`
          <div><ng-content select="[uioHeroActions]" /></div>
          <div><ng-content select="[uioHeroContent]" /></div>
          <div uioHeroTitle></div>
        \`,
      })
      export class UioHero {
        protected readonly aside = contentChild(UioHeroAside, { read: TemplateRef });
        protected readonly itemMedia = contentChild(UioHeroItemMedia);
      }
    `;
    const selectors = parseAngularSelectors([source]);
    expect(parseAngularSlots([source], selectors)).toEqual({
      UioHero: {
        actions: { name: "actions", marker: "UioHeroActions" },
        // `Uio<Host>Content` carries what React passes as children.
        children: { name: "children", marker: "UioHeroContent" },
        aside: { name: "aside", marker: "UioHeroAside" },
        // `UioHeroItemMedia` is handed each item, so a single node can't fill it,
        // and `UioHeroTitle` is named like a marker but never projected: a part.
      },
    });
  });
});

describe("a node arg that fills a slot", () => {
  const SVELTE_SLOTS: FrameworkSurface = {
    exports: ["CallToAction", "Hero"],
    slots: {
      CallToAction: { actions: { name: "actions" } },
      Hero: { actions: { name: "actions" }, children: { name: "children" } },
    },
  };
  const VUE_SLOTS: FrameworkSurface = {
    exports: ["CallToAction", "Hero", "Input"],
    slots: {
      CallToAction: { actions: { name: "actions" } },
      Hero: { actions: { name: "actions" }, children: { name: "default" } },
      Input: { startAddon: { name: "start-addon" } },
    },
  };
  const ANGULAR_SLOTS: FrameworkSurface = {
    exports: [
      "UioCallToAction",
      "UioCallToActionActions",
      "UioHero",
      "UioHeroActions",
      "UioHeroContent",
      "UioHeroMedia",
      "UioAppShell",
      "UioAppShellSidebar",
      "UioFooter",
    ],
    packages: {
      UioCallToAction: "@ui-organized/angular-blocks",
      UioCallToActionActions: "@ui-organized/angular-blocks",
    },
    selectors: {
      UioCallToAction: { element: "section", attribute: "uioCallToAction" },
      UioCallToActionActions: { element: "div", attribute: "uioCallToActionActions" },
      UioHero: { element: "section", attribute: "uioHero" },
      UioHeroActions: { element: "div", attribute: "uioHeroActions" },
      UioHeroContent: { element: "div", attribute: "uioHeroContent" },
      UioHeroMedia: { element: "img", attribute: "uioHeroMedia" },
      UioAppShell: { element: "div", attribute: "uioAppShell" },
      UioAppShellSidebar: { element: "ng-template", attribute: "uioAppShellSidebar" },
      UioFooter: { element: "footer", attribute: "uioFooter" },
    },
    inputs: {
      UioCallToAction: ["title"],
      UioHero: ["title"],
      UioAppShell: [],
      UioFooter: ["tagline"],
    },
    slots: {
      UioCallToAction: { actions: { name: "actions", marker: "UioCallToActionActions" } },
      UioHero: {
        actions: { name: "actions", marker: "UioHeroActions" },
        children: { name: "children", marker: "UioHeroContent" },
        media: { name: "media", marker: "UioHeroMedia" },
      },
      UioAppShell: { sidebar: { name: "sidebar", marker: "UioAppShellSidebar" } },
    },
  };
  const slotted = (framework: "svelte" | "vue" | "angular", codeName: string): FrameworkTarget => {
    const surface = { svelte: SVELTE_SLOTS, vue: VUE_SLOTS, angular: ANGULAR_SLOTS }[framework];
    return resolveTarget(framework, codeName, surface)!;
  };

  describe("in Svelte", () => {
    it("becomes a snippet named for the prop", () => {
      expect(
        frameworkUsage(slotted("svelte", "CallToAction"), CTA_ARGS, ["actions", "title"]),
      ).toBe(
        [
          "<CallToAction",
          '  title="Start building today"',
          ">",
          "  {#snippet actions()}<!-- content -->{/snippet}",
          "</CallToAction>",
        ].join("\n"),
      );
    });

    it("leaves the default slot as plain content beside it", () => {
      expect(
        frameworkUsage(slotted("svelte", "Hero"), { title: "Hi", actions: NODE, children: NODE }),
      ).toBe(
        [
          "<Hero",
          '  title="Hi"',
          ">",
          "  {#snippet actions()}<!-- content -->{/snippet}",
          "  <!-- content -->",
          "</Hero>",
        ].join("\n"),
      );
    });

    it("stays a prop where the component has no snippet of that name", () => {
      // Hero has no `form` snippet: nothing to move it into, so it is what it was.
      expect(frameworkUsage(slotted("svelte", "Hero"), { form: NODE })).toBe(
        "<Hero form={'/* content */'} />",
      );
    });
  });

  describe("in Vue", () => {
    it("becomes a named template inside the component", () => {
      expect(frameworkUsage(slotted("vue", "CallToAction"), CTA_ARGS, ["actions", "title"])).toBe(
        [
          "<CallToAction",
          '  title="Start building today"',
          ">",
          "  <template #actions><!-- content --></template>",
          "</CallToAction>",
        ].join("\n"),
      );
    });

    it("uses the slot's own name, which Vue writes kebab-cased", () => {
      expect(frameworkUsage(slotted("vue", "Input"), { startAddon: NODE })).toBe(
        "<Input><template #start-addon><!-- content --></template></Input>",
      );
    });

    it("leaves the default slot as plain content beside it", () => {
      expect(frameworkUsage(slotted("vue", "Hero"), { actions: NODE, children: "Proof" })).toBe(
        ["<Hero>", "  <template #actions><!-- content --></template>", "  Proof", "</Hero>"].join(
          "\n",
        ),
      );
    });

    it("stays a bound prop where the component has no slot of that name", () => {
      expect(frameworkUsage(slotted("vue", "Hero"), { form: NODE })).toBe(
        `<Hero :form="'/* content */'" />`,
      );
    });
  });

  describe("in Angular", () => {
    it("goes in an element carrying the slot's marker", () => {
      expect(
        frameworkUsage(slotted("angular", "CallToAction"), CTA_ARGS, ["actions", "title"]),
      ).toBe(
        [
          "<section",
          "  uioCallToAction",
          '  title="Start building today"',
          ">",
          "  <div uioCallToActionActions><!-- content --></div>",
          "</section>",
        ].join("\n"),
      );
      expect(unsupportedArgs(slotted("angular", "CallToAction"), CTA_ARGS)).toEqual([]);
    });

    it("imports the marker beside the host, from the host's package", () => {
      const sample = frameworkSample(slotted("angular", "CallToAction"), CTA_ARGS);
      expect(sample).toContain(
        'import { UioCallToAction, UioCallToActionActions } from "@ui-organized/angular-blocks";',
      );
      expect(sample).toContain("imports: [UioCallToAction, UioCallToActionActions],");
    });

    it("puts the default slot in the host's Content marker, text or node", () => {
      // A block projects only what its marker carries; loose content never renders.
      expect(frameworkUsage(slotted("angular", "Hero"), { children: NODE })).toBe(
        "<section uioHero><div uioHeroContent><!-- content --></div></section>",
      );
      expect(frameworkUsage(slotted("angular", "Hero"), { children: "Proof" })).toBe(
        "<section uioHero><div uioHeroContent>Proof</div></section>",
      );
      expect(frameworkSample(slotted("angular", "Hero"), { children: "Proof" })).toContain(
        "imports: [UioHero, UioHeroContent],",
      );
    });

    it("leaves the default slot loose on a host with no Content marker", () => {
      expect(frameworkUsage(slotted("angular", "CallToAction"), { children: NODE })).toBe(
        "<section uioCallToAction><!-- content --></section>",
      );
    });

    it("wraps a marker documented on a void element in a div, and keeps ng-template", () => {
      // `<img uioHeroMedia>` is the caller's own image; the sample has none.
      expect(frameworkUsage(slotted("angular", "Hero"), { media: NODE })).toBe(
        "<section uioHero><div uioHeroMedia><!-- content --></div></section>",
      );
      expect(frameworkUsage(slotted("angular", "AppShell"), { sidebar: NODE })).toBe(
        [
          "<div",
          "  uioAppShell",
          ">",
          "  <ng-template uioAppShellSidebar><!-- content --></ng-template>",
          "</div>",
        ].join("\n"),
      );
    });

    it("is still unsupported where there is no marker", () => {
      // UioFooter has no `brand` marker in this fixture, so the docs say so.
      expect(unsupportedArgs(slotted("angular", "Footer"), { brand: NODE, tagline: "Hi" })).toEqual(
        ["brand"],
      );
      expect(frameworkUsage(slotted("angular", "Footer"), { brand: NODE, tagline: "Hi" })).toBe(
        '<footer uioFooter tagline="Hi"></footer>',
      );
    });

    it("puts text in a slot where the component has no input of that name", () => {
      // AppShell takes `sidebar` only as a template, so the text is its content.
      expect(unsupportedArgs(slotted("angular", "AppShell"), { sidebar: "Menu" })).toEqual([]);
      expect(frameworkUsage(slotted("angular", "AppShell"), { sidebar: "Menu" })).toBe(
        "<div uioAppShell><ng-template uioAppShellSidebar>Menu</ng-template></div>",
      );
      // Hero has a `title` input, so its text stays a prop.
      expect(frameworkUsage(slotted("angular", "Hero"), { title: "Hi" })).toBe(
        '<section uioHero title="Hi"></section>',
      );
    });

    it("drops a slot whose marker the package doesn't export", () => {
      const surface: FrameworkSurface = {
        ...ANGULAR_SLOTS,
        exports: ANGULAR_SLOTS.exports.filter((name) => name !== "UioCallToActionActions"),
      };
      const target = resolveTarget("angular", "CallToAction", surface)!;
      expect(unsupportedArgs(target, CTA_ARGS)).toEqual(["actions"]);
    });
  });

  it("keeps text a prop, even under a slot's name", () => {
    // Only a node fills a slot: `title="Pricing"` is text.
    expect(frameworkUsage(slotted("svelte", "CallToAction"), { actions: "Buy" })).toBe(
      '<CallToAction actions="Buy" />',
    );
  });

  it("treats a list of elements as content too", () => {
    expect(frameworkUsage(slotted("vue", "CallToAction"), { actions: [NODE, NODE] })).toBe(
      "<CallToAction><template #actions><!-- content --></template></CallToAction>",
    );
  });

  it("never changes React's sample", () => {
    expect(frameworkUsage({ framework: "react", symbol: "CallToAction" }, CTA_ARGS)).toBe(
      jsxFromArgs("CallToAction", CTA_ARGS),
    );
  });
});

describe("an Angular input aliased to another name", () => {
  const SOURCE = `
@Directive({ selector: "[uioTooltip]" })
export class UioTooltip {
  readonly content = input<string | undefined>(undefined, { alias: "uioTooltip" });
  readonly side = input("top");
}
@Component({ selector: "button[uioPlain]" })
export class UioPlain {
  readonly labelText = input("", { alias: "aria-label" });
}
`;
  const surface = surfaceFromSources("angular", {
    barrels: ['export { UioTooltip } from "./tooltip";', 'export { UioPlain } from "./plain";'],
    angularSources: [SOURCE],
  });

  it("reads the field name and the alias", () => {
    expect(parseAngularInputAliases([SOURCE])).toEqual({
      UioTooltip: { content: "uioTooltip" },
      UioPlain: { labelText: "aria-label" },
    });
  });

  it("puts a value aliased to the directive's attribute on that attribute", () => {
    const target = resolveTarget("angular", "Tooltip", surface)!;
    const args = { content: "Copy to clipboard", side: "bottom" };
    expect(unsupportedArgs(target, args)).toEqual([]);
    const markup = frameworkUsage(target, args);
    expect(markup).toContain('uioTooltip="Copy to clipboard"');
    expect(markup.match(/uioTooltip/g)).toHaveLength(1);
    expect(markup).toContain('side="bottom"');
  });

  it("writes any other alias as an attribute of its own", () => {
    const target = resolveTarget("angular", "Plain", surface)!;
    expect(frameworkUsage(target, { labelText: "Close" })).toBe(
      '<button uioPlain aria-label="Close"></button>',
    );
  });
});

describe("an Angular host's own attributes", () => {
  const surface: FrameworkSurface = {
    exports: ["UioTagGroup", "UioTag"],
    selectors: {
      UioTagGroup: { element: "a", attribute: "uioTagGroup" },
      UioTag: { element: "span", attribute: "uioTag" },
    },
    inputs: { UioTagGroup: ["tag"], UioTag: ["label"] },
  };

  it("passes an anchor's href, which the directive's host takes natively", () => {
    const target = resolveTarget("angular", "TagGroup", surface)!;
    const args = { tag: "New", href: "/changelog", children: "Dark mode" };
    expect(unsupportedArgs(target, args)).toEqual([]);
    expect(frameworkUsage(target, args)).toContain('href="/changelog"');
  });

  it("still names an attribute the host element doesn't take", () => {
    const target = resolveTarget("angular", "Tag", surface)!;
    expect(unsupportedArgs(target, { label: "Hi", href: "/x" })).toEqual(["href"]);
  });
});

// ─── Text in a slot-only prop ────────────────────────────────────────────────

describe("text for content a component takes only in a slot", () => {
  const SVELTE_SCAN = {
    components: [
      {
        codeName: "KanbanBoard",
        slots: ["actions", "emptyColumn"],
        props: [
          { name: "actions", type: "Snippet" },
          { name: "emptyColumn", type: "Snippet" },
          { name: "columns", type: "KanbanBoardColumn[]" },
        ],
      },
      {
        codeName: "BarChart",
        slots: ["description"],
        props: [{ name: "description", type: "string | Snippet" }],
      },
      {
        codeName: "Range",
        slots: ["startLabel"],
        props: [{ name: "startLabel", type: "string | number | Snippet" }],
      },
    ],
  };
  const VUE_SCAN = {
    components: [
      {
        codeName: "KanbanBoard",
        slots: ["actions", "empty-column"],
        props: [{ name: "columns", type: "KanbanBoardColumn[]" }],
      },
      {
        codeName: "Input",
        slots: ["start-addon"],
        props: [{ name: "startAddon", type: "string" }],
      },
      {
        codeName: "CallToAction",
        slots: ["actions", "default"],
        props: [{ name: "title", type: "string" }],
      },
    ],
  };
  const surface = (framework: "svelte" | "vue") => {
    const scan = framework === "svelte" ? SVELTE_SCAN : VUE_SCAN;
    return surfaceFromSources(framework, {
      barrels: [`export { KanbanBoard, BarChart, Range, Input, CallToAction } from "./x";`],
      slotNames: slotNamesOf(scan),
      textSlotNames: textSlotNamesOf(framework, scan),
    });
  };
  const usage = (framework: "svelte" | "vue", codeName: string, args: Record<string, unknown>) =>
    frameworkUsage(resolveTarget(framework, codeName, surface(framework))!, args);

  it("reads which slots also have a prop that takes text", () => {
    expect(textSlotNamesOf("svelte", SVELTE_SCAN)).toEqual({
      KanbanBoard: [],
      BarChart: ["description"],
      Range: ["startLabel"],
    });
    expect(textSlotNamesOf("vue", VUE_SCAN)).toEqual({
      KanbanBoard: [],
      Input: ["start-addon"],
      CallToAction: [],
    });
    // A scan without props says nothing, so nothing is marked.
    expect(
      textSlotNamesOf("vue", { components: [{ codeName: "Hero", slots: ["actions"] }] }),
    ).toEqual({});
    expect(slotsFromNames("vue", { Hero: ["actions"] }, {})).toEqual({
      Hero: { actions: { name: "actions" } },
    });
  });

  it("goes in a Svelte snippet, not an attribute", () => {
    expect(usage("svelte", "KanbanBoard", { emptyColumn: "No cards" })).toBe(
      "<KanbanBoard>{#snippet emptyColumn()}No cards{/snippet}</KanbanBoard>",
    );
  });

  it("goes in a Vue template, not an attribute", () => {
    expect(usage("vue", "KanbanBoard", { emptyColumn: "No cards" })).toBe(
      "<KanbanBoard><template #empty-column>No cards</template></KanbanBoard>",
    );
    expect(usage("vue", "CallToAction", { title: "Hi", actions: "Get started" })).toBe(
      [
        "<CallToAction",
        '  title="Hi"',
        ">",
        "  <template #actions>Get started</template>",
        "</CallToAction>",
      ].join("\n"),
    );
  });

  it("stays a prop where a prop of that name takes text", () => {
    expect(usage("svelte", "BarChart", { description: "Revenue" })).toBe(
      '<BarChart description="Revenue" />',
    );
    expect(usage("svelte", "Range", { startLabel: "Low" })).toBe('<Range startLabel="Low" />');
    expect(usage("vue", "Input", { startAddon: "$" })).toBe('<Input start-addon="$" />');
  });

  it("is not reported as a prop the component lacks", () => {
    const target = resolveTarget("svelte", "KanbanBoard", surface("svelte"))!;
    expect(unsupportedArgs(target, { emptyColumn: "No cards" })).toEqual([]);
  });
});

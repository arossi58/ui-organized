/**
 * Foundations → Right-to-left.
 *
 * How to run the libraries in a right-to-left language, and what follows the
 * direction once you do. The setup snippet switches with the framework picker,
 * because each library reaches the direction its own way: React, Svelte and Vue
 * through a `DirectionProvider` over Ark's locale, Angular through the CDK's
 * `Directionality`.
 */
import { Link } from "react-router-dom";
import { type DocFramework } from "@ui-organized/code-connect/browser";
import { CodeBlock, DocsPageHeader, DocsProse, DocsSection } from "../components";
import { FrameworkSwitcher, useDocsFramework } from "../frameworks";

const HTML = `<html lang="ar" dir="rtl">`;

const SETUP: Record<DocFramework, { code: string; language: string; title: string }> = {
  react: {
    title: "main.tsx",
    language: "tsx",
    code: `import { DirectionProvider } from "@ui-organized/react";

createRoot(document.getElementById("root")!).render(
  <DirectionProvider dir="rtl">
    <App />
  </DirectionProvider>,
);`,
  },
  svelte: {
    title: "App.svelte",
    language: "svelte",
    code: `<script lang="ts">
  import { DirectionProvider } from "@ui-organized/svelte";
  import Routes from "./Routes.svelte";
</script>

<DirectionProvider dir="rtl">
  <Routes />
</DirectionProvider>`,
  },
  vue: {
    title: "App.vue",
    language: "vue",
    code: `<script setup lang="ts">
import { DirectionProvider } from "@ui-organized/vue";
</script>

<template>
  <DirectionProvider dir="rtl">
    <RouterView />
  </DirectionProvider>
</template>`,
  },
  angular: {
    title: "main.ts",
    language: "ts",
    code: `import { bootstrapApplication } from "@angular/platform-browser";
import { provideDirection } from "@ui-organized/angular";

// Only needed when the app decides the direction in code: the CDK already
// reads <html dir="rtl">, and so do the components.
bootstrapApplication(App, {
  providers: [provideDirection("rtl")],
});`,
  },
};

const READ: Record<DocFramework, string> = {
  react: `import { useDirection } from "@ui-organized/react";

const dir = useDirection(); // "ltr" | "rtl"`,
  svelte: `import { useDirection } from "@ui-organized/svelte";

const dir = useDirection(); // an accessor: dir() is "ltr" | "rtl"`,
  vue: `import { useDirection } from "@ui-organized/vue";

const dir = useDirection(); // a ComputedRef: dir.value is "ltr" | "rtl"`,
  angular: `import { injectDirection } from "@ui-organized/angular";

readonly dir = injectDirection(); // a Signal: this.dir() is "ltr" | "rtl"`,
};

const SHEET = `<Sheet>
  <SheetTrigger>Filters</SheetTrigger>
  {/* "start" is the left edge in English and the right edge in Arabic. */}
  <SheetContent side="start">…</SheetContent>
</Sheet>`;

const LOGICAL = `/* Follows the direction */
.toolbar__icon {
  margin-inline-end: var(--spacing-space-02);
  text-align: start;
}

/* Stays on the left in every language */
.toolbar__icon {
  margin-right: var(--spacing-space-02);
  text-align: left;
}`;

const SIGN = `/* A glyph of your own that points along the line */
.toolbar__next {
  transform: scaleX(var(--direction-sign, 1));
}

/* A shadow that falls toward the end edge */
.toolbar {
  box-shadow: calc(2px * var(--direction-sign, 1)) 0 4px rgb(0 0 0 / 0.15);
}`;

const STYLELINT = `// stylelint.config.mjs
export default {
  rules: {
    "property-disallowed-list": [
      /^(margin|padding)-(left|right)$/,
      /^border-(left|right)(-|$)/,
      /^border-(top|bottom)-(left|right)-radius$/,
      "left",
      "right",
      "float",
      "clear",
    ],
    "declaration-property-value-disallowed-list": {
      "text-align": ["left", "right"],
    },
    "selector-pseudo-class-disallowed-list": ["dir"],
  },
};`;

const VITE_TARGET = `// vite.config.ts, for @ui-organized 6.4 and earlier
export default defineConfig({
  build: {
    cssTarget: ["chrome120", "safari16.4", "firefox121"],
  },
});`;

export function FoundationsDirectionPage() {
  const { framework } = useDocsFramework();
  const setup = SETUP[framework];
  const isAngular = framework === "angular";
  return (
    <>
      <DocsPageHeader
        title="Right-to-left"
        lede={
          <>
            Every component lays itself out from the reading direction. Set <code>dir="rtl"</code>{" "}
            on the page, tell the library, and layout, glyphs and arrow keys all turn round.
          </>
        }
      />

      <DocsProse>
        <DocsSection title="Set it up">
          <p>
            Put the direction on <code>&lt;html&gt;</code>. That is what the stylesheets read, and
            what the browser uses for text:
          </p>
          <CodeBlock code={HTML} language="html" title="index.html" />
          <p>
            The stylesheets follow the nearest <code>dir</code> attribute, so one part of a page can
            set its own: a <code>&lt;div dir=&quot;ltr&quot;&gt;</code> inside an Arabic page reads
            left to right. Under <code>dir=&quot;auto&quot;</code>, glyphs, slides and shadows take
            the parent&apos;s direction, not one guessed from the text.
          </p>
          <FrameworkSwitcher label="Framework" />
          {isAngular ? (
            <p>
              Angular reads the same attribute through the CDK&apos;s <code>Directionality</code>,
              so nothing else is needed. When the app picks the direction in code instead, provide
              it at bootstrap. Pass a signal to switch it at runtime, and update{" "}
              <code>&lt;html dir&gt;</code> to match.
            </p>
          ) : (
            <p>
              Then wrap the app in <code>DirectionProvider</code>. The components run on Ark UI,
              which takes direction from its locale rather than from the page, so the provider is
              what turns their keyboard handling and positioning round. It renders no element of its
              own.
            </p>
          )}
          <CodeBlock {...setup} />
          {!isAngular && (
            <p>
              A locale already written right to left, such as <code>ar</code> or <code>he</code> in
              Ark&apos;s <code>LocaleProvider</code>, is right to left without the provider. The
              provider is for an app whose direction and locale are set separately. Dates and
              numbers keep formatting in the locale you gave.
            </p>
          )}
          <p>To read the direction in your own components:</p>
          <CodeBlock code={READ[framework]} language="ts" />
        </DocsSection>

        <DocsSection title="What turns round">
          <ul>
            <li>
              <strong>Layout.</strong> Padding, borders, icons in inputs, the sidebar, a
              dialog&apos;s close button and the table&apos;s pinned columns are all written in
              logical CSS, so they move to the other side on their own.
            </li>
            <li>
              <strong>Glyphs that point along the line.</strong> Chevrons, undo and list flip,
              because &quot;next&quot; points the way the line reads. Play, download and clock
              glyphs don&apos;t.
            </li>
            <li>
              <strong>Arrow keys.</strong> In tabs, sliders, carousels, menus, the calendar, the
              tree view and the data table, ArrowLeft moves forward. Up and down, Home and End
              don&apos;t change.
            </li>
            <li>
              <strong>Motion.</strong> Sheets slide in from the side they open on, and the skeleton
              shimmer, indeterminate progress and marquee run the other way.
            </li>
            <li>
              <strong>Popovers.</strong> <code>side=&quot;left&quot;</code> and{" "}
              <code>side=&quot;right&quot;</code> stay physical. An <code>align</code> of{" "}
              <code>start</code> lines a popup up with its trigger&apos;s right edge.
            </li>
          </ul>
        </DocsSection>

        <DocsSection title="Sheets: start and end">
          <p>
            <Link to="/docs/sheet">Sheet</Link> takes <code>side=&quot;start&quot;</code> and{" "}
            <code>&quot;end&quot;</code>, which follow the direction. <code>end</code> is the
            default. Use <code>&quot;left&quot;</code> or <code>&quot;right&quot;</code> only for a
            panel that belongs to that edge whatever the language.
          </p>
          <CodeBlock code={SHEET} language="tsx" />
        </DocsSection>

        <DocsSection title="Writing your own CSS">
          <p>
            Styles around the components should be logical too, or they will stay put while
            everything else moves:
          </p>
          <CodeBlock code={LOGICAL} language="css" />
          <p>
            For what a logical property can&apos;t turn round, such as a transform, a
            gradient&apos;s angle or a shadow&apos;s offset, multiply by{" "}
            <code>--direction-sign</code>. It is 1, or -1 under <code>dir=&quot;rtl&quot;</code>,
            set from the nearest <code>dir</code> attribute by the library&apos;s base stylesheet:
          </p>
          <CodeBlock code={SIGN} language="css" />
          <p>
            Avoid <code>:dir(rtl)</code>. Vite 8 minifies CSS with Lightning CSS, which rewrites it
            for older browsers into a list of languages, so the rule follows the page&apos;s{" "}
            <code>lang</code> instead of its direction.
          </p>
          <p>
            The library&apos;s own stylesheets are linted for all of this, and a physical side or a{" "}
            <code>:dir()</code> fails the build. The same Stylelint rules work in an app:
          </p>
          <CodeBlock code={STYLELINT} language="js" />
        </DocsSection>

        <DocsSection title="Vite 8 and version 6.4">
          <p>
            Up to version 6.4 the library&apos;s stylesheets used <code>:dir(rtl)</code> themselves,
            so in a Vite 8 build their mirrored glyphs, slides and shadows followed the page&apos;s
            language: a page with <code>dir=&quot;rtl&quot;</code> but no right-to-left{" "}
            <code>lang</code> stayed unmirrored, and one with{" "}
            <code>dir=&quot;ltr&quot; lang=&quot;ar&quot;</code> mirrored. Later versions read{" "}
            <code>dir</code> instead. On 6.4 or earlier, raise Vite&apos;s CSS target so{" "}
            <code>:dir()</code> stays as written:
          </p>
          <CodeBlock code={VITE_TARGET} language="ts" />
        </DocsSection>

        <DocsSection title="In Figma">
          <p>
            The Figma library is drawn left to right only. Right-to-left is a code behaviour, and
            the components mirror on their own.
          </p>
        </DocsSection>
      </DocsProse>
    </>
  );
}

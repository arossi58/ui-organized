import "@angular/compiler";
import { ErrorHandler, provideZonelessChangeDetection } from "@angular/core";
import { bootstrapApplication, provideClientHydration } from "@angular/platform-browser";
import { provideServerRendering, renderApplication } from "@angular/platform-server";
import { createElement } from "react";
import { renderToString as renderReact } from "react-dom/server";
import type { Component as SvelteComponent } from "svelte";
import { render as renderSvelte } from "svelte/server";
import { createSSRApp } from "vue";
import { renderToString as renderVue, type SSRContext } from "vue/server-renderer";
import { DirectionProvider as ReactDirectionProvider } from "@ui-organized/react";
import { PARITY_PROPS } from "../fixtures/angular/parity-props.js";
import { angularFixtureFor } from "../fixtures/angular/index.js";
import RtlFixture from "../fixtures/RtlFixture.svelte";
import { specFor } from "../specs.js";
import type { Framework, HydrationCase } from "./shared.js";
import { vueRoot } from "./vue-root.js";

/** A fixture whose props the harness only knows as a record. */
type AnySvelte = SvelteComponent<Record<string, unknown>>;

/**
 * The server half of the hydration harness: one scenario rendered by its own
 * framework's server renderer, into the page its client half hydrates.
 *
 * Loaded through Vite's `ssrLoadModule` (see the `hydration` plugin in
 * vite.config.ts), so the fixtures are the same modules the browser pages use,
 * compiled for the server: React by `renderToString`, Svelte by `svelte/server`,
 * Vue by `vue/server-renderer` and Angular by `@angular/platform-server` with
 * `provideClientHydration()`, the setup each framework documents for SSR.
 *
 * Vue's teleports are left out of the page, which is what Nuxt does with every
 * teleport target but its own `#teleports`, and what Vue's SSR guide asks of
 * `body`: content a component teleports while rendering on the server has to
 * come back on the client, after hydration, or it mismatches.
 */
export async function renderPage({
  framework,
  component,
  props,
  dir,
}: HydrationCase): Promise<string> {
  if (framework === "angular") return renderAngular({ framework, component, props, dir });
  let head = "";
  let body: string;
  if (framework === "react") {
    const tree = specFor(component).react(props);
    body = renderReact(
      dir === "rtl" ? createElement(ReactDirectionProvider, { dir: "rtl" }, tree) : tree,
    );
  } else if (framework === "svelte") {
    const fixture = specFor(component).svelte;
    if (!fixture) throw new Error(`hydration harness: Svelte has no ${component}`);
    const out =
      dir === "rtl"
        ? renderSvelte(RtlFixture as unknown as AnySvelte, { props: { fixture, props } })
        : renderSvelte(fixture as unknown as AnySvelte, { props });
    head = out.head;
    body = out.body;
  } else {
    const fixture = specFor(component).vue;
    if (!fixture) throw new Error(`hydration harness: Vue has no ${component}`);
    const context: SSRContext = {};
    body = await renderVue(createSSRApp(vueRoot(fixture, props, dir)), context);
  }
  return page(framework, { head, body, dir });
}

/**
 * Angular renders on through an error thrown while it renders, and its
 * `ErrorHandler` only logs it on the server, so the page is still a 200: a
 * ContextMenu that measured its trigger there (#374) and a Combobox that built
 * live regions there (#375) passed this gate while their server markup lost
 * whatever came after the throw. Each is collected here and fails the render.
 */
async function renderAngular({ component, props, dir }: HydrationCase): Promise<string> {
  const fixture = angularFixtureFor(component);
  const document = page("angular", { body: "", dir, mountAttributes: " data-angular-root" });
  const errors: unknown[] = [];
  const html = await renderApplication(
    (context) =>
      bootstrapApplication(
        fixture,
        {
          providers: [
            provideServerRendering(),
            provideZonelessChangeDetection(),
            provideClientHydration(),
            { provide: PARITY_PROPS, useValue: props },
            {
              provide: ErrorHandler,
              useValue: { handleError: (error: unknown) => errors.push(error) },
            },
          ],
        },
        context,
      ),
    { document, url: "http://127.0.0.1/", allowedHosts: ["127.0.0.1"] },
  );
  if (errors.length) {
    const told = errors.map((error) =>
      error instanceof Error ? (error.stack ?? error.message) : String(error),
    );
    throw new Error(
      `Angular reported an error rendering ${component} on the server:\n${told.join("\n")}`,
    );
  }
  return html;
}

function page(
  framework: Framework,
  {
    head = "",
    body,
    dir,
    mountAttributes = "",
  }: { head?: string; body: string; dir: "ltr" | "rtl"; mountAttributes?: string },
): string {
  // No whitespace inside #mount: it is the hydration root, and a text node the
  // server never rendered is a mismatch the harness would have invented.
  return [
    "<!doctype html>",
    `<html lang="en" data-theme="light"${dir === "rtl" ? ' dir="rtl"' : ""}>`,
    `<head><meta charset="utf-8" /><title>parity / hydrate / ${framework}</title>${head}</head>`,
    `<body><div id="mount"${mountAttributes}>${body}</div>`,
    `<script type="module" src="/hydrate/${framework}.${framework === "react" ? "tsx" : "ts"}"></script>`,
    "</body></html>",
  ].join("\n");
}

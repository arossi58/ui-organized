// #220: a block's multi-word slots answer to React's camelCase as well as to
// the kebab-case its template renders, and a slot the block doesn't have is
// warned about in a development build.
import {
  createApp,
  createSSRApp,
  h,
  nextTick,
  ref,
  type App,
  type Component,
  type Slots,
} from "vue";
import { readFileSync, readdirSync } from "node:fs";
import { renderToString } from "vue/server-renderer";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as blocks from "./index.js";
import { BillingOverview } from "./index.js";
import CamelSlots from "./CamelSlots.fixture.vue";

const PLAN = { name: "Team", price: "$48", period: "per month" };
const button = (text: string) => () => h("button", { class: "change" }, text);
const changeButtons = (el: Element) =>
  [...el.querySelectorAll("button.change")].map((b) => b.textContent);

let app: App | undefined;
let host: HTMLElement | undefined;
afterEach(() => {
  app?.unmount();
  host?.remove();
  app = host = undefined;
  vi.restoreAllMocks();
});

function mount(component: Component): HTMLElement {
  host = document.createElement("div");
  document.body.appendChild(host);
  app = createApp(component);
  app.mount(host);
  return host;
}

describe("a block's slots", () => {
  it("renders a camelCase slot where its kebab-case name goes", () => {
    const el = mount({
      render: () => h(BillingOverview, { plan: PLAN }, { planActions: button("Change plan") }),
    });
    expect(changeButtons(el)).toEqual(["Change plan"]);
    expect(el.querySelector(".block-billing-overview__actions > button.change")).not.toBeNull();
  });

  it("follows the parent's updates: a camelCase slot comes, changes and goes", async () => {
    const label = ref<string | null>(null);
    const el = mount({
      render: () =>
        h(BillingOverview, { plan: PLAN }, {
          // `_: 2` is a compiled template's dynamic slots, as a `v-if` on a
          // `<template #planActions>` gives.
          // A compiled slot returns an array.
          ...(label.value != null ? { planActions: () => [button(label.value!)()] } : {}),
          _: 2,
        } as unknown as Slots),
    });
    expect(changeButtons(el)).toEqual([]);
    label.value = "Change plan";
    await nextTick();
    expect(changeButtons(el)).toEqual(["Change plan"]);
    label.value = "Upgrade";
    await nextTick();
    expect(changeButtons(el)).toEqual(["Upgrade"]);
    label.value = null;
    await nextTick();
    expect(changeButtons(el)).toEqual([]);
  });

  it("takes the kebab-case slot over a camelCase one", () => {
    const el = mount({
      render: () =>
        h(
          BillingOverview,
          { plan: PLAN },
          {
            "plan-actions": button("kebab"),
            planActions: button("camel"),
          },
        ),
    });
    expect(changeButtons(el)).toEqual(["kebab"]);
  });

  it("still takes the kebab-case slot when it arrives after the camelCase one", async () => {
    const both = ref(false);
    const el = mount({
      render: () =>
        h(BillingOverview, { plan: PLAN }, {
          planActions: () => [button("camel")()],
          ...(both.value ? { "plan-actions": () => [button("kebab")()] } : {}),
          _: 2,
        } as unknown as Slots),
    });
    expect(changeButtons(el)).toEqual(["camel"]);
    both.value = true;
    await nextTick();
    expect(changeButtons(el)).toEqual(["kebab"]);
    both.value = false;
    await nextTick();
    expect(changeButtons(el)).toEqual(["camel"]);
  });

  it("does the same from a compiled template, a `v-if` slot coming and going", async () => {
    const props = ref({ label: "Change plan", withPayment: false });
    const el = mount({ render: () => h(CamelSlots, props.value) });
    expect(changeButtons(el)).toEqual(["Change plan"]);
    expect(el.querySelector("button.pay")).toBeNull();
    expect(el.querySelector('.block-logo-cloud__logo > img[data-index="0"]')).not.toBeNull();
    props.value = { label: "Upgrade", withPayment: true };
    await nextTick();
    expect(changeButtons(el)).toEqual(["Upgrade"]);
    expect(el.querySelector(".block-billing-overview__actions > button.pay")).not.toBeNull();
    props.value = { label: "Upgrade", withPayment: false };
    await nextTick();
    expect(el.querySelector("button.pay")).toBeNull();
  });

  it("renders a camelCase slot on the server", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(BillingOverview, { plan: PLAN }, { planActions: button("Change plan") }),
      }),
    );
    expect(html).toContain('<button class="change">Change plan</button>');
  });

  it("warns once about a slot the block doesn't have, naming the ones it has", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const render = () => h(BillingOverview, { plan: PLAN }, { planActons: button("typo") });
    mount({ render });
    app!.unmount();
    host!.remove();
    mount({ render });
    const ours = warn.mock.calls.filter(([message]) =>
      String(message).includes("@ui-organized/vue-blocks"),
    );
    expect(ours).toHaveLength(1);
    expect(ours[0]![0]).toContain("<BillingOverview> has no #planActons slot");
    expect(ours[0]![0]).toContain("#actions, #notice, #plan-actions, #payment-actions, #invoices");
  });

  it("says nothing about the slots it has, in either spelling", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    mount({
      render: () =>
        h(
          BillingOverview,
          { plan: PLAN },
          {
            actions: button("a"),
            paymentActions: button("b"),
            "plan-actions": button("c"),
          },
        ),
    });
    expect(warn.mock.calls.filter(([m]) => String(m).includes("@ui-organized/vue-blocks"))).toEqual(
      [],
    );
  });
});

// ── Each block's list ───────────────────────────────────────────────────────

/** The top-level keys of a `defineSlots` type: a scoped slot's own types are deeper. */
function declared(source: string): string[] {
  const type = /defineSlots<([\s\S]*?)>\(\);/.exec(source)?.[1] ?? "";
  const names: string[] = [];
  let braces = 0;
  let parens = 0;
  for (const [token, name] of type.matchAll(/[{}()]|"?([\w-]+)"?\??:/g)) {
    if (token === "{") braces++;
    else if (token === "}") braces--;
    else if (token === "(") parens++;
    else if (token === ")") parens--;
    else if (braces === 1 && parens === 0) names.push(name!);
  }
  return names;
}

/** The slots a block renders: its `<slot>` tags, and the slots its script reads. */
function rendered(source: string): string[] {
  const code = source.replace(/<!--[\s\S]*?-->/g, "").replace(/^import [\s\S]*?;$/gm, "");
  const template = code.replace(/<script\b[\s\S]*?<\/script>/g, "");
  const tags = [...template.matchAll(/<slot\b([^>]*?)\/?>/g)]
    .filter(([, attrs]) => !/(?:^|\s):name=/.test(attrs!))
    .map(([, attrs]) => /(?:^|\s)name="([\w-]+)"/.exec(attrs!)?.[1] ?? "default");
  const reads = [
    ...[...code.matchAll(/\$?slots\.([a-z]\w*)/g)].map(([, name]) => name!),
    ...[...code.matchAll(/\$?slots\[["']([\w-]+)["']\]/g)].map(([, name]) => name!),
  ];
  return [...tags, ...reads];
}

describe("every block's slot list", () => {
  // Run from the package, as every suite here is.
  const dir = "src/components/";
  const files = readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".vue"))
    .filter(
      (file) =>
        file
          .split("/")
          .at(-1)!
          .replace(/\.vue$/, "") in blocks,
    );

  it("covers every exported block", () => {
    expect(files.length).toBeGreaterThan(50);
  });

  it.each(files)("%s lists the slots it declares and renders", (file) => {
    const source = readFileSync(dir + file, "utf8");
    const calls = [...source.matchAll(/useBlockSlots\(\[([\s\S]*?)\]\)/g)];
    expect(calls).toHaveLength(1);
    const listed = [...calls[0]![1]!.matchAll(/"([\w-]+)"/g)].map(([, name]) => name);
    expect(new Set(listed)).toEqual(new Set([...declared(source), ...rendered(source)]));
  });
});

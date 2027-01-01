/**
 * `useLocale`, which the charts format in: the nearest Ark `LocaleProvider`'s
 * locale, en-US without one.
 */
import { LocaleProvider } from "@ark-ui/vue";
import { createSSRApp, defineComponent, h, type Component } from "vue";
import { renderToString } from "vue/server-renderer";
import { describe, expect, it } from "vitest";
import DirectionProvider from "./DirectionProvider.vue";
import { useLocale } from "./direction.js";

const Locale = defineComponent({
  setup() {
    // eslint-disable-next-line react-hooks/rules-of-hooks -- a Vue inject, not a React hook
    const locale = useLocale();
    return () => h("span", locale.value);
  },
});

/** The rendered HTML without the fragment markers the providers leave. */
const rendered = async (root: Component) =>
  (await renderToString(createSSRApp(root))).replace(/<!--[[\]]-->/g, "");
const inside = (provider: Component, props: Record<string, unknown>) =>
  defineComponent({ render: () => h(provider, props, { default: () => h(Locale) }) });

describe("useLocale", () => {
  it("is en-US with no provider", async () => {
    expect(await rendered(Locale)).toBe("<span>en-US</span>");
  });

  it("is the nearest LocaleProvider's", async () => {
    expect(await rendered(inside(LocaleProvider, { locale: "de-DE" }))).toBe("<span>de-DE</span>");
  });

  it("is what a DirectionProvider passes on, with no locale of its own", async () => {
    expect(await rendered(inside(DirectionProvider, { dir: "rtl" }))).toBe(
      "<span>en-Arab-US</span>",
    );
  });

  it("is en-US outside setup", () => {
    expect(useLocale().value).toBe("en-US");
  });
});

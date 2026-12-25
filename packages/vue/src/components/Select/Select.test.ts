// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { describe, it, expect, afterEach } from "vitest";
import { createApp, createSSRApp, h, nextTick, ref, type App } from "vue";
import { renderToString } from "vue/server-renderer";
import Select from "./Select.vue";

/**
 * The hidden native <select>, which carries the value into a form (#207). Ark
 * Vue's own wrote every option's text as "Canada > " and marked no option
 * chosen; React's writes the label and marks the chosen one `selected`.
 */
const COUNTRIES = [
  { value: "us", label: "United States" },
  { value: "ca", label: "Canada" },
  { value: "kp", label: "North Korea", disabled: true },
];

const mounted: App[] = [];
afterEach(() => {
  for (const app of mounted.splice(0)) app.unmount();
  document.body.innerHTML = "";
});

async function mount(props: Record<string, unknown>) {
  const form = document.createElement("form");
  document.body.append(form);
  const app = createApp({
    render: () => h(Select, { label: "Country", name: "country", options: COUNTRIES, ...props }),
  });
  app.mount(form);
  mounted.push(app);
  await nextTick();
  const select = form.querySelector<HTMLSelectElement>("select")!;
  return { form, select };
}

const texts = (select: HTMLSelectElement) =>
  [...select.options].map((option) => option.textContent);

describe("Select's hidden select", () => {
  it("writes each option's label, and marks the chosen one", async () => {
    const { select } = await mount({ defaultValue: "ca" });
    expect(texts(select)).toEqual(["United States", "Canada", "North Korea"]);
    expect([...select.options].map((option) => option.selected)).toEqual([false, true, false]);
    expect(select.options[2]!.disabled).toBe(true);
    expect(select.getAttribute("aria-hidden")).toBe("true");
  });

  it("submits the chosen value with the form", async () => {
    const { form } = await mount({ defaultValue: "ca" });
    expect(new FormData(form).get("country")).toBe("ca");
  });

  // #318: zag-vue turns zag's `defaultValue` into `value`, and Vue set the
  // array as a string, "us,ca", which matches no option and unmarked them all.
  it("submits every chosen value of a multiple one", async () => {
    const { form } = await mount({ multiple: true, defaultValue: ["us", "ca"] });
    // The first render is right; the next one, once zag has started, is not.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(new FormData(form).getAll("country")).toEqual(["us", "ca"]);
  });

  it("moves the mark when the value changes", async () => {
    const value = ref("ca");
    const form = document.createElement("form");
    document.body.append(form);
    const app = createApp({
      render: () =>
        h(Select, {
          label: "Country",
          name: "country",
          options: COUNTRIES,
          modelValue: value.value,
        }),
    });
    app.mount(form);
    mounted.push(app);
    await nextTick();
    value.value = "us";
    await nextTick();
    await nextTick();
    const select = form.querySelector<HTMLSelectElement>("select")!;
    expect([...select.options].map((option) => option.selected)).toEqual([true, false, false]);
    expect(new FormData(form).get("country")).toBe("us");
  });

  it("leads with an empty option while nothing is chosen", async () => {
    const { form, select } = await mount({});
    expect(texts(select)).toEqual(["", "United States", "Canada", "North Korea"]);
    expect(select.options[0]!.value).toBe("");
    // zag's own `syncSelectElement`, in every library: with nothing chosen no
    // option is selected, so the form submits no value at all.
    expect(select.selectedIndex).toBe(-1);
    expect(new FormData(form).has("country")).toBe(false);
  });

  it("marks the chosen option in server-rendered markup too", async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => h(Select, { label: "Country", options: COUNTRIES, defaultValue: "ca" }),
      }),
    );
    const hidden = html.slice(html.indexOf("<select"), html.indexOf("</select>"));
    expect(hidden).not.toContain(" &gt; ");
    expect(hidden).toMatch(/<option value="ca" selected>\s*Canada\s*<\/option>/);
  });
});

// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp, createSSRApp, h, nextTick, ref, type App } from "vue";
import { renderToString } from "vue/server-renderer";
import Editable from "./Editable.vue";

/**
 * zag hands Editable's preview its text as `children`, and `@zag-js/vue` turns
 * a string `children` into `innerHTML`, so Ark's Preview part parsed the value
 * as HTML, on the server and in the browser: a value of `<img src=x onerror=…>`
 * ran its script. The preview must show the value as text, as React's does.
 */
const MARKUP = '<img src="x" data-probe="1">';

const ssr = (props: Record<string, unknown>) =>
  renderToString(createSSRApp({ render: () => h(Editable, { label: "Name", ...props }) }));

let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

async function mount(props: Record<string, unknown>) {
  const host = document.body.appendChild(document.createElement("div"));
  app = createApp({ render: () => h(Editable, { label: "Name", ...props }) });
  app.mount(host);
  await nextTick();
  const preview = host.querySelector<HTMLElement>('[data-part="preview"]')!;
  return { host, preview };
}

describe("Editable's preview shows its value as text", () => {
  it("on the server", async () => {
    const html = await ssr({ defaultValue: MARKUP });
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;img");
  });

  it("in the browser", async () => {
    const { preview } = await mount({ defaultValue: MARKUP });
    expect(preview.querySelector("img")).toBeNull();
    expect(preview.textContent).toBe(MARKUP);
  });

  it("and the placeholder too", async () => {
    const { preview } = await mount({ placeholder: "<b>Untitled</b>" });
    expect(preview.querySelector("b")).toBeNull();
    expect(preview.textContent).toBe("<b>Untitled</b>");
    expect(preview.hasAttribute("data-placeholder-shown")).toBe(true);
  });

  it("without Vue's warning that innerHTML overrides the children", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await mount({ defaultValue: "Website redesign" });
    expect(warn.mock.calls.map(([m]) => String(m)).filter((m) => m.includes("innerHTML"))).toEqual(
      [],
    );
  });
});

describe("Editable's preview still behaves as Ark's did", () => {
  it("carries the part's attributes and opens the editor on click", async () => {
    const { host, preview } = await mount({
      defaultValue: "Website redesign",
      activationMode: "click",
    });
    expect(preview.getAttribute("data-scope")).toBe("editable");
    expect(preview.classList.contains("editable__preview")).toBe(true);
    expect(preview.id).toMatch(/preview/);

    const input = host.querySelector<HTMLInputElement>('[data-part="input"]')!;
    // Visually hidden while the preview shows, not `hidden`, so that a required
    // one can be reported (see formValue.test.ts).
    expect(input.getAttribute("aria-hidden")).toBe("true");
    expect(preview.hidden).toBe(false);
    preview.click();
    await nextTick();
    expect(input.hasAttribute("aria-hidden")).toBe(false);
    expect(preview.hidden).toBe(true);
  });

  it("shows a value set from outside as text", async () => {
    const value = ref("First");
    const host = document.body.appendChild(document.createElement("div"));
    app = createApp({ render: () => h(Editable, { label: "Name", modelValue: value.value }) });
    app.mount(host);
    await nextTick();
    value.value = "<i>Second</i>";
    await nextTick();
    await nextTick();
    const preview = host.querySelector<HTMLElement>('[data-part="preview"]')!;
    expect(preview.querySelector("i")).toBeNull();
    expect(preview.textContent).toBe("<i>Second</i>");
  });
});

/**
 * WCAG 2.5.3, label in name: Save is named by its text. zag labels it "submit",
 * which replaced the name, so a voice-control user saying "Save" reached
 * nothing. Edit and Cancel keep zag's labels, which contain their text. React,
 * Svelte and Angular pin the same case in their own Editable tests.
 */
describe("Editable controls", () => {
  it("names the Save button by its text", async () => {
    const { host } = await mount({ showControls: true, defaultValue: "Vinny" });
    const save = host.querySelector<HTMLButtonElement>('[data-part="submit-trigger"]')!;
    expect(save.textContent?.trim()).toBe("Save");
    expect(save.hasAttribute("aria-label")).toBe(false);
  });
});

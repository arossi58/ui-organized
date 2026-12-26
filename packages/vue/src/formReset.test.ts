// @vitest-environment jsdom
/**
 * A form reset puts a controlled component back to the value it mounted with,
 * and tells the app, so a `v-model` follows (#320).
 *
 * The parity forms spec covers each component uncontrolled in a real browser.
 * This covers the controlled half, which the harness cannot reach: the app
 * owns the value, so a reset that only moved the component's own state, or
 * only the DOM, would leave the app holding the changed value.
 */
import { afterEach, describe, expect, it } from "vitest";
import { createApp, h, nextTick, ref, type App, type Component, type Ref } from "vue";
import Editable from "./components/Editable/Editable.vue";
import AngleSlider from "./components/AngleSlider/AngleSlider.vue";
import SearchInput from "./components/SearchInput/SearchInput.vue";
import DateInput from "./components/DateInput/DateInput.vue";
import DateRangeInput from "./components/DateRangeInput/DateRangeInput.vue";

let app: App | undefined;
afterEach(() => {
  app?.unmount();
  app = undefined;
  document.body.innerHTML = "";
});

/** A component bound with `v-model` to `model`, inside a form; `heard` is every update. */
async function inForm<T>(component: Component, model: Ref<T>, props: Record<string, unknown>) {
  const heard: T[] = [];
  const host = document.body.appendChild(document.createElement("div"));
  app = createApp({
    render: () =>
      h("form", [
        h(component, {
          ...props,
          modelValue: model.value,
          "onUpdate:modelValue": (next: T) => {
            heard.push(next);
            model.value = next;
          },
        }),
      ]),
  });
  app.mount(host);
  await nextTick();
  return { form: host.querySelector("form")!, heard };
}

/** The reset, then the task after it in which the components restore themselves. */
async function reset(form: HTMLFormElement): Promise<void> {
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 0));
  await nextTick();
}

describe("form reset, v-model", () => {
  it("Editable (a machine with no reset of its own) tells the app", async () => {
    const model = ref("Ada");
    const { form, heard } = await inForm(Editable, model, { label: "Person", name: "person" });
    model.value = "Grace";
    await nextTick();
    await reset(form);
    expect(heard).toEqual(["Ada"]);
    expect(model.value).toBe("Ada");
    expect(new FormData(form).get("person")).toBe("Ada");
  });

  it("AngleSlider tells the app", async () => {
    const model = ref(45);
    const { form, heard } = await inForm(AngleSlider, model, { label: "Angle", name: "angle" });
    model.value = 90;
    await nextTick();
    await reset(form);
    expect(heard).toEqual([45]);
    expect(new FormData(form).get("angle")).toBe("45");
  });

  it("SearchInput (a native input) tells the app", async () => {
    const model = ref("");
    const { form, heard } = await inForm(SearchInput, model, { label: "Search", name: "q" });
    model.value = "hello";
    await nextTick();
    await reset(form);
    expect(heard).toEqual([""]);
    expect(new FormData(form).get("q")).toBe("");
  });

  it("DateInput tells the app", async () => {
    const model = ref("2024-03-15");
    const { form, heard } = await inForm(DateInput, model, { label: "Start", name: "start" });
    model.value = "2024-04-01";
    await nextTick();
    await reset(form);
    expect(heard).toEqual(["2024-03-15"]);
    expect(new FormData(form).get("start")).toBe("2024-03-15");
  });

  it("DateRangeInput tells the app", async () => {
    const start = { start: "2024-03-05", end: "2024-03-12" };
    const model = ref(start);
    const { form, heard } = await inForm(DateRangeInput, model, {
      startLabel: "From",
      endLabel: "To",
      startName: "from",
      endName: "to",
    });
    model.value = { start: "2024-03-07", end: "2024-03-20" };
    await nextTick();
    await reset(form);
    expect(heard).toEqual([start]);
    expect([...new FormData(form)]).toEqual([
      ["from", "2024-03-05"],
      ["to", "2024-03-12"],
    ]);
  });

  it("does nothing when nothing changed", async () => {
    const model = ref("Ada");
    const { form, heard } = await inForm(Editable, model, { label: "Person", name: "person" });
    await reset(form);
    expect(heard).toEqual([]);
  });
});

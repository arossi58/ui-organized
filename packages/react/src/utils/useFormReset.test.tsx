// @vitest-environment jsdom
/**
 * A form reset puts a controlled component back to the value it mounted with,
 * and tells the app, so the app's state follows (#320).
 *
 * The parity forms spec covers each component uncontrolled in a real browser.
 * This covers the controlled half, which the harness cannot reach: the app
 * owns the value, so a reset that only moved the component's own state, or
 * only the DOM, would leave the app holding the changed value.
 *
 * The components zag resets itself (NumberField, Select and the rest) are left
 * to zag: its bindable reports the reset through the same change callback,
 * controlled or not. Its reset listener attaches too late in jsdom to test
 * here, so those are checked in the browser (forms.browser.spec.ts).
 */
import { act, useState, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach } from "vitest";
import { Editable } from "../components/Editable/Editable.js";
import { SearchInput } from "../components/SearchInput/SearchInput.js";
import { DateInput } from "../components/DateInput/DateInput.js";
import { DateRangeInput } from "../components/DateRangeInput/DateRangeInput.js";
import { AngleSlider } from "../components/AngleSlider/AngleSlider.js";
import type { DateRangeValue } from "../components/DateRangeInput/DateRangeInput.types.js";
import { registerIconSet } from "../icons/registry.js";

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

const mounted: Array<{ root: Root; host: HTMLElement }> = [];

function mount(ui: ReactNode): HTMLFormElement {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(<form>{ui}</form>));
  mounted.push({ root, host });
  return host.querySelector("form")!;
}

afterEach(() => {
  for (const { root, host } of mounted.splice(0)) {
    act(() => root.unmount());
    host.remove();
  }
});

/** The reset, then the task after it in which the components restore themselves. */
async function reset(form: HTMLFormElement): Promise<void> {
  await act(async () => {
    form.reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

/** A controlled component's app: its state, and a handle to change it as an edit would. */
function controlled<T>(initial: T, render: (value: T, set: (next: T) => void) => ReactNode) {
  const app = { value: initial, set: (_next: T) => {}, heard: [] as T[] };
  function App() {
    const [value, setValue] = useState(initial);
    app.value = value;
    app.set = setValue;
    return render(value, (next) => {
      app.heard.push(next);
      setValue(next);
    });
  }
  return { app, ui: <App /> };
}

describe("form reset, controlled", () => {
  it("Editable (a machine with no reset of its own) tells the app", async () => {
    const { app, ui } = controlled("Ada", (value, set) => (
      <Editable label="Person" name="person" value={value} onValueChange={set} />
    ));
    const form = mount(ui);
    act(() => app.set("Grace"));
    await reset(form);
    expect(app.heard).toEqual(["Ada"]);
    expect(app.value).toBe("Ada");
    expect(new FormData(form).get("person")).toBe("Ada");
  });

  it("AngleSlider tells the app", async () => {
    const { app, ui } = controlled(45, (value, set) => (
      <AngleSlider label="Angle" name="angle" value={value} onValueChange={set} />
    ));
    const form = mount(ui);
    act(() => app.set(90));
    await reset(form);
    expect(app.heard).toEqual([45]);
    expect(new FormData(form).get("angle")).toBe("45");
  });

  it("SearchInput (a native input) tells the app through onChange", async () => {
    const { app, ui } = controlled("", (value, set) => (
      <SearchInput label="Search" name="q" value={value} onChange={(e) => set(e.target.value)} />
    ));
    const form = mount(ui);
    act(() => app.set("hello"));
    await reset(form);
    expect(app.heard).toEqual([""]);
    expect(new FormData(form).get("q")).toBe("");
  });

  it("DateInput tells the app through onChange", async () => {
    const { app, ui } = controlled("2024-03-15", (value, set) => (
      <DateInput label="Start" name="start" value={value} onChange={(e) => set(e.target.value)} />
    ));
    const form = mount(ui);
    act(() => app.set("2024-04-01"));
    await reset(form);
    expect(app.heard).toEqual(["2024-03-15"]);
    expect(new FormData(form).get("start")).toBe("2024-03-15");
  });

  it("DateRangeInput tells the app", async () => {
    const start: DateRangeValue = { start: "2024-03-05", end: "2024-03-12" };
    const { app, ui } = controlled(start, (value, set) => (
      <DateRangeInput
        startLabel="From"
        endLabel="To"
        startName="from"
        endName="to"
        value={value}
        onChange={set}
      />
    ));
    const form = mount(ui);
    act(() => app.set({ start: "2024-03-07", end: "2024-03-20" }));
    await reset(form);
    expect(app.heard).toEqual([start]);
    expect([...new FormData(form)]).toEqual([
      ["from", "2024-03-05"],
      ["to", "2024-03-12"],
    ]);
  });

  it("does nothing when nothing changed", async () => {
    const { app, ui } = controlled("Ada", (value, set) => (
      <Editable label="Person" name="person" value={value} onValueChange={set} />
    ));
    const form = mount(ui);
    await reset(form);
    expect(app.heard).toEqual([]);
  });
});

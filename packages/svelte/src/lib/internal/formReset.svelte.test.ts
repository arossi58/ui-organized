/**
 * A form reset puts a controlled component back to the value it mounted with,
 * and tells the app, so the app's state follows (#320).
 *
 * The parity forms spec covers each component uncontrolled in a real browser.
 * This covers the controlled half, which the harness cannot reach: the app
 * owns the value, so a reset that only moved the component's own state, or
 * only the DOM, would leave the app holding the changed value.
 */
import { describe, it, expect, afterEach } from "vitest";
import { flushSync, mount, unmount, type Component } from "svelte";
import Editable from "../components/Editable/Editable.svelte";
import NumberField from "../components/NumberField/NumberField.svelte";
import SearchInput from "../components/SearchInput/SearchInput.svelte";
import DateRangeInput from "../components/DateRangeInput/DateRangeInput.svelte";
import FileUpload from "../components/FileUpload/FileUpload.svelte";

const mounted: Array<{ component: Record<string, unknown>; form: HTMLFormElement }> = [];

function inForm(component: unknown, props: Record<string, unknown>): HTMLFormElement {
  const form = document.createElement("form");
  document.body.append(form);
  mounted.push({ component: mount(component as Component, { target: form, props }), form });
  flushSync();
  return form;
}

afterEach(() => {
  for (const { component, form } of mounted.splice(0)) {
    unmount(component);
    form.remove();
  }
});

/** The reset, then the task after it in which the components restore themselves. */
async function reset(form: HTMLFormElement): Promise<void> {
  form.reset();
  await new Promise((resolve) => setTimeout(resolve, 0));
  flushSync();
}

describe("form reset, controlled", () => {
  it("Editable tells the app", async () => {
    const app = $state({ value: "Ada" });
    const heard: string[] = [];
    const form = inForm(Editable, {
      label: "Person",
      name: "person",
      get value() {
        return app.value;
      },
      onValueChange: (next: string) => {
        heard.push(next);
        app.value = next;
      },
    });
    app.value = "Grace";
    flushSync();
    await reset(form);
    expect(heard).toEqual(["Ada"]);
    expect(app.value).toBe("Ada");
    expect(new FormData(form).get("person")).toBe("Ada");
  });

  it("NumberField tells the app once", async () => {
    const app = $state<{ value: number | null }>({ value: 3 });
    const heard: Array<number | null> = [];
    const form = inForm(NumberField, {
      label: "Quantity",
      name: "qty",
      get value() {
        return app.value;
      },
      onValueChange: (next: number | null) => {
        heard.push(next);
        app.value = next;
      },
    });
    app.value = 7;
    flushSync();
    await reset(form);
    expect(heard).toEqual([3]);
    expect(app.value).toBe(3);
  });

  it("SearchInput (a native input) tells the app through oninput", async () => {
    const app = $state({ value: "" });
    const heard: string[] = [];
    const form = inForm(SearchInput, {
      label: "Search",
      name: "q",
      get value() {
        return app.value;
      },
      oninput: (event: Event) => {
        const next = (event.target as HTMLInputElement).value;
        heard.push(next);
        app.value = next;
      },
    });
    app.value = "hello";
    flushSync();
    await reset(form);
    expect(heard).toEqual([""]);
    expect(new FormData(form).get("q")).toBe("");
  });

  it("DateRangeInput tells the app", async () => {
    const start = { start: "2024-03-05", end: "2024-03-12" };
    const app = $state({ value: start });
    const heard: unknown[] = [];
    const form = inForm(DateRangeInput, {
      startLabel: "From",
      endLabel: "To",
      startName: "from",
      endName: "to",
      get value() {
        return app.value;
      },
      onChange: (next: typeof start) => {
        heard.push(next);
        app.value = next;
      },
    });
    app.value = { start: "2024-03-07", end: "2024-03-20" };
    flushSync();
    await reset(form);
    expect(heard).toEqual([start]);
    expect([...new FormData(form)]).toEqual([
      ["from", "2024-03-05"],
      ["to", "2024-03-12"],
    ]);
  });

  it("FileUpload drops the app's files", async () => {
    const app = $state<{ files: File[] }>({ files: [] });
    const heard: File[][] = [];
    const form = inForm(FileUpload, {
      label: "Files",
      name: "files",
      get acceptedFiles() {
        return app.files;
      },
      onFileChange: (details: { acceptedFiles: File[] }) => {
        heard.push(details.acceptedFiles);
        app.files = details.acceptedFiles;
      },
    });
    app.files = [new File(["x"], "a.txt", { type: "text/plain" })];
    flushSync();
    await reset(form);
    expect(heard).toEqual([[]]);
    expect(app.files).toEqual([]);
  });

  it("does nothing when nothing changed", async () => {
    const heard: string[] = [];
    const form = inForm(Editable, {
      label: "Person",
      name: "person",
      value: "Ada",
      onValueChange: (next: string) => heard.push(next),
    });
    await reset(form);
    expect(heard).toEqual([]);
  });
});

// @vitest-environment jsdom
//
// Set per file rather than in the package's vite config, for the reason
// Calendar.test.ts gives.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createApp, h, nextTick, ref, type App } from "vue";
import ContextMenu from "./ContextMenu.vue";
import ContextMenuContent from "./ContextMenuContent.vue";
import ContextMenuRadioGroup from "./ContextMenuRadioGroup.vue";
import ContextMenuRadioItem from "./ContextMenuRadioItem.vue";
import ContextMenuTrigger from "./ContextMenuTrigger.vue";

// An open menu is positioned by floating-ui, which watches sizes. jsdom has no
// ResizeObserver.
beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
afterAll(() => vi.unstubAllGlobals());

const mounted: { app: App; host: HTMLElement }[] = [];
afterEach(() => {
  for (const { app, host } of mounted.splice(0)) {
    app.unmount();
    host.remove();
  }
});

async function settle() {
  for (let i = 0; i < 4; i++) {
    await nextTick();
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}

describe("ContextMenuRadioGroup", () => {
  /**
   * Bound with `v-model`, as MenuRadioGroup is. It passed `value`, which Ark's
   * Vue group doesn't read, so no item ever showed as chosen (#378).
   */
  it("shows the chosen item and reports a new choice through v-model", async () => {
    const sort = ref("name");
    const changes: string[] = [];
    const host = document.createElement("div");
    document.body.appendChild(host);
    const app = createApp({
      render: () =>
        h(ContextMenu, { defaultOpen: true }, () => [
          h(ContextMenuTrigger, null, () => "Right-click a file"),
          h(ContextMenuContent, null, () =>
            h(
              ContextMenuRadioGroup,
              {
                modelValue: sort.value,
                "onUpdate:modelValue": (value: string) => (sort.value = value),
                onValueChange: (value: string) => changes.push(value),
              },
              () => [
                h(ContextMenuRadioItem, { value: "name" }, () => "Name"),
                h(ContextMenuRadioItem, { value: "date" }, () => "Date modified"),
              ],
            ),
          ),
        ]),
    });
    app.mount(host);
    mounted.push({ app, host });
    await settle();

    const item = (value: string) =>
      document.querySelector<HTMLElement>(`[data-part="item"][data-value="${value}"]`)!;
    expect(item("name").getAttribute("aria-checked")).toBe("true");
    expect(item("name").getAttribute("data-state")).toBe("checked");
    expect(item("date").getAttribute("aria-checked")).toBe("false");

    item("date").click();
    await settle();
    expect(changes).toEqual(["date"]);
    expect(sort.value).toBe("date");
    expect(item("date").getAttribute("aria-checked")).toBe("true");
    expect(item("name").getAttribute("aria-checked")).toBe("false");
  });
});

import { defineComponent, getCurrentInstance, onMounted, ref, watch, type PropType } from "vue";
import { trackFormReset } from "@ui-organized/core/form-reset";

/**
 * Calls `onReset` after the form around the element `root` returns is reset
 * (see core's `trackFormReset`, which also keeps the browser's reset off the
 * component's own controls). Call it from a component's setup, as for
 * `onMounted`; it subscribes
 * once the element exists, again if it changes, and lets go on unmount.
 *
 * `onReset` puts the starting value back, the value at mount if controlled,
 * and reports it as an edit would: through `update:modelValue` and the
 * change event, so a `v-model` follows.
 */
export function onFormReset(root: () => Element | null | undefined, onReset: () => void): void {
  watch(
    root,
    (el, _previous, onCleanup) => {
      if (el) onCleanup(trackFormReset(el, onReset));
    },
    { immediate: true, flush: "post" },
  );
}

/**
 * Puts a machine back on a form reset, through its own API, for the zag
 * machines that do not track form resets themselves (1.49.2: angle slider,
 * editable, pin input, combobox, date picker, file upload, signature pad).
 * Renders nothing. Place it directly inside the Ark root, the only place its
 * context hook reaches; the root is the element it renders into. Build its
 * props with `machineReset`, which types `restore` from the hook.
 */
export const MachineReset = defineComponent({
  name: "MachineReset",
  props: {
    use: { type: Function as PropType<() => { readonly value: unknown }>, required: true },
    restore: { type: Function as PropType<(api: never) => void>, required: true },
  },
  setup(props) {
    const api = props.use();
    const instance = getCurrentInstance();
    const root = ref<Element | null>(null);
    onMounted(() => {
      root.value = (instance?.vnode.el as Node | null | undefined)?.parentElement ?? null;
    });
    onFormReset(
      () => root.value,
      () => props.restore(api.value as never),
    );
    return () => null;
  },
});

/** `MachineReset`'s props, with `restore` typed from the context hook. */
export function machineReset<Api>(
  use: () => { readonly value: Api },
  restore: (api: Api) => void,
): { use: () => { readonly value: Api }; restore: (api: Api) => void } {
  return { use, restore };
}

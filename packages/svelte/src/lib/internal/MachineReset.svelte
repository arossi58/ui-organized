<!--
  Puts a machine back on a form reset, through its own API, for the zag
  machines that do not track form resets themselves (1.49.2: file upload and
  signature pad among them). Renders nothing. Lives below the component's Ark
  root, the only place its context hook reaches; React's is `MachineReset` in
  utils/useFormReset.ts.
-->
<script lang="ts" generics="Api">
  import { formReset } from "./formReset.svelte.js";

  let {
    context,
    root,
    onReset,
  }: {
    /** The Ark context hook, e.g. `useFileUploadContext`. */
    context: () => () => Api;
    /** The component's root element. */
    root: () => HTMLElement | null;
    /** Restores the machine. */
    onReset: (api: Api) => void;
  } = $props();

  // svelte-ignore state_referenced_locally -- a context hook is read once, at init.
  const api = context();
  formReset(() => root(), () => onReset(api()));
</script>

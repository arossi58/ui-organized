<!--
  The cells, and what Backspace does in them (see `pinInputBackspace` in core):
  blank a cell with a digit and stay, or from an empty one move back and blank
  that. zag splices the cell out and moves back instead, so correcting the last
  digit put the next one in the wrong place (#307). React's PinInputCells.

  In the capture phase, so it runs before zag's handler on the cell, which
  returns early on an event that has already been handled. Split out because the
  machine is only reachable below `PinInput.Root`.
-->
<script lang="ts">
  import { PinInput as ArkPinInput, usePinInputContext } from "@ark-ui/svelte";
  import { OMIT_ARIA, pinInputBackspace } from "@ui-organized/core";

  let { length, labelled, readOnly }: { length: number; labelled: boolean; readOnly?: boolean } =
    $props();
  const pin = usePinInputContext();
  const cellIndexes = $derived(Array.from({ length }, (_, i) => i));

  function onkeydowncapture(event: KeyboardEvent) {
    if (event.key !== "Backspace" || readOnly || event.isComposing) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const index = Number((event.target as HTMLElement).getAttribute("data-index"));
    if (!Number.isInteger(index)) return;
    event.preventDefault();
    const step = pinInputBackspace(pin().value, index);
    if (!step) return;
    if (step.focus !== index) {
      (event.currentTarget as HTMLElement)
        .querySelector<HTMLElement>(`[data-index="${step.focus}"]`)
        ?.focus();
    }
    pin().setValueAtIndex(step.clear, "");
  }
</script>

<ArkPinInput.Control
  class="pin-input__control"
  aria-labelledby={labelled ? undefined : OMIT_ARIA}
  {onkeydowncapture}
>
  {#each cellIndexes as index (index)}
    <ArkPinInput.Input {index} class="pin-input__cell" />
  {/each}
</ArkPinInput.Control>

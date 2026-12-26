<!--
  The hidden native <select> that carries the value into a form submission,
  rendered here rather than by Ark's `Select.HiddenSelect` (#207).

  Ark Vue 5.40.3's appends " > " to every option's text ("Canada > ") and marks
  no option `selected`; Ark React writes the label alone, and its
  `defaultValue` marks the chosen option. Upstream's text is a stray template
  literal, and a patch to our copy would never reach an app's own Ark, so the
  element is rendered here instead. Everything else is still Ark's: the
  machine's hidden-select props and the field's `aria-describedby`, merged
  exactly as its component merges them. Split out because the select's context
  is only reachable below `Select.Root`, as `SelectTrigger` is.
-->
<script setup lang="ts">
import { computed, mergeProps, useAttrs } from "vue";
import { useFieldContext, useSelectContext } from "@ark-ui/vue";

defineOptions({ inheritAttrs: false });
const attrs = useAttrs();
const select = useSelectContext();
// Always inside `Field.Root` here; the fallback only keeps Vue from warning
// if that ever changes.
const field = useFieldContext(undefined);

const selectProps = computed(() => {
  // Vue's typed HTML attributes have no index signature, which `mergeProps`
  // wants; the object is plain attributes either way.
  const hidden = { ...(select.value.getHiddenSelectProps() as Record<string, unknown>) };
  // zag hands the chosen values over as `defaultValue`, which zag-vue renames
  // `value`. Vue sets a select's `value` after its options, and for a multiple
  // one the array becomes "a,b", which matches no option and deselects all of
  // them, so two or more chosen sent nothing (#318). Each option's `selected`
  // below marks the choice instead, single or multiple.
  delete hidden.value;
  return mergeProps({ "aria-describedby": field?.value.ariaDescribedby }, hidden, attrs);
});
const options = computed(() => {
  const { collection, value } = select.value;
  return collection.items.map((item) => {
    const itemValue = collection.getItemValue(item) ?? "";
    return {
      value: itemValue,
      disabled: collection.getItemDisabled(item),
      label: collection.stringifyItem(item),
      selected: value.includes(itemValue),
    };
  });
});
</script>

<template>
  <select v-bind="selectProps">
    <option v-if="select.value.length === 0" value="" />
    <option
      v-for="option in options"
      :key="option.value"
      :value="option.value"
      :disabled="option.disabled"
      :selected="option.selected"
    >
      {{ option.label }}
    </option>
  </select>
</template>

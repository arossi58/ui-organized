<!--
  One option of a ProductHeader. `button` is a SegmentedControl, the library's
  radio group of labelled buttons; `swatch` is a group of native radios, each
  drawn as its colour and named by its label; `select` is a Select.
-->
<script setup lang="ts">
import { computed, nextTick, ref, useId } from "vue";
import { SegmentedControl, Select } from "@ui-organized/vue";
import { productOptionType, productOptionValueLabel } from "@ui-organized/blocks-core";
import type { ProductHeaderOption } from "../../types.js";

const props = defineProps<{
  option: ProductHeaderOption;
  /** The chosen value, if the option has one. */
  value: string | undefined;
  disabled: boolean;
}>();
const emit = defineEmits<{ choose: [value: string] }>();
const labelId = useId();

const type = computed(() => productOptionType(props.option));
const entries = computed(() =>
  props.option.values.map((entry) => ({
    value: entry.value,
    label: entry.label,
    disabled: entry.disabled,
  })),
);

// A native radio checks itself when pressed. Once the choice is reported, the
// group goes back to showing the value it is given, which a caller that holds
// the selection may not have changed.
const group = ref<HTMLElement | null>(null);
function onSwatch(value: string) {
  emit("choose", value);
  void nextTick(() => {
    for (const input of group.value?.querySelectorAll<HTMLInputElement>("input") ?? []) {
      input.checked = input.value === props.value;
    }
  });
}
</script>

<template>
  <div
    v-if="type === 'select'"
    class="block-product-header__option block-product-header__option--select"
  >
    <Select
      :label="option.label"
      :options="entries"
      :model-value="value ?? ''"
      :disabled="disabled"
      @value-change="(next: string) => emit('choose', next)"
    />
  </div>
  <div
    v-else-if="type === 'swatch'"
    class="block-product-header__option block-product-header__option--swatch"
  >
    <p class="block-product-header__option-label text-emphasis-body-medium">
      <span :id="labelId">{{ option.label }}</span
      ><span
        v-if="value !== undefined"
        class="block-product-header__option-value"
        aria-hidden="true"
        >{{ productOptionValueLabel(option, { [option.name]: value }) }}</span
      >
    </p>
    <div
      ref="group"
      class="block-product-header__swatches"
      role="radiogroup"
      :aria-labelledby="labelId"
    >
      <label v-for="entry in option.values" :key="entry.value" class="block-product-header__swatch">
        <input
          class="block-product-header__swatch-input"
          type="radio"
          :name="option.name"
          :value="entry.value"
          :checked="entry.value === value"
          :disabled="disabled || entry.disabled"
          @change="onSwatch(entry.value)"
        />
        <span
          class="block-product-header__swatch-chip"
          aria-hidden="true"
          :style="
            entry.color != null ? { '--block-product-header-swatch': entry.color } : undefined
          "
        />
        <span class="block-product__sr">{{ entry.label }}</span>
      </label>
    </div>
  </div>
  <div v-else class="block-product-header__option block-product-header__option--button">
    <!-- The control carries the same words as its name, so these are for the eye. -->
    <p class="block-product-header__option-label text-emphasis-body-medium" aria-hidden="true">
      {{ option.label }}
    </p>
    <SegmentedControl
      :aria-label="option.label"
      :items="entries"
      :model-value="value ?? ''"
      :disabled="disabled"
      @value-change="(next: string) => emit('choose', next)"
    />
  </div>
</template>

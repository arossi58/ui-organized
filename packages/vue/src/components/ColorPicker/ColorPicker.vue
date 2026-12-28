<!--
  A swatch trigger and a teleported picker surface.

  Label / helper / error chrome comes from the shared `.field` layout, so the
  control lines up with every other form field; the trigger and the popup are
  color-specific.
-->
<script setup lang="ts">
import ClientTeleport from "../../ClientTeleport.vue";
import { computed, ref, shallowRef, useAttrs } from "vue";
import { ColorPicker as ArkColorPicker, parseColor } from "@ark-ui/vue";
import { clsx } from "clsx";
import {
  CONTROL_ICON_SIZE,
  CONTROL_TEXT_CLASS,
  INITIAL_NOTATION,
  MACHINE_FORMAT,
  colorPickerStyles,
  formatOklch,
  toParsableColor,
  type ColorNotation,
} from "@ui-organized/core";
import { definedOnly } from "../../props.js";
import Icon from "../Icon/Icon.vue";
import FieldError from "../FieldError/FieldError.vue";
import FormatInputs from "./FormatInputs.vue";
import { toRgba, type ColorLike } from "./channelFields.js";
import type { ColorPickerProps } from "./ColorPicker.types.js";
// The shared field chrome, ahead of this component's own sheet, which may override it.
import "@ui-organized/core/components/Field/Field.css";
import "@ui-organized/core/components/ColorPicker/ColorPicker.css";
import { glyph } from "../../icons/glyph.js";

const DEFAULT_COLOR = "#000000";

/**
 * Checkerboard cell size for the alpha grid.
 *
 * Passed explicitly rather than left to Ark's default so the number is visible
 * in the template rather than hidden in the library. It stays a raw value: a
 * checker cell is a perceptual constant for reading transparency, not a brand
 * value that should shift with the spacing scale.
 */
const TRANSPARENCY_CELL = "12px";

defineOptions({ inheritAttrs: false });
// Every boolean forwarded to Ark below must default to `undefined`. Vue casts an
// absent Boolean prop to `false`, and `definedOnly` then forwards that as a
// deliberate choice — `open: false` in particular means "controlled and closed"
// and pins the picker shut forever. See ../../props.ts.
const props = withDefaults(defineProps<ColorPickerProps>(), {
  defaultValue: DEFAULT_COLOR,
  // Defaulted, as in the React library. Left undefined the machine picks its own
  // format from the value, so a picker handed `hsl(...)` announced and submitted
  // in a notation the caller never asked for.
  format: "rgba",
  showEyeDropper: true,
  showFormatInputs: true,
  size: "md",
  open: undefined,
  defaultOpen: undefined,
  required: undefined,
  disabled: undefined,
  readOnly: undefined,
});
const emit = defineEmits<{
  "update:modelValue": [value: string];
  valueChange: [value: string];
  valueChangeEnd: [value: string];
  "update:open": [open: boolean];
  openChange: [open: boolean];
}>();

const attrs = useAttrs();
const isInvalid = computed(() => !!props.error);
const errorMessage = computed(() => (typeof props.error === "string" ? props.error : undefined));
const iconSize = computed(() => CONTROL_ICON_SIZE[props.size]);
/* Which notation the picker's fields are showing. Local, because it is a way
   of reading the color rather than a property of it — see `format`. */
const inputFormat = ref<ColorNotation>(INITIAL_NOTATION[props.format]);

/* Every string this component hands back goes through here, so a reader
   switching the fields to OKLCH cannot change the shape of what the consumer
   receives. `toString` covers the notations the color object knows; OKLCH is
   the one it does not. `hex` and `oklch` run on an rgba machine (#218). */
function toEmitted(color: ColorLike): string {
  return props.format === "oklch" ? formatOklch(toRgba(color)) : color.toString(props.format);
}
/** True when the machine's own value string is already the notation we emit. */
const emitsMachineFormat = computed(() => MACHINE_FORMAT[props.format] === props.format);

/* The color behind the string last emitted. Hex drops alpha and OKLCH rounds,
   so a `v-model` that hands that string straight back must get this color, not
   a re-parse of the string: otherwise the alpha slider snaps back to opaque on
   every move, since its hex never changes. */
const held = shallowRef<{ text: string; color: ColorLike }>();
function toColor(value: string) {
  return held.value?.text === value ? held.value.color : parseColor(toParsableColor(value));
}

const rootClass = computed(() =>
  clsx(colorPickerStyles({ size: props.size, variant: props.variant }), attrs.class as string),
);

/* The machine's value is a parsed `Color`, not a string — passing a string
   throws. Coerced in here and back out through `toEmitted`, the same boundary
   conversion `Select` does for `string ↔ string[]`. */
const rootProps = computed(() =>
  definedOnly({
    modelValue: props.modelValue != null ? toColor(props.modelValue) : undefined,
    defaultValue: parseColor(toParsableColor(props.defaultValue)),
    format: MACHINE_FORMAT[props.format],
    open: props.open,
    defaultOpen: props.defaultOpen,
    required: props.required,
    disabled: props.disabled,
    readOnly: props.readOnly,
    // Withheld from the machine for a notation it cannot hold, so its hidden
    // input never submits one the caller did not ask for. See the template.
    name: emitsMachineFormat.value ? props.name : undefined,
  }),
);

function onValueChange(details: { value: ColorLike }) {
  const value = toEmitted(details.value);
  held.value = { text: value, color: details.value };
  emit("update:modelValue", value);
  emit("valueChange", value);
}
function onValueChangeEnd(details: { value: ColorLike }) {
  emit("valueChangeEnd", toEmitted(details.value));
}
/**
 * A typed edit, which is a finished interaction: it reports an end as well as a
 * change — unlike a drag, which reports many changes and one end when the
 * pointer lifts. The change itself comes from the machine, which emits
 * `value-change` when `setValue` moves it.
 */
function commitField(api: { setValue: (next: ColorLike) => void }, next: ColorLike) {
  api.setValue(next);
  emit("valueChangeEnd", toEmitted(next));
}

function onOpenChange(details: { open: boolean }) {
  emit("update:open", details.open);
  emit("openChange", details.open);
}
</script>

<template>
  <ArkColorPicker.Root
    :class="rootClass"
    v-bind="rootProps"
    :invalid="isInvalid"
    :positioning="{ placement: 'bottom-start', gutter: 4 }"
    @value-change="onValueChange"
    @value-change-end="onValueChangeEnd"
    @open-change="onOpenChange"
  >
    <ArkColorPicker.Label v-if="label" class="field__label">
      {{ label }}
      <span v-if="required" class="field__required" aria-hidden="true" />
    </ArkColorPicker.Label>

    <ArkColorPicker.Control class="color-picker__control">
      <ArkColorPicker.Trigger :class="[CONTROL_TEXT_CLASS[props.size], 'color-picker__trigger']">
        <span class="color-picker__swatch-well">
          <ArkColorPicker.TransparencyGrid :size="TRANSPARENCY_CELL" class="color-picker__grid" />
          <ArkColorPicker.ValueSwatch class="color-picker__value-swatch" />
        </span>
        <!--
          The trigger reads the value in the notation this component emits, not
          the one the picker's fields happen to be showing, so it always matches
          the string `value-change` carries. Ark can render every notation but
          OKLCH, which needs its own text.
        -->
        <template v-if="variant !== 'swatch-only'">
          <ArkColorPicker.Context v-if="format === 'oklch'" v-slot="api">
            <ArkColorPicker.ValueText class="color-picker__value-text">
              {{ formatOklch(toRgba(api.value as ColorLike)) }}
            </ArkColorPicker.ValueText>
          </ArkColorPicker.Context>
          <ArkColorPicker.ValueText v-else :format="format" class="color-picker__value-text" />
        </template>
      </ArkColorPicker.Trigger>
    </ArkColorPicker.Control>

    <!--
      Vue has no Ark Portal component — Teleport is built into the framework,
      and Ark Vue relies on it rather than shipping its own.
    -->
    <ClientTeleport :to="container ?? 'body'">
      <!--
        The positioner class must stay a plain string literal — the
        overlay-stacking test scans for it, and a clsx() call here silently
        unregisters the layer. Conditional classes go on the popup.
      -->
      <ArkColorPicker.Positioner class="color-picker__positioner">
        <!--
          Ark gives the content role="dialog", which needs a name, and this
          popup has no title to take one from. Without this it reaches a screen
          reader as an unnamed dialog (axe aria-dialog-name).
        -->
        <ArkColorPicker.Content
          class="color-picker__popup"
          :aria-label="label ? `${label} color picker` : 'Color picker'"
        >
          <ArkColorPicker.Area class="color-picker__area">
            <ArkColorPicker.AreaBackground class="color-picker__area-bg" />
            <ArkColorPicker.AreaThumb class="color-picker__thumb" />
          </ArkColorPicker.Area>

          <div class="color-picker__sliders">
            <div class="color-picker__slider-row">
              <ArkColorPicker.ChannelSlider channel="hue" class="color-picker__channel-slider">
                <ArkColorPicker.ChannelSliderTrack class="color-picker__channel-track" />
                <ArkColorPicker.ChannelSliderThumb class="color-picker__thumb" />
              </ArkColorPicker.ChannelSlider>
              <ArkColorPicker.EyeDropperTrigger
                v-if="showEyeDropper"
                class="color-picker__eyedropper"
              >
                <Icon :name="glyph('pipette')" :size="iconSize" />
              </ArkColorPicker.EyeDropperTrigger>
            </div>

            <ArkColorPicker.ChannelSlider channel="alpha" class="color-picker__channel-slider">
              <ArkColorPicker.TransparencyGrid
                :size="TRANSPARENCY_CELL"
                class="color-picker__grid"
              />
              <ArkColorPicker.ChannelSliderTrack class="color-picker__channel-track" />
              <ArkColorPicker.ChannelSliderThumb class="color-picker__thumb" />
            </ArkColorPicker.ChannelSlider>
          </div>

          <ArkColorPicker.Context v-if="showFormatInputs" v-slot="api">
            <FormatInputs
              :format="inputFormat"
              :color="api.value as ColorLike"
              :disabled="disabled"
              :read-only="readOnly"
              :container="container"
              @format-change="inputFormat = $event"
              @commit="(next) => commitField(api, next)"
            />
          </ArkColorPicker.Context>

          <ArkColorPicker.SwatchGroup
            v-if="swatches && swatches.length > 0"
            class="color-picker__swatches"
          >
            <ArkColorPicker.SwatchTrigger
              v-for="swatch in swatches"
              :key="swatch"
              :value="swatch"
              class="color-picker__swatch-trigger"
            >
              <ArkColorPicker.Swatch :value="swatch" class="color-picker__swatch" />
            </ArkColorPicker.SwatchTrigger>
          </ArkColorPicker.SwatchGroup>
        </ArkColorPicker.Content>
      </ArkColorPicker.Positioner>
    </ClientTeleport>

    <span v-if="helperText && !isInvalid" class="field__description">{{ helperText }}</span>
    <FieldError v-if="isInvalid && errorMessage" :message="errorMessage" />
    <!-- The input is the form value and carries no visible label of its own, so
         without a name it is announced as an unlabelled textbox. -->
    <ArkColorPicker.HiddenInput :aria-label="label ?? 'Color'" />
    <!--
      Ark's hidden input carries the machine's own notation, which is the
      submitted value for the three formats the machine can hold. Hex and OKLCH
      it cannot, so for those the name is withheld from the machine (see
      `rootProps`) and given to an input that writes what this component says it
      emits. Ark's input stays either way: the machine finds it by id to track
      form resets.
    -->
    <ArkColorPicker.Context v-if="!emitsMachineFormat && name" v-slot="api">
      <input type="hidden" :name="name" :value="toEmitted(api.value as ColorLike)" />
    </ArkColorPicker.Context>
  </ArkColorPicker.Root>
</template>

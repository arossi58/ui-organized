<!--
  One step in a Trace. With the default slot, its title opens and closes it, and
  a running step opens on its own until the reader takes over. React's
  TraceStep renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs } from "vue";
import { Collapsible as ArkCollapsible } from "@ark-ui/vue";
import { clsx } from "clsx";
import {
  TRACE_ICON_SIZE,
  TRACE_STEP_STATUS_LABELS,
  TRACE_TEXT_CLASS,
  traceStepOpen,
  traceStepStyles,
} from "@ui-organized/core";
import CollapsibleContent from "../Collapsible/CollapsibleContent.vue";
import CollapsibleTrigger from "../Collapsible/CollapsibleTrigger.vue";
import Icon from "../Icon/Icon.vue";
import Spinner from "../Spinner/Spinner.vue";
import { glyph } from "../../icons/glyph.js";
import type { TraceStepProps } from "./Trace.types.js";
import "@ui-organized/core/components/Collapsible/Collapsible.css";
import "@ui-organized/core/components/Trace/Trace.css";

defineOptions({ inheritAttrs: false });
// `open` defaults to `undefined`, not Vue's `false` for an absent Boolean: false
// would be "controlled and closed".
const props = withDefaults(defineProps<TraceStepProps>(), {
  status: "done",
  open: undefined,
  defaultOpen: false,
});
const emit = defineEmits<{
  "update:open": [open: boolean];
  openChange: [open: boolean];
}>();
const slots = defineSlots<{ default?: () => unknown }>();
const attrs = useAttrs();

const CHECK = glyph("check");
const ERROR = glyph("alert-circle");
const CHEVRON = glyph("chevron-down");

// The reader's own choice, once they've made one. Until then a running step
// opens and a finished one closes.
const userOpen = ref<boolean | null>(null);
const resolved = computed(
  () => props.open ?? traceStepOpen(props.status, userOpen.value, props.defaultOpen),
);
const rootClass = computed(() =>
  clsx(traceStepStyles({ status: props.status }), attrs.class as string | undefined),
);
const said = computed(() => `, ${props.statusLabel ?? TRACE_STEP_STATUS_LABELS[props.status]}`);
const titleClass = clsx("trace-step__title", TRACE_TEXT_CLASS.title);
const descriptionClass = clsx("trace-step__description", TRACE_TEXT_CLASS.description);

function onOpenChange(details: { open: boolean }) {
  userOpen.value = details.open;
  emit("update:open", details.open);
  emit("openChange", details.open);
}
</script>

<template>
  <ArkCollapsible.Root v-if="slots.default" as-child :open="resolved" @open-change="onOpenChange">
    <li :class="rootClass" v-bind="{ ...$attrs, class: undefined }">
      <span class="trace-step__marker" aria-hidden="true"
        ><span class="trace-step__glyph"
          ><Spinner v-if="status === 'running'" size="sm" decorative /><Icon
            v-else-if="status === 'error'"
            :name="ERROR"
            :size="TRACE_ICON_SIZE" /><Icon
            v-else-if="icon"
            :name="icon"
            :size="TRACE_ICON_SIZE" /><span
            v-else-if="status === 'pending'"
            class="trace-step__dot" /><Icon v-else :name="CHECK" :size="TRACE_ICON_SIZE" /></span
      ></span>
      <div class="trace-step__body">
        <CollapsibleTrigger class="trace-step__header"
          ><span :class="titleClass"
            >{{ title }}<span class="trace-step__sr">{{ said }}</span></span
          ><Icon :name="CHEVRON" :size="TRACE_ICON_SIZE" class="trace-step__chevron"
        /></CollapsibleTrigger>
        <p v-if="description != null" :class="descriptionClass">{{ description }}</p>
        <CollapsibleContent class="trace-step__panel"><slot /></CollapsibleContent>
      </div>
    </li>
  </ArkCollapsible.Root>
  <li v-else :class="rootClass" v-bind="{ ...$attrs, class: undefined }">
    <span class="trace-step__marker" aria-hidden="true"
      ><span class="trace-step__glyph"
        ><Spinner v-if="status === 'running'" size="sm" decorative /><Icon
          v-else-if="status === 'error'"
          :name="ERROR"
          :size="TRACE_ICON_SIZE" /><Icon
          v-else-if="icon"
          :name="icon"
          :size="TRACE_ICON_SIZE" /><span
          v-else-if="status === 'pending'"
          class="trace-step__dot" /><Icon v-else :name="CHECK" :size="TRACE_ICON_SIZE" /></span
    ></span>
    <div class="trace-step__body">
      <div class="trace-step__header">
        <span :class="titleClass"
          >{{ title }}<span class="trace-step__sr">{{ said }}</span></span
        >
      </div>
      <p v-if="description != null" :class="descriptionClass">{{ description }}</p>
    </div>
  </li>
</template>

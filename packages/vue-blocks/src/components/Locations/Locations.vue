<!--
  The places a business can be found: a card each, with its address, its
  details and a link, beside or under a map the caller supplies. Slots:
  `actions` and `map`.

  The places are a list, each named by a heading one level below the
  section's, with its address in an `<address>`. The map's frame is a group
  named by `mapLabel`. When `selectable`, each name is a toggle button
  (`aria-pressed`) that says which place the map should show; the block marks
  that place and leaves moving the map to the caller. React's Locations
  renders the same markup.
-->
<script setup lang="ts">
import { computed, ref, useAttrs, useId } from "vue";
import { Card, DescriptionList, DescriptionListItem } from "@ui-organized/vue";
import {
  blockGridStyles,
  blockLocationsStyles,
  cx,
  locationKey,
  locationsColumns,
  locationsGridded,
  resolveLocation,
} from "@ui-organized/blocks-core";
import { BlockHost } from "../../internal/BlockHost.js";
import { hostAttrs, namedByCaller } from "../../internal/host.js";
import BlockHeader from "../../internal/BlockHeader.vue";
import BlockLink from "../../internal/BlockLink.vue";
import Section from "../Section/Section.vue";
import type { LocationsProps } from "../../types.js";
import { useBlockSlots } from "../../internal/slots.js";

defineOptions({ inheritAttrs: false });
useBlockSlots(["actions", "map"]);
const props = withDefaults(defineProps<LocationsProps>(), {
  headingLevel: 2,
  layout: "split",
  mapPosition: "end",
  selectable: false,
  defaultSelected: null,
  mapLabel: "Map",
  align: "start",
  as: "section",
});
const emit = defineEmits<{
  "update:selected": [id: string];
  locationActivate: [id: string];
}>();
const slots = defineSlots<{ actions?: () => unknown; map?: () => unknown }>();
const attrs = useAttrs();
const titleId = useId();

const hasTitle = computed(() => props.title != null);
// One level under the section's title, or the section's own level without one.
const nameLevel = computed(() =>
  hasTitle.value ? Math.min(props.headingLevel + 1, 6) : props.headingLevel,
);
const mapFirst = computed(() => props.layout === "stacked" || props.mapPosition === "start");

const ownSelected = ref<string | null>(props.defaultSelected);
const chosen = computed(() =>
  props.selectable
    ? resolveLocation(
        props.locations,
        props.selected !== undefined ? props.selected : ownSelected.value,
      )
    : null,
);
function activate(id: string) {
  if (props.selected === undefined) ownSelected.value = id;
  emit("update:selected", id);
  emit("locationActivate", id);
}

// Read at render: whether a slot is given isn't reactive.
const host = () =>
  hostAttrs(
    attrs,
    blockLocationsStyles({
      layout: props.layout,
      mapPosition: props.mapPosition,
      align: props.align,
      map: !!slots.map,
    }),
    hasTitle.value && !namedByCaller(attrs) ? { "aria-labelledby": titleId } : {},
  );
const listClass = () =>
  cx(
    locationsGridded(props.layout, !!slots.map) &&
      blockGridStyles({ columns: locationsColumns(props.locations.length), gap: "md" }),
    "block-locations__list",
  );
</script>

<template>
  <Section :as="as" :tone="tone" :padding="padding" :width="width" v-bind="host()">
    <div class="block-locations__layout">
      <BlockHeader
        v-if="title != null"
        :title-id="titleId"
        :align="align"
        :title="title"
        :description="description"
        :heading-level="headingLevel"
      >
        <template v-if="slots.actions" #actions><slot name="actions" /></template>
      </BlockHeader>
      <div class="block-locations__body">
        <div
          v-if="slots.map && mapFirst"
          class="block-locations__map"
          role="group"
          :aria-label="mapLabel"
        >
          <slot name="map" />
        </div>
        <ul :class="listClass()">
          <li
            v-for="location in locations"
            :key="locationKey(location)"
            :class="
              cx('block-location', chosen === locationKey(location) && 'block-location--selected')
            "
          >
            <Card padding="none" class="block-location__card">
              <div class="block-location__body">
                <BlockHost
                  :tag="`h${nameLevel}`"
                  class="block-location__name text-strong-heading-small"
                  ><button
                    v-if="selectable"
                    type="button"
                    class="block-location__select"
                    :aria-pressed="chosen === locationKey(location)"
                    @click="activate(locationKey(location))"
                  >
                    {{ location.name }}</button
                  ><template v-else>{{ location.name }}</template></BlockHost
                >
                <address
                  v-if="location.address != null && location.address.length > 0"
                  class="block-location__address text-default-body-medium"
                >
                  <span
                    v-for="(line, index) in location.address"
                    :key="index"
                    class="block-location__line"
                    >{{ line }}</span
                  >
                </address>
                <DescriptionList
                  v-if="location.details != null && location.details.length > 0"
                  size="sm"
                  class="block-location__details"
                >
                  <DescriptionListItem
                    v-for="(detail, index) in location.details"
                    :key="index"
                    :term="detail.label"
                    ><a
                      v-if="detail.href != null"
                      class="block-location__detail-link"
                      :href="detail.href"
                      >{{ detail.value }}</a
                    ><template v-else>{{ detail.value }}</template></DescriptionListItem
                  >
                </DescriptionList>
                <div v-if="location.action != null" class="block-location__action">
                  <BlockLink :link="location.action" :link-as="linkAs" intent="link" />
                </div>
              </div>
            </Card>
          </li>
        </ul>
        <div
          v-if="slots.map && !mapFirst"
          class="block-locations__map"
          role="group"
          :aria-label="mapLabel"
        >
          <slot name="map" />
        </div>
      </div>
    </div>
  </Section>
</template>

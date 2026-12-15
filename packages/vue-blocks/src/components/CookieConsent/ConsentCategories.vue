<!--
  A CookieConsent's categories: a Switch each, with what it is for under it.
  A required category's switch is on and disabled. The block draws the one
  list in whichever dialog holds it.
-->
<script setup lang="ts">
import { Switch } from "@ui-organized/vue";
import type { Consent, ConsentCategory } from "../../types.js";

defineProps<{ categories: ConsentCategory[]; consent: Consent }>();
const emit = defineEmits<{ toggle: [id: string, allowed: boolean] }>();
</script>

<template>
  <ul class="block-cookie-consent__categories">
    <li v-for="category in categories" :key="category.id" class="block-cookie-consent__category">
      <Switch
        :label="category.label"
        :checked="consent[category.id] === true"
        :disabled="category.required === true"
        @checked-change="(allowed: boolean) => emit('toggle', category.id, allowed)"
      />
      <p
        v-if="category.description != null"
        class="block-cookie-consent__category-description text-default-body-small"
      >
        {{ category.description }}
      </p>
    </li>
  </ul>
</template>

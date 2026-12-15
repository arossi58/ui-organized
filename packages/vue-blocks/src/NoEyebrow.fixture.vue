<script setup lang="ts">
// Type test, run by `vue-tsc --noEmit` (the package's typecheck): no block
// takes an `eyebrow` since 6.4.0. Undeclared, a Vue component would take one
// as an attribute and draw it on its root, so the blocks declare it as
// `never`, and passing one is a type error. Each line below must fail to
// type check, or its `@vue-expect-error` is itself the error.
import {
  Awards,
  Contact,
  FAQ,
  Pricing,
  ProductHeader,
  ResourcePage,
  SplitSection,
} from "./index.js";
</script>

<template>
  <!-- @vue-expect-error no block takes an eyebrow -->
  <Awards title="Won" :items="[]" eyebrow="Awards" />
  <!-- @vue-expect-error no block takes an eyebrow -->
  <FAQ title="Questions" :items="[]" eyebrow="Help" />
  <!-- @vue-expect-error no block takes an eyebrow -->
  <Pricing title="Plans" :tiers="[]" eyebrow="Pricing" />
  <!-- @vue-expect-error no block takes an eyebrow -->
  <SplitSection title="Split" eyebrow="Split" />
  <!-- @vue-expect-error no block takes an eyebrow -->
  <Contact title="Talk" :fields="[]" eyebrow="Contact" />
  <!-- @vue-expect-error no block takes an eyebrow -->
  <ProductHeader title="Lamp" :price="{ amount: '$1' }" add-label="Add" eyebrow="Lamps" />
  <!-- @vue-expect-error no block takes an eyebrow -->
  <ResourcePage title="Doc" eyebrow="Docs" />
</template>

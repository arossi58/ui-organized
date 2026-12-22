<script setup lang="ts">
// #220: React's camelCase slot names reach a block's kebab-case slots from a
// compiled template too, whose slots are flagged as compiled and, behind a
// `v-if`, dynamic. Mounted by slots.test.ts; `vue-tsc --noEmit` (the package's
// typecheck) checks the camelCase names, and a scoped one's scope, against each
// block's `BlockSlots`.
import { BillingOverview, LogoCloud } from "./index.js";

defineProps<{ label: string; withPayment: boolean }>();
</script>

<template>
  <BillingOverview :plan="{ name: 'Team', price: '$48', period: 'per month' }">
    <template #planActions
      ><button class="change">{{ label }}</button></template
    >
    <template v-if="withPayment" #paymentActions><button class="pay">Update card</button></template>
  </BillingOverview>
  <LogoCloud :logos="[{ name: 'Ottermill', logo: '/ottermill.svg' }]">
    <template #itemLogo="{ item, index }"
      ><img :src="String(item.logo)" :data-index="index" alt=""
    /></template>
  </LogoCloud>
</template>

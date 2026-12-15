<!-- src/App.vue -->
<script setup lang="ts">
import { ref } from 'vue'
import { Button, Card, IconProvider, Input } from '@ui-organized/vue'
import { iconConfig } from './theme/icons'
import { currentMode, toggleMode } from './mode'
// uiorg:with table
import TableDemo from './extras/TableDemo.vue'
// uiorg:end
// uiorg:with charts
import ChartsDemo from './extras/ChartsDemo.vue'
// uiorg:end
// uiorg:with blocks
import BlocksDemo from './extras/BlocksDemo.vue'
// uiorg:end

const mode = ref(currentMode())
</script>

<template>
  <!-- icon-style, not style: Vue reserves `style` for inline CSS -->
  <IconProvider
    :library="iconConfig.library"
    :icon-style="iconConfig.style"
    :stroke-adjustment="iconConfig.strokeAdjustment"
    :base-size="iconConfig.baseSize"
    :base-stroke="iconConfig.baseStroke"
  >
    <header class="site-header">
      <span class="text-strong-body-large">My app</span>
      <Button
        intent="ghost"
        :icon="mode === 'dark' ? 'sun' : 'moon'"
        :aria-label="mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'"
        @click="mode = toggleMode()"
      />
    </header>

    <main class="site-main">
      <h1 class="text-strong-heading-large">Welcome</h1>
      <p class="text-default-body-medium">
        Edit src/App.vue to build your app. To restyle all of it, replace src/theme/ with a
        Theme Builder export.
      </p>

      <Card>
        <Input label="Email" placeholder="you@example.com" />
        <Button intent="primary">Save</Button>
      </Card>
      <!-- uiorg:with table -->

      <TableDemo />
      <!-- uiorg:end -->
      <!-- uiorg:with charts -->

      <ChartsDemo />
      <!-- uiorg:end -->
      <!-- uiorg:with blocks -->

      <BlocksDemo />
      <!-- uiorg:end -->
    </main>
  </IconProvider>
</template>

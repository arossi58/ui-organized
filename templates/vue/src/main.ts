// src/main.ts
import { createApp } from 'vue'

import '@ui-organized/tokens/variables.css'  // 1. token baseline
import '@ui-organized/vue/styles.css'        // 2. component styles
// uiorg:with table
import '@ui-organized/vue-table/styles.css'   // after the component styles
// uiorg:end
// uiorg:with charts
import '@ui-organized/vue-charts/styles.css'  // after the component styles
// uiorg:end
// uiorg:with blocks
import '@ui-organized/vue-blocks/styles.css'  // after the component styles
// uiorg:end
import './theme/theme.css'                   // 3. your theme, last so it wins
import './style.css'                         // 4. your own layout

import '@ui-organized/vue/icons/lucide'      // registers your icon set
import { registerIcons } from '@ui-organized/vue/icons/lucide'
import { Moon, Sun } from '@lucide/vue'

registerIcons({ Moon, Sun })

import App from './App.vue'

createApp(App).mount('#app')

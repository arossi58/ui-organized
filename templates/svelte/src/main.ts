// src/main.ts
import { mount } from 'svelte'

import '@ui-organized/tokens/variables.css'  // 1. token baseline
import '@ui-organized/svelte/styles.css'     // 2. component styles
// uiorg:with table
import '@ui-organized/svelte-table/styles.css'   // after the component styles
// uiorg:end
// uiorg:with charts
import '@ui-organized/svelte-charts/styles.css'  // after the component styles
// uiorg:end
// uiorg:with blocks
import '@ui-organized/svelte-blocks/styles.css'  // after the component styles
// uiorg:end
import './theme/theme.css'                   // 3. your theme, last so it wins
import './app.css'                           // 4. your own layout

import '@ui-organized/svelte/icons/lucide'   // registers your icon set
import { registerIcons } from '@ui-organized/svelte/icons/lucide'
import { Moon, Sun } from '@lucide/svelte'

registerIcons({ Moon, Sun })

import App from './App.svelte'

mount(App, { target: document.getElementById('app')! })

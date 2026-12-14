// src/main.tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { IconProvider } from '@ui-organized/react'

import '@ui-organized/tokens/variables.css'  // 1. token baseline
import '@ui-organized/react/styles'          // 2. component styles
// uiorg:with table
import '@ui-organized/react-table/styles'   // after the component styles
// uiorg:end
// uiorg:with charts
import '@ui-organized/react-charts/styles'  // after the component styles
// uiorg:end
// uiorg:with blocks
import '@ui-organized/react-blocks/styles'  // after the component styles
// uiorg:end
import './theme/theme.css'                   // 3. your theme, last so it wins
import './index.css'                         // 4. your own layout

import '@ui-organized/react/icons/lucide'    // registers your icon set
import { registerIcons } from '@ui-organized/react/icons/lucide'
import { Moon, Sun } from 'lucide-react'

registerIcons({ Moon, Sun })

import { iconConfig } from './theme/icons'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <IconProvider {...iconConfig}>
      <App />
    </IconProvider>
  </StrictMode>,
)

import { getTheme, setTheme } from '@ui-organized/tokens'

export type Mode = 'light' | 'dark'

/**
 * The mode on screen. `uiorg theme sync` pins your theme's default mode on
 * <html> (src/index.html). A theme that follows the OS pins nothing, so ask the OS.
 */
export function currentMode(): Mode {
  if (document.documentElement.hasAttribute('data-theme')) {
    return getTheme() === 'dark' ? 'dark' : 'light'
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Flip light and dark. `setTheme` also stores the choice: call `initTheme()` in main.ts to restore it on load. */
export function toggleMode(): Mode {
  const next: Mode = currentMode() === 'dark' ? 'light' : 'dark'
  setTheme(next)
  return next
}

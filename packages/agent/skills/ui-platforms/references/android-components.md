# Android components

Current Material 3, Expressive included. Bracketed names are pages: `{{design}} guide android <name>`. Sizes in dp.

## No longer recommended

| Don't start with | Use |
| --- | --- |
| Navigation drawer | Expanded navigation rail |
| Segmented button | Connected button group |
| Bottom app bar | Docked toolbar (`FlexibleBottomAppBar`) |
| Medium and large app bars | `MediumFlexibleTopAppBar`, `LargeFlexibleTopAppBar` |
| Small FAB, surface FAB, stacked small FABs | FAB, FAB menu |
| Assist and suggestion chips | Extra-small square button, outlined or elevated |
| `NavigationBar`, `NavigationRail` (baseline) | `ShortNavigationBar`, `WideNavigationRail` |

developer.android.com still shows drawers and older app bars. Follow the table for new work.

## Actions

- **Buttons** `(buttons)`: filled, tonal, elevated, outlined, text. One filled per screen. Small is the default:
  40 high, 16 side padding, 20 icon. Label 1 to 3 words, sentence case, never wrapped. Elevated only over busy
  backgrounds. Pressing squares the corners; a selected toggle swaps round and square.
- **Icon buttons** `(icon-buttons)`: 32, 40 (default), 56, 96, 136 high. Outlined icon off, filled icon on.
- **Button groups** `(button-groups)`: standard gaps 18, 12, 8, 8, 8 from extra-small up. Connected gap 2, only
  for toggles. No text or standard icon buttons inside. Overflow at the end, don't wrap.
- **Split button** `(split-button)`: 2 gap, menu 4 below it.
- **FAB** `(floating-action-button, extended-fab)`: 56, 80 or 96, 16 margins. One per screen, for the main
  constructive action. Hide it, never disable it. No badge. Bottom trailing corner until expanded, then top of
  the rail. Extended FAB collapses on scroll and never joins a floating toolbar.
- **FAB menu** `(fab-menu)`: 2 to 6 labelled items, 56 close button. Never from an extended FAB.

## Bars and navigation

- **App bar** `(app-bars)`: 1 or 2 actions, at most one filled or tonal. More go in a toolbar, not an overflow
  menu. Long titles wrap to 2 lines in a flexible bar, never truncate.
- **Toolbar** `(toolbars)`: 64 high. Docked is full width; floating sits 16 from the sides, 24 if vertical. Not on
  screen with a navigation bar.
- **Navigation bar** `(navigation-bar)`: `ShortNavigationBar`, 64 high, 3 to 5 destinations, always labelled. Items stack on
  compact, sit side by side on medium. Filled icon when active. Under 3, use tabs.
- **Rail** `(navigation-rail)`: `WideNavigationRail`, 3 to 7 destinations, FAB on top. Don't hide the collapsed rail.
- **Tabs** `(tabs)`: up to 4 fixed, else scrollable with the first tab 52 in. No swipeable content inside.
- **Search** `(search)`: contained style. 56 high, 360 to 720 wide. Full screen on compact, docked above.

## Overlays

- **Dialog** `(dialogs)`: 280 to 560 wide, 28 corners, 24 padding. At most 2 actions, confirm last. No third
  "Learn more". Title says what happens, not "Are you sure?". Full-screen dialogs on compact only.
- **Bottom sheet** `(bottom-sheets)`: compact and medium, up to 640 wide, 28 top corners. Modal opens at half
  height or less. Tapping the 48 handle steps through heights.
- **Side sheet** `(side-sheets)`: up to 400 wide, trailing edge. Modal on compact, standard from medium.
- **Menu** `(menus)`: vertical menus for new work. Disable unavailable items, don't remove them. No switches or
  buttons inside, no gaps if it scrolls. Compose has no submenus.
- **Snackbar** `(snackbar)`: one at a time. With an action it stays until acted on or dismissed; without, 4 to 10
  seconds. One text action, no icon, above the FAB and bar.

## Input and content

- **Text fields** `(text-fields)`: filled or outlined, never both. 20 between fields, 16 side padding. The label
  always shows; the error replaces the supporting text and says how to fix it. Set `KeyboardOptions` (type and
  `imeAction`) and the `contentType` semantic, so the keyboard and autofill fit.
- **Slider** `(sliders)`: 16 track by default, 44 tall handle.
- **Chips** `(chips)`: filter and input only. 12 corners, full when selected, 8 apart, 20 characters at most.
- **Switch** `(switch)`: 52 by 32, acts at once. For two opposing options use a connected group.
- **Checkbox, radio** `(checkbox, radio-button)`: checkboxes for related lists. Radio for 5 or fewer, one
  always selected.
- **Lists** `(lists)`: 56, 72 or 88 rows, top-aligned from 88. Segmented corners 4 inside, 16 outside. Gaps for
  contained items, dividers for plain ones. A trailing icon is status; use an icon button to act.
- **Badges** `(badges)`: small dot, or up to 4 characters with the plus. Hide once its destination is selected.
- **Progress** `(loading-indicator, progress-indicators)`: under 200ms nothing, to 5s a loading indicator (48),
  over 5s a progress indicator. Don't turn one into the other. Linear needs its 4 stop dot if track contrast is
  under 3:1.
- **Time and date** `(time-pickers, date-pickers)`: scroll picker inline, dial in a modal, typed input always
  offered.
- Compose calls the Expressive style of chips and time pickers "vibrant".

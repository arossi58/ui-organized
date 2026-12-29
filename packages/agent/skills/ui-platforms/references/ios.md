# iOS and iPadOS: every screen

A summary of Apple's Human Interface Guidelines. Words in brackets are their pages: `{{design}} guide ios <word>` opens one.
Choosing a control: [ios-components.md](ios-components.md). iPhone Duo, iPad windows, widgets,
icons, payments: [ios-system.md](ios-system.md).

## Navigation (tab-bars) (sidebars) (split-views)

- Tabs are places, never actions. Keep them few: extras fall into a More tab. One-word labels,
  filled symbols.
- Keep the tab bar visible when people go deeper; only a modal covers it. Don't disable or hide a
  tab. Say why it's empty.
- iPhone: the bar floats at the bottom. With an accessory such as a mini player it can shrink on
  scroll (`tabBarMinimizeBehavior`). iPad: it sits near the top and can share a row with the toolbar.
- iPad: start with a tab bar. More areas: `.tabViewStyle(.sidebarAdaptable)`. Sidebar only:
  `NavigationSplitView`. Show the sidebar by default, two levels at most.
- Split views need regular width. Keep the selected row highlighted in each pane.

## Toolbars (toolbars)

- Leading: Back, then title. Trailing: search, More, primary action. Three groups at most.
- One prominent action, trailing: `ToolbarItem(placement: .confirmationAction)`.
- Back and Close are the standard symbols, not words. Other items: symbols without circles. Keep
  text buttons in a separate group from symbols.
- Titles stay under 15 characters and never repeat the app name. Large titles shrink on scroll.
- No custom bar background or tinted items. Content supplies the colour.

## Search (search-fields) (searching)

| Need | Place it |
| --- | --- |
| Browse and discover | Search tab with a landing page |
| Find fast, then go back | Search tab as a button: opens the keyboard at once |
| Key to this screen | Bottom toolbar |
| Bottom content must stay clear, or no bottom bar | Top toolbar |
| Filter one list | Inline, above that list |
| iPad | Trailing end of the toolbar, or top of the sidebar it filters |

Search while people type, start with the widest scope, and let people clear history.

## Layout (layout) (scroll-views) (status-bars)

- Decide by size class, never by device, orientation or screen size. Keep the same features at
  every size.
- Backgrounds and scrolling content run under bars. Text and controls stay inside the safe area and
  system margins.
- Separate floating controls from content with the automatic scroll edge effect, not a solid fill.
  One per view, only where content scrolls beneath.
- Put frequent controls in the middle or lower half, within thumb reach. (designing-for-ios)
- Don't nest scroll views of the same direction. Show part of the next item as a cue.
- Never hide the status bar for good.

## Type (typography)

Default sizes in points. Weight is Regular, except Headline (Semibold).

| Style | Size/leading | Emphasized | At AX5 |
| --- | --- | --- | --- |
| largeTitle | 34/41 | Bold | 60 |
| title | 28/34 | Bold | 58 |
| title2 | 22/28 | Bold | 56 |
| title3 | 20/25 | Semibold | 55 |
| headline, body | 17/22 | Semibold | 53 |
| callout | 16/21 | Semibold | 51 |
| subheadline | 15/20 | Semibold | 49 |
| footnote | 13/18 | Semibold | 44 |
| caption | 12/16 | Semibold | 43 |
| caption2 | 11/13 | Semibold | 40 |

- Nothing below 11pt. Avoid Ultralight, Thin and Light.
- Use text styles. Custom fonts: `.custom(_:size:relativeTo:)`, and honour Bold Text.
- When `dynamicTypeSize.isAccessibilitySize`: stack rows, use fewer columns, scale meaningful icons,
  don't truncate.

## Colour (color) (dark-mode) (accessibility)

- Contrast: 4.5:1 up to 17pt; 3:1 from 18pt or when bold. Aim for 7:1 with custom colours.
- A custom colour needs light, dark, and increased-contrast versions of both, even in an app with
  one appearance: Liquid Glass adapts. Test with Increase Contrast and Reduce Transparency on.
- Never let colour carry meaning alone; add text, a shape or an icon.
- No light/dark switch in the app. Follow the system.
- `systemBackground` for plain views, `systemGroupedBackground` for grouped lists. Custom
  backgrounds lose the lighter dark-mode shade sheets get.
- Don't copy system colour values, or use the accent colour on text that isn't tappable.

## Liquid Glass (materials) (color)

- For controls and navigation only. Never on cards, rows or backgrounds: use `.ultraThinMaterial`
  to `.thickMaterial` there.
- Standard bars, sheets and controls already have it. Add `glassEffect` to very few custom controls.
- Regular by default. Clear only over photos or video, with a 35% dark layer if they're bright.
- Tint one primary action's background, not its label. Over colourful content, keep bars monochrome.

## Touch (accessibility) (gestures) (buttons)

- Targets 44x44pt; 28x28 is the floor. Leave about 12pt around controls with a bezel, 24pt around
  those without.
- Every gesture has a visible control too. Edge swipe adds to Back, never replaces it.
- Reserved: three-finger swipe and shake (undo), three-finger pinch (copy, paste).

## VoiceOver and motion (voiceover) (motion) (accessibility)

- Label every symbol-only control, hide decoration, group an image with its caption, mark headings,
  announce changes. Give each screen its own title.
- Don't dismiss messages on a timer.
- No custom motion on frequent actions. Let people interrupt it. With Reduce Motion: fade, don't
  slide, and drop bounce, depth and animated blur.

## In SwiftUI

- Grow a hit area with `.contentShape` and padding. Rows: `.accessibilityElement(children: .combine)`. Swipe actions
  need an `.accessibilityAction` twin.
- `ViewThatFits` picks a layout by room. `safeAreaInset` holds a custom bottom bar. `sensoryFeedback` plays haptics.
- Wrap newer APIs in `if #available`, with the older look as the fallback.

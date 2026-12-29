---
name: ui-platforms
description: Native and device conventions for iOS, Android, React Native, Flutter, macOS, Windows, Electron, Tauri and mobile web. Use when UI targets a phone, tablet or desktop app.
---

# Platforms

A brand shows in colour, type, content and tone. Navigation, gestures, system controls and
text sizing belong to the platform.

Read only the reference for the platform in the profile. For iOS and Android, start with the first file named, and open
the others when the work reaches them:

| Platform | Read |
| --- | --- |
| iOS, iPadOS, SwiftUI, UIKit | [ios.md](references/ios.md), then [ios-components.md](references/ios-components.md) for choosing controls, [ios-system.md](references/ios-system.md) for foldables, widgets, notifications, payments |
| Android, Compose | [android.md](references/android.md), then [android-components.md](references/android-components.md), [android-system.md](references/android-system.md) |
| React Native, Expo | [references/react-native.md](references/react-native.md) |
| Flutter | [references/flutter.md](references/flutter.md) |
| macOS, Windows, Electron, Tauri, keyboard-heavy web apps | [references/desktop.md](references/desktop.md) |
| A website or PWA on phones | [references/mobile-web.md](references/mobile-web.md) |

React Native and Flutter ship to both phones, so also read the iOS or Android file when a
question is about that platform's conventions.

## The official guidelines decide

Apple's Human Interface Guidelines and Google's Material Design 3 change every year. The references are a summary.
Before you choose a navigation structure, a system control, a size, or anything new this year, open the page:

```
{{design}} guide ios tab-bars badge          the parts of that page about badges
{{design}} guide android navigation-bar      guidelines, measurements and accessibility
{{design}} guide android                     every topic
```

- Name the page when you recommend or change something because of it: "HIG, Alerts: at most three buttons".
- If the page can't be reached, use the reference and say you couldn't check it.
- When the brand's system and the platform disagree, the platform wins on navigation, gestures, system controls,
  text sizing and permissions. The brand wins on colour, type, shape and tone. Say so when it matters.
- One design for both phones shares content and flow. Each gets its own navigation, controls and sheets.

## What native work usually misses

- **It has to run.** Include the permission text and declarations the feature needs, such as `NSCameraUsageDescription` or
  `POST_NOTIFICATIONS`. Without them the button is missing or the app closes.
- **Look at it.** Use a simulator, an emulator or previews. With only a Mac and SwiftUI, see [ios-pictures.md](references/ios-pictures.md).
- **Wide windows get structure**, not stretched cards. A list with details becomes list and detail side by side at the
  platform's width.
- **Pinned bars** hold one action and a short status. At the largest text sizes and in short windows, let them scroll.
- **Lists keep their identity.** A row keyed by "now" is a new row on each redraw, and the screen reader loses its place.
  Key dates by day, and items by their own id.
- **Scheduled reminders** survive reopening the app: leave alone one that's due but not delivered, replace the rest, and
  clear those for finished items.

## Moving a design between sizes

| | Phone | Tablet | Desktop |
| --- | --- | --- | --- |
| Input | Thumb, one hand | Touch, pencil, keyboard | Pointer and keyboard |
| Target | 44pt iOS, 48dp Android | The same | 24px or more, usually 32 |
| Navigation | Bottom tabs, stack | Sidebar or rail | Sidebar, menus, shortcuts |
| Hover | None | Sometimes | Yes, never required |
| Overlay | Sheet, full screen | Popover, side sheet | Dialog, popover, panel |
| List and detail | Two screens | Side by side | Side by side |
| Sessions | Short, interrupted | Longer | Long, many windows |

- Phones aren't small desktops. Decide what this device is for, and lead with that.
- Desktop isn't a wide phone. Use the space for context, and add shortcuts, multi-select and
  right-click menus.
- Never depend on hover, right-click, long-press or a gesture alone.

## Tokens across platforms

Share decisions, not code: one source of tokens, exported to each platform's own form (CSS
variables, asset catalogue, `ColorScheme`, a theme object). UI Organized's components are for the
web. In a native app, use its token values and roles with native components, and don't try to
render its web components. Keep role names the same everywhere, so `content-secondary` means one thing.

Test on a real or simulated device, at the largest text size, in dark mode, and in landscape.

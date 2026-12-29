# Pictures of SwiftUI screens without a simulator

A simulator is better: use it if there is one. Otherwise `shots.sh` compiles the app's views for the Mac and saves a
picture of each. It changes nothing in the app. It handles one target without packages, on a Mac with Xcode.

1. Write a file outside the app's folder that says what to draw, with the app's own store and sample data:

```swift
import SwiftUI
@MainActor func shots() async -> [Shot] {
    let store = AppStore()
    await store.load()
    return Shot.every("today", tall: 1300) { RootView().environment(store) }   // light, dark, small phone, largest text, iPad
        + [Shot("clash", .init(width: 393, height: 1600)) { BookingView(clashing: true).environment(store) }]
}
```

2. Run it with the app's folder, that file, and a folder for the pictures:

```
zsh {{skills}}/ui-platforms/scripts/shots.sh Sources shots.swift pictures
```

   Many pictures take a while: `SHOTS_SECONDS=300` in front allows more time. `#if DEBUG` code is included.

3. Open every picture. Draw each main screen, and also the empty, failed and busy ones. Look for text cut off or
   crowded, two loud buttons, stretched cards on iPad, colours that fail in dark, and a screen that could belong to any app.
   Fix, then draw them again.

Never change the app to suit a picture. If a screen can't be drawn, say so.

Call `Shot` inside `NavigationStack { }` for a screen that expects one.

## What these pictures can't tell you

- **All of large text.** The Mac doesn't scale iOS text, so the largest-text picture swaps SwiftUI's text styles for
  Apple's largest sizes. Wrapping and stacking are true to life. Titles in bars, custom fonts, `@ScaledMetric` and UIKit text
  stay small, so check those in the code, and say it was a stand-in.
- **Bars.** Tab bars, toolbars and Liquid Glass are the Mac's, or missing. Selected rows look inactive, and icons may take
  the Mac's accent colour. Don't fix those.
- **Touch, VoiceOver, the camera, the keyboard and rotation.** Those need a device or a simulator.

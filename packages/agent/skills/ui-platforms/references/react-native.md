# React Native

**Structure**
- Use the project's own primitives (Text, Button, theme hook) before React Native's. Every screen
  going through one `Text` is how type and Dynamic Type stay right.
- Colours come from the theme hook or `useColorScheme`, never literals in `StyleSheet`.
- The navigator's native stack and tabs, so gestures, headers and large titles are the system's.
- `react-native-safe-area-context` for insets. Pad scroll content with `contentContainerStyle`,
  not a wrapper.
- `Platform.select` for real differences in convention, not for fixing layout bugs.

**Touch**
- `Pressable` with a pressed style, plus `hitSlop` to reach 44pt or 48dp.
- `accessibilityRole`, `accessibilityLabel` and `accessibilityState` on anything pressable that isn't
  just text. `accessible` groups a row into one stop.
- Don't set `allowFontScaling={false}`. Cap with `maxFontSizeMultiplier` in tight chrome only.
- On every field: `autoComplete`, `inputMode` and `enterKeyHint`.
- Keep fields above the keyboard with the navigator's or `react-native-keyboard-controller`'s
  handling. `keyboardShouldPersistTaps="handled"` in forms.

**Lists**
- `FlashList`, or `FlatList` with stable keys. Never `.map` inside a `ScrollView` for a long or
  unknown list.
- Keep rows light: memoised, primitive props, handlers that don't change, images sized to the row.

**Motion**
- Reanimated on the UI thread with Gesture Handler. Animate `transform` and `opacity`.
- `useReducedMotion`.

**Images**
- `expo-image` or an equivalent with caching and a placeholder. Always give dimensions or `aspectRatio`.

**Details that go wrong**
- Text must be inside `Text`. `{count && <X />}` crashes on 0, so use `count > 0`.
- Android clips shadows and overflow differently. `boxShadow` on the new architecture, `elevation` before it.
- Check on a small Android phone. That's where layouts and performance fail first.

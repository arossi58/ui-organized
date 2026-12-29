# Flutter

- **Theme**: `Theme.of(context).colorScheme` and `.textTheme`. App-specific tokens go in a
  `ThemeExtension`. No `Color(0xFF…)` or `Colors.*` in widgets.
- **Component themes** (`filledButtonTheme`, `inputDecorationTheme`) change a component everywhere.
  Don't repeat `style:` at each use.
- **Text** from `textTheme`, letting `MediaQuery.textScalerOf(context)` apply. Don't clamp it globally.
- **Adaptive**: `LayoutBuilder` or `MediaQuery.sizeOf` with the 600 and 840 breakpoints:
  `NavigationBar`, then `NavigationRail`, then a drawer. `.adaptive` constructors for switches,
  progress and dialogs where iOS should feel native.
- **Targets** 48dp. `IconButton` gives that. `InkWell` or `GestureDetector` need padding.
- **Semantics**: `tooltip` on every `IconButton`, `Semantics(button: true, label: …)` around custom
  tappables, `MergeSemantics` on rows, `ExcludeSemantics` for decoration, `semanticLabel` on images.
- **Prefer `InkWell` to `GestureDetector`** for taps: it brings focus, hover and ripple. Add
  `FocusableActionDetector` for keyboard on desktop and web.
- **Layout**: `SafeArea` around content, `Expanded` and `Flexible` in rows, `Wrap` for chips. An
  overflow stripe means text needs `Expanded` or the design needs a wrap.
- **Fields**: `keyboardType`, `textInputAction`, and `autofillHints` inside an `AutofillGroup`.
- **Lists**: `ListView.builder` or slivers with `const` children. `itemExtent` for uniform rows.
- **Motion**: implicit animations first (`AnimatedContainer`, `AnimatedSwitcher`). Check
  `MediaQuery.disableAnimationsOf(context)`.
- **Android back**: `PopScope`. **iOS**: keep the edge swipe by using the standard page routes.

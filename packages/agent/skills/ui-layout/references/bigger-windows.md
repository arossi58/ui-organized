# From phone to tablet, foldable and desktop window

A phone app on a tablet or in a Mac window is the same app with more shown at once. Same places, same names, same
abilities. Work from the window's width, never the device or its orientation: windows are resized, folded and split.

## How each phone screen grows

| On a phone | With room | At about |
| --- | --- | --- |
| Bottom tabs | Android: rail beside the page. iPad: tabs at the top, or a sidebar. Web: side navigation | 600dp, regular width, 900px |
| List, then detail | Both, side by side. The list keeps 320 to 400, the detail takes the rest | 840dp, regular width, 900px |
| Detail with facts below | Facts move beside it, 320 to 360 wide | The same |
| Sheet about this screen | Side panel if it's used while working. Popover if it's a quick choice | The same |
| Full-screen form | Dialog or form sheet up to about 560. A long form stays a page | 600dp, regular width |
| One column of cards | As many columns as fit at 240 to 320 each | Any width |
| One day of a schedule | Several days or people | 840dp and up |
| Two-line rows | The same rows, or a table if people compare | 1000 and up |
| Button at the bottom, full width | Its natural width, beside what it acts on | 600 and up |

**Spread, don't stretch.** What a phone splits across tabs or segments comes together: the choices beside the table behind them, a
record's warnings, history and actions in columns. A full-width phone list on an iPad is unfinished.

Two panes when each still has room for its content at a large text size. If either gets under 300, go back to one.

## What must survive a resize

- **Where they are.** With a record open, narrowing shows the record, with Back to the list. Widening shows both, with the row marked.
- **Nothing open yet**: the second pane shows the first item if opening is harmless, or says what to choose. Never blank.
- **What they typed**, the scroll position of each pane, and what's playing.
- **Back**: with one pane it returns to the list. With two there's nothing to go back to, so there's no arrow.
- **Focus** stays on the same control, or moves to the pane that now holds it.

## Heights

Phones on their side and small windows are short. Under 480dp high, use one pane, no large title and no second bar. Partly folded,
keep controls and text off the fold: content above, controls below.

## With a pointer and keyboard

Tablets get them too. Tab moves between panes and arrows move in the list. Hover helps but isn't needed, right-click
repeats the row's menu, common actions have shortcuts, and panes can be resized by drag and by key.

## Built in, so don't write it

| | SwiftUI | Compose |
| --- | --- | --- |
| List and detail | `NavigationSplitView`, which becomes a stack by itself. Bind the selection, and give the detail a `ContentUnavailableView` | `NavigableListDetailPaneScaffold` |
| Main and side | `.inspector(isPresented:)`, a sheet when narrow | `NavigableSupportingPaneScaffold` |
| Places | `.tabViewStyle(.sidebarAdaptable)` | `NavigationSuiteScaffold` |
| Grid | `LazyVGrid` with `.adaptive(minimum: 240)` | `LazyVerticalGrid(GridCells.Adaptive(240.dp))` |
| Read the width | `horizontalSizeClass`, `ViewThatFits`. Never `UIDevice` or `UIScreen` | `currentWindowAdaptiveInfo()` |
| Limit a column | `.frame(maxWidth: 640)`, inside a full-width scroll view | `Modifier.widthIn(max = 640.dp)` |

React Native: `useWindowDimensions`, and render list and detail from one route with the chosen id. Flutter: `LayoutBuilder`
at 600 and 840, choosing between one pane and a `Row` of two. On the web, [app-frame.md](app-frame.md) has the CSS.

Pages: `{{design}} guide ios split-views`, `ios layout`, `ios windows`, `android list-detail`, `android supporting-pane`,
`android breakpoints`.

## Check it

Phone, phone on its side, half a tablet, a whole tablet, and a window dragged slowly between them with a record open. At
each, one thing leads, no line of text runs the whole width, and nothing you could do on the phone has gone.

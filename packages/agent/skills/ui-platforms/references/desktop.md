# Desktop

**What people expect from any desktop app**
- Everything common has a shortcut, shown in its menu and tooltip. Cmd on macOS, Ctrl elsewhere.
- Undo, copy, paste, select all, find and close work where they'd be expected.
- Selection: click, Shift-click for a range, Cmd or Ctrl-click to add, arrows to move.
- Right-click menus on objects, repeating actions available elsewhere.
- Windows remember size, position and panel widths. Set a sensible minimum size and handle it.
- Resizable panels with keyboard support, and a double-click to reset.
- Denser than touch: 28 to 32px rows and controls, 13 to 14px interface text.
- Drag and drop where files or objects move, always with another way to do it.
- Progress and notifications go through the system when the window isn't in front.

**macOS**
- Every command is in the menu bar. Settings is Cmd+comma. Closing a window doesn't quit.
- Default button on the right, answering Return. Escape cancels.
- Toolbar and title bar share a row. Sidebars are translucent and collapsible.

**Windows**
- Caption buttons on the right at their standard size, with snap layouts working on the maximise button.
- Default button on the left of Cancel. Alt reaches menus.
- Test at 125% and 150% scaling, and in high contrast (`forced-colors`).

**Native Windows, Qt, JavaFX and Compose Desktop**
- WinUI: Fluent controls, `ThemeResource` brushes, never hex. Mica on the window, `AutomationProperties.Name`
  on icon buttons, `AccessKey` for menus. WPF and Avalonia: `DynamicResource` in styles, not per control.
- Qt: colours from `QPalette` or one QML theme object, layouts instead of fixed geometry, `accessibleName`.
- JavaFX: looked-up colours on `.root`, layout panes, `accessibleText`. Compose: `MaterialTheme`, `contentDescription`.
- The scanner doesn't read XAML, QML or FXML. Review those by eye, and run the app.

**Electron and Tauri**
- Custom title bar: `-webkit-app-region: drag` in Electron, `data-tauri-drag-region` in Tauri. Mark the
  controls inside as not draggable, and leave room for the traffic lights or caption buttons.
- `user-select: none` on interface chrome, never on content. System cursor, not a hand, on buttons.
- Use native menus, dialogs, notifications and file pickers.
- Follow the system's theme, accent and reduced-motion settings as they change.
- Hide the page's web habits: no visible reload, no blue link flashes, no rubber-band scroll of the shell.
- Show the window when its first frame is ready.

**Keyboard-heavy web apps**
- Don't take over browser shortcuts. Offer a list of yours under `?`.
- Single-letter shortcuts can be turned off, and never fire while typing.

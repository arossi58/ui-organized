# iOS and iPadOS: choosing a control

Words in brackets are pages: `{{design}} guide ios <word>`.

## Which one

| Need | Use | SwiftUI |
| --- | --- | --- |
| Choices about an action just taken | Action sheet | `confirmationDialog` |
| Something people must know now | Alert | `alert` |
| A short, separate task | Sheet | `sheet` |
| Media, or editing in many steps | Full screen | `fullScreenCover` |
| A few options, regular width only | Popover | `popover` |
| Commands tied to a button | Pull-down menu, 3 or more items | `Menu` |
| One of a short list | Pop-up menu | `Picker` + `.menu` |
| One of a medium or long list | Wheel, near its field | `Picker` + `.wheel` |
| One of a very long list | List, with an index | `List` |
| Related views, 5 or fewer on iPhone | Segmented control | `Picker` + `.segmented` |
| On or off, in a list row | Switch | `Toggle` |
| On or off, elsewhere | Button that changes background | `Toggle` + `.button` |

## Buttons (buttons)

- One or two prominent buttons per view: `.glassProminent` or `.borderedProminent`. Show preference
  by style, not size: buttons in a set match in size.
- Never make a destructive button the prominent or default one.
- Custom buttons need a pressed state and a 44x44pt hit area.
- Labels start with a verb, in title case. An icon alone only if everyone knows it.
- Slow action: put the spinner in the button and change the label ("Checking out...").

## Alerts (alerts)

- Title, optional message, three buttons at most. Title says what happened, in two lines or fewer.
  Never "Error".
- Name buttons by result: Delete, Erase. No Yes or No; OK only for pure information. The safe exit
  is always "Cancel".
- Likely choice trailing, or on top in a stack. Cancel leading, or at the bottom, and never the
  default.
- No alert at launch, for plain information, or for common actions people can undo, even deletes.
- Red only for a destructive result people didn't ask for. If they chose Empty Trash, that button
  isn't red.

## Action sheets (action-sheets)

- For intentional actions with options, four buttons at most with Cancel. Destructive choice at the top, Cancel at the bottom. Title
  on one line. No scrolling.
- Menus are the reverse: people open them, and destructive items go last.

## Sheets (sheets) (modality)

- Cancel leading, Done trailing. Done needs Cancel or Back beside it. Never show all three.
- One sheet at a time: close the first before opening another.
- Swipe down must work. With unsaved changes, ask in an action sheet (UIKit:
  `presentationControllerDidAttemptToDismiss`) instead of silently blocking it.
- `.medium` is about half height. Offer it with `.large` to reveal more; alone it can't expand.
  Compose sheets use `.large` only.
- Resizable sheets show a grabber: `.presentationDragIndicator(.visible)`.
- To keep the view behind usable: `.presentationBackgroundInteraction`.
- iPad: page or form sheet.

## Popovers (popovers)

- Not in compact width: use a sheet. One at a time, with only an alert above it. Never for warnings.
- A tap outside saves. Only Cancel discards.

## Menus (menus) (context-menus) (pull-down-buttons)

- Title-case verbs without articles. Add an ellipsis if more input follows.
- Icons on all items in a group or none, and only where the meaning is clear.
- Submenus: one level, about five items.
- Unavailable items: dim them in menus, hide them in context menus.
- Context menus repeat actions found elsewhere: about three groups. An item gets a context menu or
  an edit menu, not both.
- Confirm a destructive menu item: action sheet on iPhone, popover on iPad.

## Lists (lists-and-tables)

- Chevron opens the next level. The info button only shows details about the row.
- No A to Z index beside trailing controls such as chevrons.
- Selecting rows needs edit mode. Mostly images: use a grid.

## Toggles and segments (toggles) (segmented-controls)

- Keep the switch green unless the accent colour stands out as clearly. Show state by more than
  colour.
- Segments: nouns, equal widths, text or images but not both. Not for app sections; those are tabs.

## Dates and numbers (pickers) (steppers) (sliders)

- `DatePicker`: `.compact` when space is tight, `.graphical` for a calendar, `.wheel` for wheels.
- Offer coarser minutes (say 15) when exact ones don't matter; the step must divide 60.
- A stepper doesn't show its value, so show it. Add a field for big changes.
- Volume uses the system volume view, never a slider.

## Text entry (text-fields) (entering-data) (virtual-keyboards)

- Keep a visible label; placeholders vanish. Add a Clear button. Set `keyboardType`,
  `textContentType` and `submitLabel`.
- Check an email when focus leaves; check a new user name or password before it does.
- Passwords: `SecureField`, never prefilled.
- Enable Next only when required fields are filled.
- Keep fields visible above the keyboard (UIKit: keyboard layout guide).

## Progress (progress-indicators) (loading)

- Show how much is left when you can. Don't swap a spinner for a bar midway.
- Show placeholders at once. Skip vague labels like "Loading". Offer Cancel if stopping is safe.
- Pull to refresh adds to automatic updates, never replaces them.

## Page controls (page-controls)

- Centred at the bottom, for ordered pages, about 10 at most. Leave dots uncoloured; use two dot
  images at most. Hide the scroll indicator on that axis.

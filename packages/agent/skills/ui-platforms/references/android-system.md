# Android system surfaces

Bracketed names are pages: `{{design}} guide android <name>`. "Targeting 36" means the app's target API level.

## Notifications (notifications)

- Title 30 characters, one line, no app name. Text 40, and it doesn't repeat the title.
- Up to 3 actions expanded; none that only repeats the tap. Media: 3 collapsed, 5 expanded with artwork, 6
  without. Conversations use `MessagingStyle` with direct reply; calls use `CallStyle`.
- Tapping opens the exact item, not the home screen. Dismiss stale ones. Group several, and make each child
  read on its own.
- The large icon is round for a person, square otherwise, never your logo.
- One channel per kind of message. HIGH only for what needs action now; DEFAULT makes a sound; LOW and MIN don't.
- Set the lock screen level: public, private or secret.
- From Android 13 the user must consent. Show your own dismissable explainer in context first. If they dismiss it,
  don't open the system prompt. Media sessions and call apps are exempt.
- A foreground service notification can't be dismissed, so give it a stop action.
- Never send: ads (Play bans them), rating requests, greetings, "we miss you", errors that fix themselves, or
  anything before first launch.

## Live updates (live-updates)

For something the user started that has a clear end: a ride, a delivery, a route. Not for recommendations, content
bundled from several apps, or bespoke visuals. Alert for "driver arrived", not for a new arrival time. Label each
step. Show time in the same format on the status chip and the card.

## Widgets (widgets, widget-layouts, widget-setup)

- One main use case. Fill the grid cells edge to edge with no outer padding; misalignment gets widgets removed.
- Resize by breakpoints. Set `targetCellWidth` and `targetCellHeight` for phone and tablet separately.
- Use the system corner radius, colour roles, dynamic colour, and light and dark. Buttons are at least 48dp.
- Ask for setup on placement only if the widget is empty without it, in 1 or 2 screens. Leaving setup early still
  adds the widget, with a way to finish.
- The picker preview matches the real layout and size. Show 6 to 8 variations at most; colours and shapes are
  settings, not separate widgets. `(widget-setup)`
- Offer pinning after a relevant task, without blocking it.
- Cars don't scroll: put the best content first.
- Targeting 37, bitmaps over 6 x screen width x height bytes throw an exception. `(android-17)`

## Picture in picture (picture-in-picture)

- Video apps should have it; navigation may. Show only the content and hide every control you drew.
- Android 12 and up: `setAutoEnterEnabled(true)` and `sourceRectHint`. Turn off seamless resizing if it isn't video.
- A new video plays in the existing player, full screen.

## System bars and full screen (system-bars, immersive)

- Status and navigation bars stay transparent or translucent. Set their icon style to contrast with what's behind.
- Hide them only for video, games, reading or calls. One tap brings them back.

## Foldables (postures)

- Three postures: flat, folded, tabletop. Tabletop suits video on top and large controls below.
- Keep text and controls off the hinge, and widen the gutter there. Some devices have two hinges.
- Cover screens can be square: edge to edge, clear of the cameras, one focused job.

## Permissions (quality)

- Ask when the feature is used, never at launch, and say why. Coarse location before fine.
- Prefer a system picker or an intent to a permission. Denied still leaves a working app.
- Targeting 37, local network access needs a permission or a system device picker. Codes in ordinary SMS arrive 3
  hours late, so use SMS Retriever or User Consent. `(android-17)`

## Sign-in and onboarding (passkeys, onboarding)

- One Credential Manager entry point, not a button per method. Passkeys are the default, others under "Other options".
- Explain the benefit first. The button says "Create a passkey". Confirm success. Offer it at sign-up, after a
  password sign-in, on recovery and in settings.
- Account settings list each passkey with its manager's name and icon, created and last used, and "Delete".
- Show value before asking for an account or permission. Tours can be skipped and resumed.

## Settings (settings)

- Don't copy or override device settings. No version, licence or account management in here.
- Called "Settings", last in its menu before Help. Reachable signed out. 15 or more: group into subscreens.
- Labels start with the key word, avoid "Don't" and "Manage", and show the current value beneath.

## Icons (launcher-icon)

Launcher icon as a vector adaptive icon, plus a monochrome version. PNG is for legacy. Splash screens show the app
icon from Android 12.

## Release checks (quality, adaptive-quality)

- Dark and light themes, WebViews included. Lines of 45 to 75 characters. State survives Recents, sleep and rotation.
- Loading over 2 seconds shows progress. Sound starts, or shows it is loading, within 1 second.
- Share through the Android Sharesheet. Autofill hints on sign-in, address and card fields.
- Test in dp: 802x802, 1024x768, 1024x640, 1280x800, 1600x900. Full window, keyboard and mouse.

# iOS and iPadOS: devices and system surfaces

Words in brackets are pages: `{{design}} guide ios <word>`.

## iPhone Duo (designing-for-iphone-duo)

A foldable iPhone. The outer display is compact width, but wider and shorter than other iPhones.
The inner one is regular width.

- Design those two widths with size classes, not one layout per pose. Keep features and state the
  same when it opens.
- Toolbar, tab bar and status bar move to one side, on the outer display and the inner one in
  landscape. Inner portrait keeps normal bars. They stay on that side in right-to-left languages.
  Don't override this. In Split View, each app's controls sit on its own outer edge.
- So left and right insets differ. Use the safe area, never matching fixed padding.
- Give every toolbar item a title and a symbol. Text buttons stay in a horizontal bar, so prefer
  symbols.
- Items overflow from the bottom up. Set priorities (`ToolbarItemVisibilityPriority`). Use the
  system overflow menu, and keep the ellipsis for it.
- Partly folded, the middle is unusable. Use an even number of columns, `NavigationSplitView`, or
  `ArrangementView(primary:secondary:)` for two paired views. Custom views: `ReservedRegion`. Move little.
- These need iOS 27.1, and `ToolbarItemVisibilityPriority` iOS 27. Check with `#available`.

## iPad (windows) (multitasking) (pointing-devices) (the-menu-bar)

- Windows resize freely. Window controls sit at the toolbar's leading edge, so move your buttons
  inward when they appear. No custom window frames.
- Pointer: highlight for grouped glass controls, lift for single ones, hover for large items. Don't
  scale rows. Leave no gaps between bar button hit areas.
- The menu bar is hidden until revealed. Nothing may live only there.

## Widgets (widgets)

- Margins 16pt, or 11pt for tight groups. Text 11pt or larger. Animations up to 2 seconds.
- On a 393x852 screen: small 158x158, medium 338x158, large 338x354.
- Must read in full colour, tinted, clear and Lock Screen monochrome: never rely on colour. Mark
  the background removable for StandBy.
- Tap opens the matching screen. Lock Screen inline has one target. Skip the logo and app-like layouts.
- Not live. Show when data was updated, or use a Live Activity.

## Live Activities and Dynamic Island (live-activities)

- For events with an end, up to 8 hours. No ads, no sensitive details.
- Design compact, minimal, expanded and Lock Screen. In limited width, each compact side and minimal
  fits a 28pt circle.
- Expanded and Lock Screen: 84 to 160pt high. Lock Screen margins 14pt. Text medium weight or heavier.
- Content sits tight to the camera; both compact sides open the same screen. One control at most.
- Alert only for essential updates, with no push for the same news. End it with the event and
  set 15 to 30 minutes on the Lock Screen; otherwise it can linger for 4 hours.

## Notifications (notifications) (managing-notifications)

- No app name, icon or private details in the text. Up to 4 actions, none that only opens the app.
- Time Sensitive: happening now or within an hour, never marketing. Marketing needs its own opt-in
  and an in-app setting.
- Badges count unread notifications only. Don't draw lookalikes.

## App icon (app-icons) (sf-symbols)

- 1024x1024px square, no rounded corners. Layers from Icon Composer, with an opaque background.
- Check default, dark, clear and tinted. Clear and tinted come in light and dark.
- Don't add shadows, highlights or blur: the system does. No SF Symbols, photos, screenshots or
  extra words.

## First run (launching) (onboarding) (privacy) (ratings-and-reviews)

- Launch screen matches the first screen, without text or logo. Restore where people left off.
- Onboarding is short; tutorials can be skipped and don't return. Prefer tips in context. No rating
  or purchase prompts yet.
- Ask permission when the feature is used. Purpose string: one active, specific sentence with a full
  stop.
- A screen before the system prompt has one button, "Continue" or "Next". Never "Allow", never a way
  out. Rewards or lookalike prompts for tracking get rejected.
- Rating: system prompt, after real use. It shows 3 times a year at most.

## Haptics (playing-haptics)

- Notification for results, impact for collisions, selection for changing values. Standard controls
  play their own. Keep them short, rare and optional.

## Accounts (managing-accounts) (sign-in-with-apple)

- Let people look around before signing in. Name the method: "Sign In with Face ID". If people can
  create an account, let them delete it in the app.
- Sign in with Apple: at least 140x30pt, 44pt recommended, margin 1/10 of the height, no smaller than
  other sign-in buttons, visible without scrolling. Use `SignInWithAppleButton`. Custom ones: black
  or white, Apple's logo file, title 43% of the height.
- Then don't ask for a password, or for the real address behind a relay one.

## Payments (apple-pay) (in-app-purchase)

- Digital goods: In-App Purchase. Physical goods, services, donations: Apple Pay.
- Apple Pay: hide it only where the device can't use it. Only the system button, at least 100x30pt
  (140 wide with a verb), margin 1/10 of the height. No smaller than others; right of or above Add
  to Cart. Never disable it: say what's missing after the tap.
- Subscriptions: name, length, full price billed, what follows a trial, restore, terms, privacy.
  Make cancelling easy to find.

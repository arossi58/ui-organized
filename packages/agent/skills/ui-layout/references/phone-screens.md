# Screens in a phone app

For native apps and web apps used on phones. Sizes and control names come from the platform: open `{{design}} guide`
for the bar or sheet you're about to use.

## Structure

- **Tabs hold places, stacks hold depth, sheets hold side tasks.** Most apps need three to five tabs, each with its own
  history. Coming back to a tab shows what was there. Tapping it again goes to its top.
- An app with one job needs no tabs: one home screen and a stack. Settings and account go behind an icon at the top.
- **Push** for going into something. **Sheet** for a short task about this screen. **Full screen** for a task with its own
  steps or a camera. Push and sheet never swap roles between screens.
- Two people's jobs in one app are two sets of tabs, chosen by who signed in. Don't put a role switch among the places.
- The tab bar stays while people go deeper, and leaves for full-screen tasks.

## The parts of one screen

1. **Top bar**: Back, a title that says where they are, one or two actions. A large title only on the first screen of a tab.
2. **The answer**: what they opened it for, visible before any scrolling at the default text size.
3. **The rest**, most used first, in one scrolling column with one margin (16) down both sides.
4. **The main action**: in the bottom third if it's used often or one-handed. In the top bar when it finishes a form.
   After the last field when people should read first.

One pinned thing at the bottom besides the tab bar. It clears the home bar, the last row scrolls clear of it, and it
moves above the keyboard or gets out of its way.

**The job done most, or with the hands full, starts from anywhere**: one low button, large choices, then the form. After saving, it
offers the next one in the round. Presets are quick, and an exact value can still be typed.

## Which screen

| Screen | Arrangement | Usual mistake |
| --- | --- | --- |
| **Today** | The next thing, large, with its action. Then the rest of today by time. Then what's coming | A greeting, a banner and four shortcuts above the actual news |
| **List** | Name and one fact on the left, status or number on the right. Groups with sticky headers. Search under the title | Every row a card with a shadow, so four fit on a screen |
| **Detail** | Picture or key fact, name, status, main action, then sections. Related items last | The action below three screens of description |
| **Pick one of many** | Search, recent, then all. One tap chooses and returns | A wheel or menu with 200 entries |
| **Form** | One column, few fields, right keyboard, next moves on. More than about six: split by topic | Labels that vanish, and a button under the keyboard |
| **Steps** | One question a screen, progress, Back keeps answers, then a summary to check | Progress that lies, or no way to leave and return |
| **Capture**: camera, scan, record | The viewfinder everywhere, one big control low, the result shown at once. Always a way to type it | A scan that fails with no other way |
| **Map** | Map to the edges, a sheet over it at three heights, the chosen place in the sheet | Pins only, with no list |
| **Running task**: timer, trip, checks before a show | It takes the whole screen, without tabs. Two or three huge things, one huge control, pause and end apart. Readable at arm's length, and survives a locked screen | Small controls people press while moving |
| **Conversation** | Newest at the bottom, the box on the keyboard, a way back to the newest | Jumping to the end while they read history |
| **Browse** | Two columns for pictures, one for words. Sideways rows only for a taste, with "See all" | Rows inside rows, where nothing can be found twice |
| **Media** | The work fills the screen, controls fade, a small player stays while they move around | A player that stops on Back |
| **Me and settings** | Grouped rows, account first, the value shown on the row, dangerous ones last | A profile page as the main tab |
| **First run** | Straight to something useful. Ask for each permission when it's needed | Four slides about features |

## Things that decide whether it works

- **Reach**: frequent actions low, rare and dangerous ones out of the thumb's way. Never two opposite actions side by side
  without space.
- **Short phones and large text**: at 320 wide or the largest text, rows stack, side-by-side buttons and grids of tiles go to one column, no word
  breaks in the middle, and nothing pinned covers half the screen.
- **On its side**: 375 high. Bars shrink, sheets go full height, the key fact and the action go side by side.
- **Nothing moves under the thumb**: ticking a row doesn't change its height, and a warning doesn't push the list down after it's
  been closed.
- **Glance, then work**: opened for five seconds, it answers. Opened for five minutes, everything is there.
- **Interrupted**: they come back to the same screen, scroll position and half-written text.

## Names

| | SwiftUI | Compose |
| --- | --- | --- |
| Places | `TabView` with a `NavigationStack` in each `Tab` | `NavigationSuiteScaffold`, one back stack each |
| Screen | `List` or `ScrollView`, `.navigationTitle`, `.toolbar` | `Scaffold`, and pass on its `innerPadding` |
| Side task | `.sheet` with `.presentationDetents` | `ModalBottomSheet` |
| Task with steps | `.fullScreenCover` | A full-screen destination |
| Pinned action | `.safeAreaInset(edge: .bottom)` | `Scaffold(bottomBar =)` with `imePadding()` |

# @ui-organized/agent

A UI design agent for your coding assistant. It builds, reviews and fixes interfaces
in code and in Figma, for web, desktop and mobile, using the design system your
project already has. It knows [UI Organized](https://uiorganized.com) best, and works
with any other.

```sh
npm install -D @ui-organized/agent
npx @ui-organized/agent install
```

Or `npx @ui-organized/agent install --global`, for every project on your machine.

Then restart your assistant and ask for UI work. In Claude Code:

```
@ui-designer review the settings page
@ui-designer build this screen: https://figma.com/design/…
/ui-review src/features/checkout
```

`claude --agent ui-designer` runs a whole session with it.

## What you get

**One agent**, `ui-designer`. Its instructions are short. It looks at your project, picks
the skill the task needs, and loads nothing else.

**Fourteen skills**, each usable on its own:

| Skill | Covers |
| --- | --- |
| `ui-foundations` | Colour, type, spacing, tokens, themes and dark mode |
| `ui-components` | Which component, its states, its API |
| `ui-patterns` | Whole apps, forms, navigation, tables, empty, loading and error states, tasks where a mistake does harm |
| `ui-layout` | App frames, 15 web and 14 phone screen patterns, tablets and resized windows, responsive behaviour, density |
| `ui-accessibility` | Keyboard, screen readers, contrast, WCAG 2.2 AA |
| `ui-motion` | Transitions, scroll effects, GSAP and Motion, gestures, reduced motion |
| `ui-content` | Labels, errors, microcopy, page titles and share previews, localisation |
| `ui-data-viz` | Charts and dashboards |
| `ui-platforms` | iOS and Android by Apple's and Google's own guidelines, React Native, Flutter, desktop apps, mobile web |
| `ui-performance` | Layout shift, slow input, long lists |
| `ui-art-direction` | New pages that need their own character, or that should feel like a reference you give it |
| `ui-figma` | Figma to code, code to Figma, comparing the two |
| `ui-review` | Audits and critiques with recommended fixes, and a finishing pass |
| `ui-learn` | Recurring mistakes, turned into rules |

**A scanner**, `design.mjs`. The agent runs it instead of reading your codebase to find
problems. It reads your own tokens and theme modes, so it can tell you the right token for a
hardcoded value, and which mode a colour pair fails contrast in. In Swift, Kotlin and Android XML it also finds what the
platform's guidelines rule out, such as a locked orientation or a hand-made Apple Pay button. In script it finds animations
nobody cleans up, and movement driven by scroll events.

**A browser check.** `look` opens a page in the Chrome you already have, at phone and desktop width, light
and dark. It measures contrast against the pixels really behind the text, photos and gradients included. It
presses Tab and checks that focus shows, reads the names a screen reader gets, finds what doesn't fit or gets cut off
when someone widens the text spacing, spots colours and sizes your tokens don't have, and saves pictures for the
agent to judge. It tries a short window too, for controls nothing scrolls to, bars that fill the screen and rows hidden behind them.
It loads the page again with reduced motion on, and reports words that never appear and things that still move.
It also catches a phone or email link that goes somewhere other than what it shows. `--compare` marks everything that changed since earlier pictures.

**The platforms' own guidelines.** For iOS and iPadOS the agent works from Apple's Human Interface Guidelines, and for
Android from Material Design 3. It carries a summary of both, foldables and the latest releases included, and
`guide` opens the current official page before it decides on navigation, a control or a size. It names the page it
used, so you can check.

**Pictures of SwiftUI screens.** On a Mac with Xcode, the agent can draw an app's screens without a simulator, in
light and dark, at the largest text size, on small phones and iPad. They're stand-ins for a device, and it says so.

**A theme generator.** Give `theme` a brand colour and it works out the rest in light and dark, with every text,
border and focus colour solved for contrast rather than picked. In a UI Organized project it runs the real
[Theme Builder](https://uiorganized.com) export, so `uiorg theme` applies the result.

## Any theme, any design system

Nothing about UI Organized's look is built in. Tokens come from the stylesheets your project
loads, in every mode they define, including several at once such as brand and light or dark.

- **UI Organized**: `install` also runs `uiorg init`, which adds the MCP server with every
  component's real spec. `--no-mcp` skips it.
- **shadcn/ui, Tailwind, MUI, Chakra, Ant Design, Mantine, Fluent, Carbon, Angular Material and
  others**: detected from your dependencies, with notes on where each keeps its components and theme.
- **Your own**: your components and tokens are the system.

Two limits. Token values are read from CSS, so a theme written in JavaScript, Swift, Kotlin or
Dart is read by the agent, not the scanner. And the scanner reads Swift, Kotlin and Dart but can't
run an app. The agent uses a simulator or emulator if there is one, and says what it couldn't check if not.

## Figma

Connect [Figma's MCP server](https://help.figma.com/hc/en-us/articles/32132100833559) to your
assistant. The agent uses it to read designs, write them and compare them with code.

## Rules it writes for you

When a mistake keeps coming back, the agent proposes a rule with the evidence. If you agree, it's
written to `.claude/rules/`, limited to the folders where the problem occurs, so it costs nothing
elsewhere. It never writes one without asking.

## Using the scanner yourself

```sh
npx @ui-organized/agent profile                       # what the project is built with
npx @ui-organized/agent audit src/features            # findings, worst first
npx @ui-organized/agent audit --changed --fail-on high   # for CI
npx @ui-organized/agent look http://localhost:3000    # the running page
npx @ui-organized/agent look http://localhost:3000 --compare before   # what changed since
npx @ui-organized/agent guide ios tab-bars badge      # Apple's page on tab bars, the parts about badges
npx @ui-organized/agent guide android navigation-bar  # Material's
npx @ui-organized/agent theme --brand "#7a4a21"       # a light and dark theme
npx @ui-organized/agent token "#1a73e8" background    # the closest tokens
npx @ui-organized/agent contrast --color-text --color-surface
npx @ui-organized/agent learn                         # what keeps going wrong
```

`audit` reads source, and `look` reads the running page. Neither can tell you whether a design is good, which is
what the agent's own review is for. `look` needs Chrome, Edge or Chromium, and can't get past a sign-in. To accept
an audit finding, put `design-ignore <rule>: reason` in a comment on that line, or on its own line above.

## What it installs, and where

| Target | Folder | Read by |
| --- | --- | --- |
| `claude` (default) | `.claude/` | Claude Code, Cline, Continue |
| `agents` | `.agents/skills/` | Codex, Cursor, GitHub Copilot, Gemini CLI, Antigravity, OpenCode, Windsurf, Kiro CLI, Roo Code, Kilo Code, Amp, Zed, Factory Droid, Augment, Warp, Junie, Goose |

`--target` also takes those names, such as `--target cursor,claude`. We've run it in Claude Code. For the rest we
follow the folder each documents. The second has skills but no separate agents, so
`ui-designer` is a skill there.

The files are plain Markdown and a few unminified scripts with no dependencies. Two commands open a
network connection. `look` loads the page you name. `guide` reads one page from developer.apple.com, m3.material.io or
developer.android.com, and sends nothing about your project. Read them, commit them, and edit them. Run `install` again after an update: files
you've edited are kept, and `uninstall` keeps them too. Nothing happens on `npm install`
itself, and nothing outside these folders is written except by `uiorg init`, which lists its files.

## Credits

The structure owes a lot to skills others have published: thin skills with references loaded on
demand and findings by `file:line` ([Vercel](https://github.com/vercel-labs/agent-skills)),
separating finding from fixing ([AccessLint](https://github.com/AccessLint/skills)), a searchable
index over loading everything ([UI UX Pro Max](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)),
approval before design decisions ([Bencium](https://github.com/bencium/bencium-marketplace)), and
naming the habits of generated design ([Anthropic](https://github.com/anthropics/skills)), proving a
finding before reporting it ([Ibelick](https://github.com/ibelick/skills)), and cleaning up after
animations ([GSAP](https://github.com/greensock/gsap-skills)). The
guidance and the code here are our own.

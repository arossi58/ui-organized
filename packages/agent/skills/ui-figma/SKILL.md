---
name: ui-figma
description: Move between Figma and code in either direction. Use for any figma.com link, to build a design in code, push UI to Figma, compare the two, or fix a Figma file's components and variables.
---

# Figma and code

| Direction | Read |
| --- | --- |
| A Figma design becomes code | [references/figma-to-code.md](references/figma-to-code.md) |
| Code, or an idea, becomes Figma | [references/code-to-figma.md](references/code-to-figma.md) |
| Which one is right? | Both, then "Comparing" below |

## Tools

You need Figma's own MCP server. Tool names start with `mcp__` and end with the names used here. If
none are available, say so and point to figma.com's MCP setup. Work from a screenshot only if the user
offers one, and say what that costs: values become estimates.

If Figma's tools or server name a skill to load first, such as `figma-use` before writing to a
file, load it. It's newer than this page.

From a URL, `node-id=12-34` is node `12:34`, and the file key follows `/design/`. For a branch, use
the branch's key.

## The mapping is the work

Everything drawn is one of these. Settle which before writing anything:

| In Figma | In code |
| --- | --- |
| Instance of a library component | That component. Variant properties are its props |
| Variable, or a style | The token with the same role |
| Auto layout frame | Flex or grid, with gap and padding from tokens |
| Detached instance, or a shape that looks like a component | The component it's imitating, reported |
| Raw hex or an odd number | The nearest token, reported |
| State variants: hover, pressed, focus | Nothing. The component has them |

**UI Organized:** the `ui-organized` MCP server maps for you. `get_figma_frame` returns a whole frame as
code when it can. Otherwise pass component names to `get_component`, and variable names exactly as
Figma writes them to `get_token`. `found: false` means there's no match, so report it.

**Other systems:** check for Code Connect first (`get_code_connect_map`). Then match by name against
the project's components, and by role against its tokens.

## Comparing

1. Take both: Figma's screenshot and variables, and the running page at the same width and mode.
2. Compare in this order: components, content, structure, tokens, then pixels.
3. Sort each difference into one of three: **code drifted**, **Figma is stale**, or **on purpose**.
   Recent commits and Figma's version history usually say which.
4. Report a table with the difference, which side is right, and the fix. Ask before changing the side
   the user didn't mention.

Don't chase differences in font rendering or half pixels.

## Always

- Report what didn't map: unknown components, unbound values, missing states. That list is useful to
  the designer, and hiding it by approximating isn't.
- Never put a value in code that Figma shows as a variable.
- A Figma file is shared. Say what you'll change before changing or deleting anything you didn't
  create, and put new work on its own page or beside the original.

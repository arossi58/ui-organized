# Any other design system

The method is the same everywhere: find where the truth lives, read it, and match it.
Your memory of a public library is often a version out of date, and says nothing
about this project's customisations.

## Find the truth

1. **Components**: the package's installed types (`node_modules/<pkg>/**/*.d.ts`), or
   the project's own component folder. Read the props of the ones you'll use.
2. **Tokens**: the files `profile` lists beside Tokens or Theme code.
3. **Conventions**: two or three existing screens like the one you're making. Copy
   how they import, compose, name and space things.
4. **Documentation**: Storybook stories, a `DESIGN.md`, or an MCP server listed in the profile.

| System | Components | Theme and tokens | Vary with | Watch for |
| --- | --- | --- | --- | --- |
| shadcn/ui | Project's `components/ui`, owned and editable | CSS variables in the global stylesheet: `--background`, `--primary` | `variant`, `size`, `cn()` | Each background has a `-foreground` partner. Add missing ones with its CLI rather than by hand |
| Tailwind only | Project's own | `@theme` in CSS (v4) or `tailwind.config` (v3) | Utilities | Semantic utilities over raw palette steps |
| MUI | `@mui/material` | `createTheme`, palette and spacing | `variant`, `color`, `sx` with theme keys | `sx={{ color: "text.secondary" }}`, not hex |
| Chakra UI | `@chakra-ui/react` | Semantic tokens in its config | Style props, recipes | v2 and v3 differ a lot, so check the version |
| Ant Design | `antd` | `ConfigProvider` theme tokens | `type`, `size`, `status` | Change tokens, don't override `.ant-*` classes |
| Mantine | `@mantine/core` | `MantineProvider`, `--mantine-*` | `variant`, `size`, `color` | `Styles API` for parts |
| Radix Themes | `@radix-ui/themes` | `<Theme>` props, `--accent-9`, `--gray-11` | `variant`, `size`, `color` | Radix *primitives* are unstyled, a different package |
| Fluent UI | `@fluentui/react-components` | `tokens.*` in `makeStyles` | `appearance`, `size` | v8 and v9 can sit side by side |
| Carbon | `@carbon/react` | Sass and `--cds-*` | `kind`, `size` | Layers decide field and surface colours |
| Polaris, Primer | Their packages | Their CSS variables | Props | Host app conventions win |
| Angular Material | `@angular/material` | Sass theme, `--mat-sys-*` | Directives, density | Import each module or component |
| Vuetify, Prime | Their packages | Theme config | Props, defaults config | Global defaults may already set the prop |
| Material 3 (Compose, Flutter) | Framework | `MaterialTheme.colorScheme`, `Theme.of(context)` | Parameters | See `ui-platforms` |
| SwiftUI | Framework | Asset catalogue, semantic colours | Modifiers, styles | See `ui-platforms` |
| React Native | Project's own, or Paper, Tamagui | Theme object or hook | Props | See `ui-platforms` |

## When there's no system

The project's repeated choices are the system. `{{design}} learn` lists them. Work with
the components and values already used most, and recommend the smallest first step
towards a real one: semantic colour tokens, a spacing scale, then Button and Input.
Don't bring in a library nobody asked for.

## Two systems at once

Usually a migration. Ask which one is the destination, or read it from recent commits,
and use only that in new work.

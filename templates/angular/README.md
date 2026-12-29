# My app

A Angular app set up with [UI Organized](https://uiorganized.com): the components, a theme, and an icon set, already wired together.

```bash
npm install
npm start
```

Then open http://localhost:4200.

## Change the theme

Everything the theme decides lives in `src/theme/`: colours, type, spacing, radius, fonts, icons and the default mode. Swap that folder and the whole app changes. There are two ways to do it, and neither asks you to edit anything else.

**Paste it.** Export a theme from the [Theme Builder](https://uiorganized.com/tools/theme-builder), unzip it, and replace the files in `src/theme/` with the ones in the zip. Then restart `npm start`.

**Or use the CLI**, which checks the theme before it writes anything:

```bash
npx uiorg theme ~/Downloads/my-theme.zip
```

It also takes a pre-made theme by name, with nothing to export: `npx uiorg theme soft`. `npx uiorg theme list` shows all six.

Both work because `npm start` and `npm run build` run `uiorg theme sync` first. It checks `src/theme/`, then writes the theme's font links and default mode into `src/index.html`, between the `uiorg:head` comments. Leave those comments where they are. A theme that is missing tokens stops the build and says which ones, instead of rendering half-styled.

A theme that uses a different icon library (Tabler, say) is the one change that needs more than `src/theme/`: install that library and swap the icon imports in `src/main.ts`. `npx uiorg theme` prints the exact lines.

## Light and dark

The button in the header switches between light and dark (`src/app/mode.ts`). The page opens in the theme's own default mode. The switch remembers the choice in the browser; to restore it when the page opens, call `initTheme()` from `@ui-organized/tokens` first thing in `src/main.ts`. With nothing stored, `initTheme()` follows the operating system's setting rather than the theme's default.

## Where things live

| | |
|---|---|
| `src/theme/` | The theme, exactly as the Theme Builder exports it. Replace it as a whole. |
| `src/main.ts` | The entry. Registers the icons the app uses. |
| `src/app/app.html` | The page. Start here. |
| `src/styles.css` | Your own styles, loaded after the theme so they win over it. |
| `angular.json` | Lists the stylesheets in the order they must load: tokens, components, theme, yours. |
| `src/app/app.config.ts` | Hands `src/theme/icons.ts` to every icon through `provideIconConfig`. |

The stylesheets load in a fixed order: the token baseline, the component styles, then your theme, then your own CSS. The theme comes after the baseline so its values win. Keep that order when you add a stylesheet.

Icons are registered by name in `src/main.ts` (`registerIcons({ ... })`, from `@ng-icons/lucide`). Register each icon you use there, under that library's own name, and only those reach your bundle.
<!-- uiorg:with table -->

## The data table

`src/app/extras/table-demo.ts` shows the data table: sorting, row selection, search and column settings. Delete the file, its two lines in `src/app/app.ts and src/app/app.html`, and its stylesheet in `angular.json`, and you can uninstall `@ui-organized/angular-table`.
<!-- uiorg:end -->
<!-- uiorg:with charts -->

## Charts

`src/app/extras/charts-demo.ts` draws two charts in your theme's chart colours. Every chart type has its own docs page, with the data it takes.
<!-- uiorg:end -->
<!-- uiorg:with blocks -->

## Blocks

`src/app/extras/blocks-demo.ts` puts two page sections under the welcome: a Hero and a FeatureGrid, built from the library's own components and in your theme. Every block has its own docs page, with the props it takes. Delete the file, its lines in `src/app/app.ts` and `src/app/app.html`, and its stylesheet in `angular.json`, and you can uninstall `@ui-organized/angular-blocks`.
<!-- uiorg:end -->

## Learn more

- [Get started](https://uiorganized.com/docs/get-started): what each import does, and why the order matters
- [Theming](https://uiorganized.com/docs/theming): the theme files, modes, and `uiorg theme`
- [Components](https://uiorganized.com/docs): every component, with its props and usage guide

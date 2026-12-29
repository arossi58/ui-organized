# Figma to code

1. **Read the design.** `get_design_context` on the node, with a screenshot. For a big frame, use
   `get_metadata` for the outline, then read one section at a time. `get_variable_defs` lists the
   variables in use.
2. **Treat its code as notes.** The generated markup is written from layers. It isn't this project's code,
   and it's often React and Tailwind whatever the project uses. Take structure and names from it, never
   the markup, the hex or the pixels.
3. **Inventory.** List each distinct component with its variants, and each variable. Resolve every one to
   a real component and token *before* writing. Unresolved ones go on the report.
4. **Work out what isn't drawn.** Designs show one width, one state and tidy content. Decide the rest from
   the system and similar screens: narrow and wide, hover and focus, loading, empty, error, long text,
   other modes. Ask only where the choice changes the product.
5. **Build from the outside in**: page regions, then groups, then components. Follow a neighbouring
   screen for file layout, naming, data and strings.
6. **Assets.** Icons come from the project's icon set by name. Export only real illustrations and photos,
   through Figma's asset tools. Don't redraw them.
7. **Check.** Same width, side by side with the Figma screenshot. Then the widths and modes that weren't
   drawn, then `{{design}} audit <files>`.

**Reading auto layout**

| Figma | CSS |
| --- | --- |
| Fill container | `flex: 1`, or `width: 100%` across |
| Hug | Nothing, or `width: fit-content` |
| Fixed | Usually `max-width`. A true fixed size is rare |
| Space between | `justify-content: space-between` |
| Wrap | `flex-wrap: wrap` |
| Grid | CSS grid |
| Absolute | `position: absolute`. Check it isn't hiding a layout mistake |
| Constraints left and right | `inset-inline: 0` |

A frame 1440 wide means "desktop", not `width: 1440px`.

If the design breaks the system, or an accessibility rule such as contrast, build the version that works,
and say what you changed and why.

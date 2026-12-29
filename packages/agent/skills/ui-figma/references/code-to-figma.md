# Code to Figma

The result should be what a designer on this team would have made: real library components, bound
variables, auto layout and sensible names. A picture of the interface isn't useful.

1. **Find the library.** Search the file's design system for the components and variables the code uses
   (`search_design_system`, `get_libraries`). Look at an existing page for its conventions: section
   layout, naming, frame widths.
2. **Match before drawing.** Each code component gets a library component. Props become variant properties.
   If one is missing in Figma, say so, and ask whether to build it or leave a labelled placeholder.
3. **Build in sections.** One region per step, with a screenshot after each. Long scripts fail halfway and
   leave a mess.
4. **Bind everything.** Fills, strokes, radius, gap and padding to variables. Text to text styles. If the
   variable doesn't exist, report it rather than leaving a raw value.
5. **Real structure.** Auto layout everywhere. Children fill or hug. Resize the frame to check.
6. **Name layers** for what they are. No "Frame 427".
7. **Show the states that matter** beside the main frame: empty, error, phone width, dark mode, using
   variable modes rather than repainting.

**Building a component in Figma**
- Properties match the code's prop names and values, so one word means one thing.
- Variants for structure and emphasis, booleans for parts that show or hide, text and instance-swap
  properties for content.
- Bind colours to the same semantic roles the code reads. Check every variant in every mode.
- Write the code name and import in the description, then connect it with Code Connect.

**Keeping a file healthy.** Look for detached instances, unbound colours and sizes, text without styles, and
components with names that differ from the code. Report counts first, then fix what the user agrees to.

**Tokens in both places.** Decide which side is the source. Export from there, don't edit both by hand.

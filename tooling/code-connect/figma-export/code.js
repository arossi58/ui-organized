/* global figma, __html__ */
/**
 * Writes what `pnpm figma:sync --from <file>` reads: every component set and
 * standalone component in this file, with its key and property definitions, and
 * every local variable's id, key and name.
 *
 * It exists because Figma's REST variables endpoint needs an Enterprise plan and
 * the plugin API reads variables on every plan, and because the UI Organized
 * library downloaded whole over REST is more JSON than Node can parse. Run it in the library file
 * (Plugins → Development → Import plugin from manifest…, pick this folder's
 * manifest.json), then download the result.
 *
 * Which components count matches `libraryComponents` in src/figma/sync.ts: a set
 * or a component that isn't a variant, isn't inside another component, and isn't
 * private (a leading `_`).
 *
 * A component's properties include those of the private parts it exposes (a chart's
 * `_Chart/Caption`: `label`, `description`, `description-text`), read from its
 * default variant, because Figma shows them on the component's own panel and the
 * resolver reads them as its own (`exposedInstances` in src/figma/resolve.ts).
 * An exposed instance of a public component (a block's SectionHeader or Button) is
 * left out: that component is linked in its own right, and its props (`intent`,
 * `size`, `eyebrow`) are not the block's.
 */

figma.showUI(__html__, { width: 440, height: 300 });

function isLibraryComponent(node) {
  if (node.name.startsWith("_")) return false;
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === "COMPONENT" || parent.type === "COMPONENT_SET") return false;
  }
  return true;
}

function definitionsOf(node) {
  const properties = {};
  for (const [name, definition] of Object.entries(node.componentPropertyDefinitions)) {
    properties[name] = definition.variantOptions
      ? { type: definition.type, variantOptions: definition.variantOptions }
      : { type: definition.type };
  }
  return properties;
}

/** Exposed instances directly in `root`, not inside another instance. */
function exposedIn(root) {
  return root.findAll((n) => {
    if (n.type !== "INSTANCE" || !n.isExposedInstance) return false;
    for (let parent = n.parent; parent && parent !== root; parent = parent.parent) {
      if (parent.type === "INSTANCE") return false;
    }
    return true;
  });
}

async function propertiesOf(node) {
  const properties = definitionsOf(node);
  const sample = node.type === "COMPONENT_SET" ? node.defaultVariant : node;
  for (const instance of exposedIn(sample)) {
    const main = await instance.getMainComponentAsync();
    const owner = main && main.parent && main.parent.type === "COMPONENT_SET" ? main.parent : main;
    if (!owner || !owner.name.startsWith("_")) continue;
    for (const [name, definition] of Object.entries(definitionsOf(owner))) {
      if (!(name in properties)) properties[name] = definition;
    }
  }
  return properties;
}

async function main() {
  await figma.loadAllPagesAsync();
  const components = [];
  const problems = [];
  for (const node of figma.root.findAllWithCriteria({ types: ["COMPONENT_SET", "COMPONENT"] })) {
    if (!isLibraryComponent(node)) continue;
    try {
      components.push({ key: node.key, name: node.name, properties: await propertiesOf(node) });
    } catch (error) {
      // A set with conflicting variants throws on its property definitions.
      problems.push(`${node.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const variables = (await figma.variables.getLocalVariablesAsync()).map((v) => [v.id, v.key, v.name]);
  figma.ui.postMessage({
    json: `${JSON.stringify({ components, variables }, null, 2)}\n`,
    summary: `${components.length} components, ${variables.length} variables`,
    problems,
  });
}

main().catch((error) => {
  figma.ui.postMessage({ error: error instanceof Error ? error.message : String(error) });
});

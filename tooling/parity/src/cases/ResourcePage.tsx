import { useState, type ComponentType } from "react";
import { ResourcePage as RResourcePage } from "@ui-organized/react-blocks";
import ResourcePageFixture from "../fixtures/ResourcePageFixture.svelte";
import VueResourcePageFixture from "../fixtures/vue/ResourcePageFixture.vue";
// The search's icons are names, resolved through the stub icon set.
import "../fixtures/reactIcons.js";
import {
  RESOURCE_PAGE_CASES,
  type ResourcePageCaseProps,
} from "../../browser/fixtures/blockResourcePage.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

const nothing = () => {};

/**
 * React's half of blockResourcePage.ts: the `editContent` slot goes in as
 * `edit.content`, the two callbacks do nothing, and a case with `opener`
 * holds `panel` here and passes the button that opens it as `actions`.
 */
function ResourcePageCase({ slots, opener, edit, remove, ...p }: ResourcePageCaseProps) {
  const [panel, setPanel] = useState<"none" | "edit" | "delete">("none");
  const { editContent, ...rest } = slots;
  const held = opener
    ? {
        panel,
        onPanelChange: setPanel,
        actions: (
          <button type="button" className="parity-opener" onClick={() => setPanel(opener)}>
            Open
          </button>
        ),
      }
    : {};
  return (
    <RResourcePage
      {...(p as any)}
      {...slotProps(rest)}
      {...held}
      edit={
        edit && {
          ...edit,
          content: editContent === undefined ? undefined : paritySlot("editContent", editContent),
          onSubmit: nothing,
        }
      }
      remove={remove && { ...remove, onConfirm: nothing }}
    />
  );
}

/**
 * The frame of a list page. `slots`, `opener` and the two panels' objects:
 * see blockResourcePage.ts. Only the cases a server renders are here: an
 * open panel exists only once mounted, and is the browser scenarios'
 * (`RESOURCE_PAGE_BROWSER_CASES`), which mount it through this same builder.
 */
const spec: ParitySpec = {
  component: "ResourcePage",
  react: (p) => <ResourcePageCase {...(p as ResourcePageCaseProps)} />,
  svelte: ResourcePageFixture as unknown as ComponentType<any>,
  vue: VueResourcePageFixture as unknown as ComponentType<any>,
  cases: RESOURCE_PAGE_CASES,
};

export default spec;

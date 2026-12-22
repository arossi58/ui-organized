<!--
  Test fixture: components handed their props as a spread of a `$derived`
  object, as wrapper components commonly do. `bump` changes every spread, so
  Svelte reads each prop again; the component's own state has to outlive that.
  Beside them, an Input and a Tabs bound to the page's state, and an Input and
  a Tabs the page controls through the spread.
-->
<script lang="ts">
  import Accordion from "./Accordion/Accordion.svelte";
  import Checkbox from "./Checkbox/Checkbox.svelte";
  import Collapsible from "./Collapsible/Collapsible.svelte";
  import CollapsibleContent from "./Collapsible/CollapsibleContent.svelte";
  import CollapsibleTrigger from "./Collapsible/CollapsibleTrigger.svelte";
  import Dialog from "./Dialog/Dialog.svelte";
  import DialogContent from "./Dialog/DialogContent.svelte";
  import DialogTitle from "./Dialog/DialogTitle.svelte";
  import DialogTrigger from "./Dialog/DialogTrigger.svelte";
  import Input from "./Input/Input.svelte";
  import PromptInput from "./PromptInput/PromptInput.svelte";
  import SearchInput from "./SearchInput/SearchInput.svelte";
  import SegmentedControl from "./SegmentedControl/SegmentedControl.svelte";
  import Select from "./Select/Select.svelte";
  import Switch from "./Switch/Switch.svelte";
  import Tabs from "./Tabs/Tabs.svelte";
  import TextArea from "./TextArea/TextArea.svelte";

  // Each spread reads `n` through a class, as a wrapper's computed class would.
  let n = $state(0);
  const look = $derived(`look-${n}`);

  const field = $derived({ label: "Name", class: look });
  const prompt = $derived({ label: "Message", class: look });
  const tabs = $derived({
    tabs: [
      { value: "a", label: "A", content: "Panel A" },
      { value: "b", label: "B", content: "Panel B" },
      { value: "c", label: "C", content: "Panel C" },
    ],
    class: look,
  });
  const segments = $derived({
    "aria-label": "View",
    items: [
      { value: "a", label: "A" },
      { value: "b", label: "B" },
      { value: "c", label: "C" },
    ],
    class: look,
  });
  const toggle = $derived({ label: "Alerts", class: look });
  const accordion = $derived({
    items: [
      { value: "a", title: "A", content: "Panel A" },
      { value: "b", title: "B", content: "Panel B" },
    ],
    class: look,
  });
  // Dialog takes no class: `modal` reads `n` instead, and is always true.
  const dialog = $derived({ modal: n >= 0 });
  const collapsible = $derived({ class: look });
  const select = $derived({
    label: "Fruit",
    options: [
      { value: "apple", label: "Apple" },
      { value: "pear", label: "Pear" },
      { value: "plum", label: "Plum" },
    ],
    class: look,
  });

  let boundText = $state<string | undefined>();
  let boundTab = $state<string | number | undefined>();

  let heldText = $state("held");
  let heldTab = $state("a");
  const heldField = $derived({ label: "Held", value: heldText, class: look });
  const heldTabs = $derived({ ...tabs, value: heldTab });
</script>

<button type="button" data-testid="bump" onclick={() => n++}>Bump</button>

<div data-testid="input"><Input {...field} /></div>
<div data-testid="textarea"><TextArea {...field} /></div>
<div data-testid="search"><SearchInput {...field} /></div>
<div data-testid="prompt"><PromptInput {...prompt} /></div>
<div data-testid="tabs"><Tabs {...tabs} /></div>
<div data-testid="segments"><SegmentedControl {...segments} /></div>
<div data-testid="switch"><Switch {...toggle} /></div>
<div data-testid="checkbox"><Checkbox {...toggle} /></div>
<div data-testid="accordion"><Accordion {...accordion} /></div>
<div data-testid="collapsible">
  <Collapsible {...collapsible}>
    <CollapsibleTrigger>More</CollapsibleTrigger>
    <CollapsibleContent>Details</CollapsibleContent>
  </Collapsible>
</div>
<div data-testid="dialog">
  <Dialog {...dialog}>
    <DialogTrigger>Open</DialogTrigger>
    <DialogContent><DialogTitle>Dialog</DialogTitle></DialogContent>
  </Dialog>
</div>
<div data-testid="select"><Select {...select} /></div>

<div data-testid="bound-input"><Input {...field} bind:value={boundText} /></div>
<div data-testid="bound-tabs"><Tabs {...tabs} bind:value={boundTab} /></div>
<output data-testid="bound-text">{String(boundText)}</output>
<output data-testid="bound-tab">{String(boundTab)}</output>

<div data-testid="held-input"><Input {...heldField} /></div>
<div data-testid="held-tabs"><Tabs {...heldTabs} /></div>
<button
  type="button"
  data-testid="hold"
  onclick={() => {
    heldText = "given";
    heldTab = "c";
  }}>Hold</button
>

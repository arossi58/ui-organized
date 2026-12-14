<!--
  Test fixture: Wave 2's bindable state (Contact's `topic`, ContactDialog's
  `open`, Locations' `selected`, Wizard's `step`, and CookieConsent's `open`
  and `consent`), each bound to the caller's own state, which it writes out
  beside them. ContactDialog's trigger is the library Button, as a caller
  would pass it.
-->
<script lang="ts">
  import { Button } from "@ui-organized/svelte";
  import Contact from "./components/Contact/Contact.svelte";
  import ContactDialog from "./components/Contact/ContactDialog.svelte";
  import CookieConsent from "./components/CookieConsent/CookieConsent.svelte";
  import Locations from "./components/Locations/Locations.svelte";
  import Wizard from "./components/Wizard/Wizard.svelte";
  import type {
    Consent,
    ConsentCategory,
    ContactField,
    ContactTopics,
    Location,
    WizardStep,
  } from "./types.js";

  let {
    fields,
    topics,
    locations,
    steps,
    categories,
  }: {
    fields: ContactField[];
    topics: ContactTopics;
    locations: Location[];
    steps: WizardStep[];
    categories: ConsentCategory[];
  } = $props();

  let topic = $state<string | undefined>("support");
  let dialogOpen = $state(false);
  let selected = $state<string | null>("quay");
  let step = $state<string | undefined>("profile");
  let consentOpen = $state(true);
  let consent = $state<Consent>({ analytics: true });
</script>

{#snippet message()}<span data-slot="message">We use cookies.</span>{/snippet}

<Contact title="Contact" {fields} {topics} submitLabel="Send" bind:topic />
<ContactDialog title="Talk to us" {fields} submitLabel="Send" bind:open={dialogOpen}>
  {#snippet trigger(props)}
    <Button intent="secondary" data-trigger="" {...props()}>Contact us</Button>
  {/snippet}
</ContactDialog>
<Locations title="Offices" {locations} selectable bind:selected />
<Wizard title="Sign up" {steps} backLabel="Back" nextLabel="Continue" completeLabel="Finish" bind:step />
<CookieConsent
  {message}
  {categories}
  acceptLabel="Accept all"
  rejectLabel="Reject all"
  customizeLabel="Customize"
  saveLabel="Save choices"
  preferencesTitle="Cookie preferences"
  bind:open={consentOpen}
  bind:consent
/>
<output data-bound="topic">{String(topic)}</output>
<output data-bound="dialogOpen">{String(dialogOpen)}</output>
<output data-bound="selected">{String(selected)}</output>
<output data-bound="step">{String(step)}</output>
<output data-bound="consentOpen">{String(consentOpen)}</output>
<output data-bound="consent">{JSON.stringify(consent)}</output>
<button type="button" data-set="topic" onclick={() => (topic = "sales")}>Sales</button>
<button type="button" data-set="dialogOpen" onclick={() => (dialogOpen = !dialogOpen)}>Dialog</button>
<button type="button" data-set="selected" onclick={() => (selected = null)}>None</button>
<button type="button" data-set="step" onclick={() => (step = "account")}>Account</button>
<button type="button" data-set="consentOpen" onclick={() => (consentOpen = true)}>Reopen</button>
<button type="button" data-set="consent" onclick={() => (consent = { marketing: true })}>
  Marketing
</button>

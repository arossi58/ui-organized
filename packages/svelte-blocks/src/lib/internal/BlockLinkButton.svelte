<!--
  A block's link, as the library's Button (`link-neutral` unless the block says
  otherwise): a plain `<a href>`, or the caller's own element through the
  block's `link` snippet, which takes the Button's props the way Button's own
  `asChild` hands them over, and the Button's content to put inside. React's
  `blockLink()` (react-blocks' internal/link.tsx) renders the same markup.

  The content is the link's label, or what the block gives as `children`, such
  as a LogoCloud's logo. It goes in the Button's body beside the `asChild`
  snippet: Svelte passes a body that is only a `{#snippet}` as that snippet and
  nothing else, which would leave Button's `content()` empty.

  With an `icon` the link is the icon alone, so the Button gets no body at
  all: any body, even an empty one, would stop it collapsing to a square. A
  `startIcon` is the Button's icon before the content instead, as a LinkPage's
  stacked link has.

  `data-block-link` marks it for blocks that react to a link being followed,
  such as HeaderNav closing its sheet.
-->
<script lang="ts">
  import { Button, type ButtonPropsFn } from "@ui-organized/svelte";
  import type { BlockLinkButtonProps } from "./types.js";

  let {
    link,
    render,
    intent = "link-neutral",
    size,
    class: className,
    icon,
    startIcon,
    loading,
    "aria-label": ariaLabel,
    attrs,
    children,
  }: BlockLinkButtonProps = $props();

  // The caller's listener and the link's own both run: a Tooltip's trigger
  // closes on a click, and the link still reports it.
  const extra = $derived.by(() => {
    const { onclick: _onclick, ...others } = attrs ?? {};
    return others as Record<string, unknown>;
  });
  function click(event: MouseEvent) {
    (attrs?.onclick as ((event: MouseEvent) => void) | null | undefined)?.(event);
    link.onClick?.(event);
  }

  // Button's props always name `href`, `target`, `disabled` and the rest, unset
  // ones included. Spread after the caller's own `href`, an unset one would
  // remove it, so the caller gets only the props that are set.
  const setOnly =
    (props: ButtonPropsFn): ButtonPropsFn =>
    () =>
      Object.fromEntries(Object.entries(props()).filter(([, value]) => value !== undefined));
</script>

{#snippet label()}{#if children}{@render children()}{:else}{link.label}{/if}{/snippet}

{#if icon != null && render}
  <Button
    {...extra}
    {intent}
    {size}
    {icon}
    {loading}
    class={className}
    aria-label={ariaLabel}
    aria-current={link.current ? "page" : undefined}
    data-block-link=""
    onclick={attrs ? click : link.onClick}
  >
    {#snippet asChild(props, content)}{@render render(link, setOnly(props), content)}{/snippet}
  </Button>
{:else if icon != null}
  <Button
    {...extra}
    {intent}
    {size}
    {icon}
    {loading}
    class={className}
    href={link.href}
    aria-label={ariaLabel}
    aria-current={link.current ? "page" : undefined}
    data-block-link=""
    onclick={attrs ? click : link.onClick}
  />
{:else if render}
  <Button
    {...extra}
    {intent}
    {size}
    icon={startIcon}
    {loading}
    class={className}
    aria-label={ariaLabel}
    aria-current={link.current ? "page" : undefined}
    data-block-link=""
    onclick={attrs ? click : link.onClick}
  >
    {@render label()}
    {#snippet asChild(props, content)}{@render render(link, setOnly(props), content)}{/snippet}
  </Button>
{:else}
  <Button
    {...extra}
    {intent}
    {size}
    icon={startIcon}
    {loading}
    class={className}
    href={link.href}
    aria-label={ariaLabel}
    aria-current={link.current ? "page" : undefined}
    data-block-link=""
    onclick={attrs ? click : link.onClick}
  >
    {@render label()}
  </Button>
{/if}

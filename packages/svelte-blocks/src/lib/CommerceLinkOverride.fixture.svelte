<!--
  Test fixture: Wave 4's blocks whose links render through each block's `link`
  snippet, as a router's link component would: an anchor with its own `href`,
  holding the content the block hands over (a title, a rating, a button's
  label).
-->
<script lang="ts">
  import type { ButtonPropsFn } from "@ui-organized/svelte";
  import type { Snippet } from "svelte";
  import Cart from "./components/Cart/Cart.svelte";
  import Checkout from "./components/Checkout/Checkout.svelte";
  import ProductCard from "./components/ProductCard/ProductCard.svelte";
  import ProductGrid from "./components/ProductGrid/ProductGrid.svelte";
  import ProductHeader from "./components/ProductHeader/ProductHeader.svelte";
  import type { BlockLink, CartLine, CheckoutLine, Product } from "./types.js";

  let {
    products,
    lines,
    order,
  }: { products: Product[]; lines: CartLine[]; order: CheckoutLine[] } = $props();
</script>

{#snippet link(item: BlockLink, props: ButtonPropsFn, content: Snippet)}
  <a href={`#routed-${item.href?.slice(1)}`} data-router="" {...props()}>{@render content()}</a>
{/snippet}

<ProductCard product={products[0]!} {link} />
<ProductGrid title="Prints" {products} {link} />
<ProductHeader
  title="Coast print"
  price={{ amount: "$68.00" }}
  rating={{ value: 4.5, count: 12 }}
  ratingHref="#reviews"
  quantityLabel="Quantity"
  addLabel="Add to cart"
  {link}
/>
<Cart
  variant="page"
  title="Your cart"
  {lines}
  checkoutLabel="Checkout"
  checkoutHref="#checkout"
  continueLabel="Keep shopping"
  continueHref="#shop"
  {link}
/>
<Checkout
  sections={[]}
  lines={order}
  summary={{ total: { label: "Total", value: "$10.00" } }}
  summaryTitle="Order"
  submitLabel="Pay"
  {link}
/>

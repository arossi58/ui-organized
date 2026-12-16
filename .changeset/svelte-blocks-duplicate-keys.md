---
"@ui-organized/svelte-blocks": patch
---

Svelte blocks no longer throw `each_key_duplicate` when two items have no `id` and the same content. Two Gallery images with one `src` did, and the error left the whole app blank. Lists that keyed an item by its content (Gallery, Testimonials, Awards, Contact, BillingOverview, DashboardPanel, LinkPage, Team, Locations, Events, StatusPage, Portfolio, ProfileHeader, Reviews, BlogPosts, Changelog and Careers) now key it by its `id`, or else by its place.

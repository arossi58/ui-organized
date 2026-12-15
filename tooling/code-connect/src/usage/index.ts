/**
 * The usage guides, keyed by docs-site slug.
 *
 * Explicit imports rather than a glob: the glob would save a line per component
 * and cost the one thing that makes authoring forty-five of these tractable —
 * typed totality. Annotated as a `Record<WrittenUsageSlug, UsageGuide>`, TypeScript
 * names the components that still have no guide, and a mistyped cross-reference
 * fails at the keystroke. A glob keyed by file path can do neither, and would
 * make this module bundler-only when `generate-ai-docs.ts` has to read it from
 * plain Node.
 *
 * The record is total over `WrittenUsageSlug` — every component the docs site
 * publishes *except* the ones `slugs.ts` lists as pending — so a sixty-ninth
 * component fails `typecheck` here until someone either writes its guidance or
 * adds it to that list deliberately. That is the point. Guidance is the one thing on a docs page nothing
 * can generate, so nothing but a human writing it will do.
 */
// `ComponentSlug` is not imported here: it is re-exported below straight from
// `./slugs.js`, which does not consume an import binding, so importing it too
// left an unused local that failed `typecheck`.
import { pascalFromSlug, type WrittenUsageSlug } from "./slugs.js";
import type { UsageGuide } from "./types.js";
import { buttonUsage } from "./guides/button.js";
import { meterUsage } from "./guides/meter.js";
import { tagUsage } from "./guides/tag.js";
import { tagGroupUsage } from "./guides/tag-group.js";
import { toggleUsage } from "./guides/toggle.js";
import { toolbarUsage } from "./guides/toolbar.js";
import { alertUsage } from "./guides/alert.js";
import { toastUsage } from "./guides/toast.js";
import { progressUsage } from "./guides/progress.js";
import { skeletonUsage } from "./guides/skeleton.js";
import { spinnerUsage } from "./guides/spinner.js";
import { checkboxUsage } from "./guides/checkbox.js";
import { radioGroupUsage } from "./guides/radio-group.js";
import { radioCardGroupUsage } from "./guides/radio-card-group.js";
import { checkboxCardGroupUsage } from "./guides/checkbox-card-group.js";
import { videoEmbedUsage } from "./guides/video-embed.js";
import { calendarUsage } from "./guides/calendar.js";
import { attachmentUsage } from "./guides/attachment.js";
import { kbdUsage } from "./guides/kbd.js";
import { commandMenuUsage } from "./guides/command-menu.js";
import { pageHeaderUsage } from "./guides/page-header.js";
import { sectionUsage } from "./guides/section.js";
import { splitSectionUsage } from "./guides/split-section.js";
import { heroUsage } from "./guides/hero.js";
import { featureGridUsage } from "./guides/feature-grid.js";
import { featureTabsUsage } from "./guides/feature-tabs.js";
import { metricsUsage } from "./guides/metrics.js";
import { callToActionUsage } from "./guides/call-to-action.js";
import { pricingUsage } from "./guides/pricing.js";
import { footerUsage } from "./guides/footer.js";
import { headerNavUsage } from "./guides/header-nav.js";
import { descriptionListUsage } from "./guides/description-list.js";
import { statUsage } from "./guides/stat.js";
import { itemUsage } from "./guides/item.js";
import { codeBlockUsage } from "./guides/code-block.js";
import { lineChartUsage } from "./guides/line-chart.js";
import { areaChartUsage } from "./guides/area-chart.js";
import { barChartUsage } from "./guides/bar-chart.js";
import { donutChartUsage } from "./guides/donut-chart.js";
import { sparklineUsage } from "./guides/sparkline.js";
import { scatterChartUsage } from "./guides/scatter-chart.js";
import { dotChartUsage } from "./guides/dot-chart.js";
import { composedChartUsage } from "./guides/composed-chart.js";
import { waterfallChartUsage } from "./guides/waterfall-chart.js";
import { funnelChartUsage } from "./guides/funnel-chart.js";
import { candlestickChartUsage } from "./guides/candlestick-chart.js";
import { distributionChartUsage } from "./guides/distribution-chart.js";
import { mapChartUsage } from "./guides/map-chart.js";
import { gaugeChartUsage } from "./guides/gauge-chart.js";
import { radarChartUsage } from "./guides/radar-chart.js";
import { radialChartUsage } from "./guides/radial-chart.js";
import { histogramChartUsage } from "./guides/histogram-chart.js";
import { sankeyChartUsage } from "./guides/sankey-chart.js";
import { networkChartUsage } from "./guides/network-chart.js";
import { treeChartUsage } from "./guides/tree-chart.js";
import { ganttChartUsage } from "./guides/gantt-chart.js";
import { heatmapChartUsage } from "./guides/heatmap-chart.js";
import { waffleChartUsage } from "./guides/waffle-chart.js";
import { treemapChartUsage } from "./guides/treemap-chart.js";
import { sunburstChartUsage } from "./guides/sunburst-chart.js";
import { marimekkoChartUsage } from "./guides/marimekko-chart.js";
import { drawerUsage } from "./guides/drawer.js";
import { navigationMenuUsage } from "./guides/navigation-menu.js";
import { appShellUsage } from "./guides/app-shell.js";
import { switchUsage } from "./guides/switch.js";
import { segmentedControlUsage } from "./guides/segmented-control.js";
import { selectUsage } from "./guides/select.js";
import { comboboxUsage } from "./guides/combobox.js";
import { inputUsage } from "./guides/input.js";
import { integrationsUsage } from "./guides/integrations.js";
import { searchInputUsage } from "./guides/search-input.js";
import { passwordInputUsage } from "./guides/password-input.js";
import { textAreaUsage } from "./guides/text-area.js";
import { numberFieldUsage } from "./guides/number-field.js";
import { rangeUsage } from "./guides/range.js";
import { fieldErrorUsage } from "./guides/field-error.js";
import { dateInputUsage } from "./guides/date-input.js";
import { dateRangeInputUsage } from "./guides/date-range-input.js";
import { dateTimeInputUsage } from "./guides/date-time-input.js";
import { dialogUsage } from "./guides/dialog.js";
import { alertDialogUsage } from "./guides/alert-dialog.js";
import { sheetUsage } from "./guides/sheet.js";
import { popoverUsage } from "./guides/popover.js";
import { tooltipUsage } from "./guides/tooltip.js";
import { hoverCardUsage } from "./guides/hover-card.js";
import { menuUsage } from "./guides/menu.js";
import { contextMenuUsage } from "./guides/context-menu.js";
import { menubarUsage } from "./guides/menubar.js";
import { messageUsage } from "./guides/message.js";
import { markerUsage } from "./guides/marker.js";
import { messageScrollerUsage } from "./guides/message-scroller.js";
import { promptInputUsage } from "./guides/prompt-input.js";
import { traceUsage } from "./guides/trace.js";
import { accordionUsage } from "./guides/accordion.js";
import { collapsibleUsage } from "./guides/collapsible.js";
import { tabsUsage } from "./guides/tabs.js";
import { breadcrumbUsage } from "./guides/breadcrumb.js";
import { paginationUsage } from "./guides/pagination.js";
import { navigationUsage } from "./guides/navigation.js";
import { cardUsage } from "./guides/card.js";
import { careersUsage } from "./guides/careers.js";
import { dividerUsage } from "./guides/divider.js";
import { scrollAreaUsage } from "./guides/scroll-area.js";
import { avatarUsage } from "./guides/avatar.js";
import { avatarGroupUsage } from "./guides/avatar-group.js";
import { avatarLabelUsage } from "./guides/avatar-label.js";
import { awardsUsage } from "./guides/awards.js";
import { iconUsage } from "./guides/icon.js";
import { pinInputUsage } from "./guides/pin-input.js";
import { tagsInputUsage } from "./guides/tags-input.js";
import { teamUsage } from "./guides/team.js";
import { locationsUsage } from "./guides/locations.js";
import { reviewsUsage } from "./guides/reviews.js";
import { editableUsage } from "./guides/editable.js";
import { emptyStateUsage } from "./guides/empty-state.js";
import { eventsUsage } from "./guides/events.js";
import { faqUsage } from "./guides/faq.js";
import { featuredIconUsage } from "./guides/featured-icon.js";
import { ratingGroupUsage } from "./guides/rating-group.js";
import { angleSliderUsage } from "./guides/angle-slider.js";
import { colorPickerUsage } from "./guides/color-picker.js";
import { signaturePadUsage } from "./guides/signature-pad.js";
import { listboxUsage } from "./guides/listbox.js";
import { logoCloudUsage } from "./guides/logo-cloud.js";
import { testimonialsUsage } from "./guides/testimonials.js";
import { comparisonTableUsage } from "./guides/comparison-table.js";
import { proseUsage } from "./guides/prose.js";
import { treeViewUsage } from "./guides/tree-view.js";
import { dataTableUsage } from "./guides/data-table.js";
import { stepsUsage } from "./guides/steps.js";
import { carouselUsage } from "./guides/carousel.js";
import { chipUsage } from "./guides/chip.js";
import { clipboardUsage } from "./guides/clipboard.js";
import { qrCodeUsage } from "./guides/qr-code.js";
import { timerUsage } from "./guides/timer.js";
import { timelineUsage } from "./guides/timeline.js";
import { bannerUsage } from "./guides/banner.js";
import { marqueeUsage } from "./guides/marquee.js";
import { fileUploadUsage } from "./guides/file-upload.js";
import { imageCropperUsage } from "./guides/image-cropper.js";
import { floatingPanelUsage } from "./guides/floating-panel.js";
import { splitterUsage } from "./guides/splitter.js";
import { tourUsage } from "./guides/tour.js";
import { galleryUsage } from "./guides/gallery.js";
import { contactUsage } from "./guides/contact.js";
import { wizardUsage } from "./guides/wizard.js";
import { cookieConsentUsage } from "./guides/cookie-consent.js";
import { statusPageUsage } from "./guides/status-page.js";
import { collectionHeaderUsage } from "./guides/collection-header.js";
import { detailHeaderUsage } from "./guides/detail-header.js";
import { blogPostsUsage } from "./guides/blog-posts.js";
import { portfolioUsage } from "./guides/portfolio.js";
import { changelogUsage } from "./guides/changelog.js";
import { linkPageUsage } from "./guides/link-page.js";
import { pageLoaderUsage } from "./guides/page-loader.js";
import { productCardUsage } from "./guides/product-card.js";
import { productGridUsage } from "./guides/product-grid.js";
import { cartUsage } from "./guides/cart.js";
import { checkoutUsage } from "./guides/checkout.js";
import { authFormUsage } from "./guides/auth-form.js";
import { settingsSectionUsage } from "./guides/settings-section.js";
import { productHeaderUsage } from "./guides/product-header.js";
import { categoryFiltersUsage } from "./guides/category-filters.js";
import { billingOverviewUsage } from "./guides/billing-overview.js";
import { profileHeaderUsage } from "./guides/profile-header.js";
import { dashboardPanelUsage } from "./guides/dashboard-panel.js";
import { resourcePageUsage } from "./guides/resource-page.js";
import { serviceStatusUsage } from "./guides/service-status.js";
import { kanbanBoardUsage } from "./guides/kanban-board.js";
import { todoListUsage } from "./guides/todo-list.js";
import { eventCalendarUsage } from "./guides/event-calendar.js";
import { onboardingChecklistUsage } from "./guides/onboarding-checklist.js";
import { activityFeedUsage } from "./guides/activity-feed.js";
import { commentThreadUsage } from "./guides/comment-thread.js";
import { chatPanelUsage } from "./guides/chat-panel.js";

/**
 * Keyed on `WrittenUsageSlug`, not `ComponentSlug` — every component that has a
 * page *except* the ones listed as pending in `slugs.ts`. That is what keeps
 * "you added a component and forgot its guide" a compile error while any known
 * gaps sit in an explicit, reviewed list rather than behind a `Partial`.
 */
export const USAGE_GUIDES: Record<WrittenUsageSlug, UsageGuide> = {
  button: buttonUsage,
  meter: meterUsage,
  tag: tagUsage,
  "tag-group": tagGroupUsage,
  toggle: toggleUsage,
  toolbar: toolbarUsage,
  alert: alertUsage,
  toast: toastUsage,
  progress: progressUsage,
  skeleton: skeletonUsage,
  spinner: spinnerUsage,
  checkbox: checkboxUsage,
  "radio-group": radioGroupUsage,
  "radio-card-group": radioCardGroupUsage,
  "checkbox-card-group": checkboxCardGroupUsage,
  "video-embed": videoEmbedUsage,
  calendar: calendarUsage,
  attachment: attachmentUsage,
  kbd: kbdUsage,
  "command-menu": commandMenuUsage,
  "page-header": pageHeaderUsage,
  section: sectionUsage,
  "split-section": splitSectionUsage,
  hero: heroUsage,
  "feature-grid": featureGridUsage,
  "feature-tabs": featureTabsUsage,
  metrics: metricsUsage,
  "call-to-action": callToActionUsage,
  pricing: pricingUsage,
  footer: footerUsage,
  "header-nav": headerNavUsage,
  "description-list": descriptionListUsage,
  stat: statUsage,
  item: itemUsage,
  "code-block": codeBlockUsage,
  "line-chart": lineChartUsage,
  "area-chart": areaChartUsage,
  "bar-chart": barChartUsage,
  "donut-chart": donutChartUsage,
  "scatter-chart": scatterChartUsage,
  "dot-chart": dotChartUsage,
  "composed-chart": composedChartUsage,
  "waterfall-chart": waterfallChartUsage,
  "funnel-chart": funnelChartUsage,
  "candlestick-chart": candlestickChartUsage,
  "distribution-chart": distributionChartUsage,
  "map-chart": mapChartUsage,
  "gauge-chart": gaugeChartUsage,
  "radar-chart": radarChartUsage,
  "radial-chart": radialChartUsage,
  "histogram-chart": histogramChartUsage,
  "sankey-chart": sankeyChartUsage,
  "tree-chart": treeChartUsage,
  "network-chart": networkChartUsage,
  "gantt-chart": ganttChartUsage,
  "heatmap-chart": heatmapChartUsage,
  "waffle-chart": waffleChartUsage,
  "treemap-chart": treemapChartUsage,
  "sunburst-chart": sunburstChartUsage,
  "marimekko-chart": marimekkoChartUsage,
  sparkline: sparklineUsage,
  drawer: drawerUsage,
  "navigation-menu": navigationMenuUsage,
  "app-shell": appShellUsage,
  switch: switchUsage,
  "segmented-control": segmentedControlUsage,
  select: selectUsage,
  combobox: comboboxUsage,
  input: inputUsage,
  integrations: integrationsUsage,
  "search-input": searchInputUsage,
  "password-input": passwordInputUsage,
  "text-area": textAreaUsage,
  "number-field": numberFieldUsage,
  range: rangeUsage,
  "field-error": fieldErrorUsage,
  "date-input": dateInputUsage,
  "date-range-input": dateRangeInputUsage,
  "date-time-input": dateTimeInputUsage,
  dialog: dialogUsage,
  "alert-dialog": alertDialogUsage,
  sheet: sheetUsage,
  popover: popoverUsage,
  tooltip: tooltipUsage,
  "hover-card": hoverCardUsage,
  menu: menuUsage,
  "context-menu": contextMenuUsage,
  menubar: menubarUsage,
  message: messageUsage,
  marker: markerUsage,
  "message-scroller": messageScrollerUsage,
  "prompt-input": promptInputUsage,
  trace: traceUsage,
  accordion: accordionUsage,
  collapsible: collapsibleUsage,
  tabs: tabsUsage,
  breadcrumb: breadcrumbUsage,
  pagination: paginationUsage,
  navigation: navigationUsage,
  card: cardUsage,
  careers: careersUsage,
  divider: dividerUsage,
  "scroll-area": scrollAreaUsage,
  avatar: avatarUsage,
  "avatar-group": avatarGroupUsage,
  "avatar-label": avatarLabelUsage,
  awards: awardsUsage,
  icon: iconUsage,
  "pin-input": pinInputUsage,
  "tags-input": tagsInputUsage,
  team: teamUsage,
  locations: locationsUsage,
  reviews: reviewsUsage,
  editable: editableUsage,
  "empty-state": emptyStateUsage,
  events: eventsUsage,
  faq: faqUsage,
  "featured-icon": featuredIconUsage,
  "rating-group": ratingGroupUsage,
  "angle-slider": angleSliderUsage,
  "color-picker": colorPickerUsage,
  "signature-pad": signaturePadUsage,
  listbox: listboxUsage,
  "logo-cloud": logoCloudUsage,
  testimonials: testimonialsUsage,
  "comparison-table": comparisonTableUsage,
  prose: proseUsage,
  "tree-view": treeViewUsage,
  "data-table": dataTableUsage,
  steps: stepsUsage,
  carousel: carouselUsage,
  chip: chipUsage,
  clipboard: clipboardUsage,
  "qr-code": qrCodeUsage,
  timer: timerUsage,
  timeline: timelineUsage,
  banner: bannerUsage,
  marquee: marqueeUsage,
  "file-upload": fileUploadUsage,
  "image-cropper": imageCropperUsage,
  "floating-panel": floatingPanelUsage,
  splitter: splitterUsage,
  tour: tourUsage,
  gallery: galleryUsage,
  contact: contactUsage,
  wizard: wizardUsage,
  "cookie-consent": cookieConsentUsage,
  "status-page": statusPageUsage,
  "collection-header": collectionHeaderUsage,
  "detail-header": detailHeaderUsage,
  "blog-posts": blogPostsUsage,
  portfolio: portfolioUsage,
  changelog: changelogUsage,
  "link-page": linkPageUsage,
  "page-loader": pageLoaderUsage,
  "product-card": productCardUsage,
  "product-grid": productGridUsage,
  cart: cartUsage,
  checkout: checkoutUsage,
  "product-header": productHeaderUsage,
  "category-filters": categoryFiltersUsage,
  "billing-overview": billingOverviewUsage,
  "profile-header": profileHeaderUsage,
  "dashboard-panel": dashboardPanelUsage,
  "auth-form": authFormUsage,
  "settings-section": settingsSectionUsage,
  "resource-page": resourcePageUsage,
  "service-status": serviceStatusUsage,
  "kanban-board": kanbanBoardUsage,
  "todo-list": todoListUsage,
  "event-calendar": eventCalendarUsage,
  "onboarding-checklist": onboardingChecklistUsage,
  "activity-feed": activityFeedUsage,
  "comment-thread": commentThreadUsage,
  "chat-panel": chatPanelUsage,
};

export function getUsageGuide(slug: string | undefined): UsageGuide | undefined {
  // `WrittenUsageSlug`, not `ComponentSlug`: a pending component has a page but
  // no entry here, and the `undefined` this returns is what gates its Usage tab.
  return slug ? USAGE_GUIDES[slug as WrittenUsageSlug] : undefined;
}

export function hasUsageGuide(slug: string): boolean {
  return getUsageGuide(slug) !== undefined;
}

/** For the AI-docs generator, which walks manifest entries by `codeName`. */
export function usageGuideForCodeName(codeName: string): UsageGuide | undefined {
  return Object.values(USAGE_GUIDES).find((guide) => guide.codeName === codeName);
}

/**
 * The name to print for a cross-referenced component.
 *
 * Prefers the referenced guide's own `codeName` — the symbol you would import —
 * and falls back to the slug's PascalCase, which is what every slug in the
 * system is the kebab of. The docs site resolves against the live registry
 * instead, so a page always shows the name its own heading uses.
 */
export function usageReferenceName(slug: string): string {
  return getUsageGuide(slug)?.codeName ?? pascalFromSlug(slug);
}

export {
  COMPONENT_SLUGS,
  PENDING_USAGE_SLUGS,
  pascalFromSlug,
  type ComponentSlug,
  type PendingUsageSlug,
  type WrittenUsageSlug,
} from "./slugs.js";
export type { UsageGuide, UsageAvoid, UsageContrast, UsageAlternative } from "./types.js";

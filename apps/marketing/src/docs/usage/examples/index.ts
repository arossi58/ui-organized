/**
 * Every component's live do/don't pairs, keyed by docs slug.
 *
 * Explicit imports for the same reason the guides use them: a glob would key
 * this map by file path, and the thing worth catching is a slug that doesn't
 * name a real component.
 */
import type { UsageExampleSet } from "./types";
import { buttonExamples } from "./button";
import { meterExamples } from "./meter";
import { tagExamples } from "./tag";
import { tagGroupExamples } from "./tag-group";
import { toggleExamples } from "./toggle";
import { toolbarExamples } from "./toolbar";
import { alertExamples } from "./alert";
import { progressExamples } from "./progress";
import { skeletonExamples } from "./skeleton";
import { spinnerExamples } from "./spinner";
import { checkboxExamples } from "./checkbox";
import { radioGroupExamples } from "./radio-group";
import { radioCardGroupExamples } from "./radio-card-group";
import { checkboxCardGroupExamples } from "./checkbox-card-group";
import { videoEmbedExamples } from "./video-embed";
import { calendarExamples } from "./calendar";
import { attachmentExamples } from "./attachment";
import { kbdExamples } from "./kbd";
import { commandMenuExamples } from "./command-menu";
import { pageHeaderExamples } from "./page-header";
import { sectionExamples } from "./section";
import { splitSectionExamples } from "./split-section";
import { heroExamples } from "./hero";
import { featureGridExamples } from "./feature-grid";
import { featureTabsExamples } from "./feature-tabs";
import { metricsExamples } from "./metrics";
import { callToActionExamples } from "./call-to-action";
import { pricingExamples } from "./pricing";
import { footerExamples } from "./footer";
import { headerNavExamples } from "./header-nav";
import { descriptionListExamples } from "./description-list";
import { statExamples } from "./stat";
import { itemExamples } from "./item";
import { messageExamples } from "./message";
import { markerExamples } from "./marker";
import { messageScrollerExamples } from "./message-scroller";
import { promptInputExamples } from "./prompt-input";
import { traceExamples } from "./trace";
import { codeBlockExamples } from "./code-block";
import { lineChartExamples } from "./line-chart";
import { areaChartExamples } from "./area-chart";
import { barChartExamples } from "./bar-chart";
import { donutChartExamples } from "./donut-chart";
import { scatterChartExamples } from "./scatter-chart";
import { dotChartExamples } from "./dot-chart";
import { composedChartExamples } from "./composed-chart";
import { waterfallChartExamples } from "./waterfall-chart";
import { funnelChartExamples } from "./funnel-chart";
import { candlestickChartExamples } from "./candlestick-chart";
import { distributionChartExamples } from "./distribution-chart";
import { mapChartExamples } from "./map-chart";
import { gaugeChartExamples } from "./gauge-chart";
import { radarChartExamples } from "./radar-chart";
import { radialChartExamples } from "./radial-chart";
import { histogramChartExamples } from "./histogram-chart";
import { sankeyChartExamples } from "./sankey-chart";
import { treeChartExamples } from "./tree-chart";
import { networkChartExamples } from "./network-chart";
import { ganttChartExamples } from "./gantt-chart";
import { heatmapChartExamples } from "./heatmap-chart";
import { waffleChartExamples } from "./waffle-chart";
import { treemapChartExamples } from "./treemap-chart";
import { sunburstChartExamples } from "./sunburst-chart";
import { marimekkoChartExamples } from "./marimekko-chart";
import { sparklineExamples } from "./sparkline";
import { drawerExamples } from "./drawer";
import { navigationMenuExamples } from "./navigation-menu";
import { appShellExamples } from "./app-shell";
import { switchExamples } from "./switch";
import { segmentedControlExamples } from "./segmented-control";
import { selectExamples } from "./select";
import { comboboxExamples } from "./combobox";
import { inputExamples } from "./input";
import { integrationsExamples } from "./integrations";
import { searchInputExamples } from "./search-input";
import { passwordInputExamples } from "./password-input";
import { textAreaExamples } from "./text-area";
import { numberFieldExamples } from "./number-field";
import { rangeExamples } from "./range";
import { fieldErrorExamples } from "./field-error";
import { dateInputExamples } from "./date-input";
import { dateRangeInputExamples } from "./date-range-input";
import { dateTimeInputExamples } from "./date-time-input";
import { dialogExamples } from "./dialog";
import { alertDialogExamples } from "./alert-dialog";
import { sheetExamples } from "./sheet";
import { popoverExamples } from "./popover";
import { tooltipExamples } from "./tooltip";
import { hoverCardExamples } from "./hover-card";
import { menuExamples } from "./menu";
import { contextMenuExamples } from "./context-menu";
import { menubarExamples } from "./menubar";
import { accordionExamples } from "./accordion";
import { collapsibleExamples } from "./collapsible";
import { tabsExamples } from "./tabs";
import { breadcrumbExamples } from "./breadcrumb";
import { paginationExamples } from "./pagination";
import { navigationExamples } from "./navigation";
import { cardExamples } from "./card";
import { careersExamples } from "./careers";
import { dividerExamples } from "./divider";
import { scrollAreaExamples } from "./scroll-area";
import { avatarExamples } from "./avatar";
import { avatarGroupExamples } from "./avatar-group";
import { avatarLabelExamples } from "./avatar-label";
import { awardsExamples } from "./awards";
import { iconExamples } from "./icon";
import { pinInputExamples } from "./pin-input";
import { tagsInputExamples } from "./tags-input";
import { teamExamples } from "./team";
import { locationsExamples } from "./locations";
import { reviewsExamples } from "./reviews";
import { editableExamples } from "./editable";
import { emptyStateExamples } from "./empty-state";
import { eventsExamples } from "./events";
import { faqExamples } from "./faq";
import { featuredIconExamples } from "./featured-icon";
import { ratingGroupExamples } from "./rating-group";
import { angleSliderExamples } from "./angle-slider";
import { colorPickerExamples } from "./color-picker";
import { signaturePadExamples } from "./signature-pad";
import { listboxExamples } from "./listbox";
import { logoCloudExamples } from "./logo-cloud";
import { testimonialsExamples } from "./testimonials";
import { comparisonTableExamples } from "./comparison-table";
import { proseExamples } from "./prose";
import { treeViewExamples } from "./tree-view";
import { dataTableExamples } from "./data-table";
import { stepsExamples } from "./steps";
import { carouselExamples } from "./carousel";
import { chipExamples } from "./chip";
import { clipboardExamples } from "./clipboard";
import { qrCodeExamples } from "./qr-code";
import { timerExamples } from "./timer";
import { timelineExamples } from "./timeline";
import { bannerExamples } from "./banner";
import { marqueeExamples } from "./marquee";
import { fileUploadExamples } from "./file-upload";
import { imageCropperExamples } from "./image-cropper";
import { floatingPanelExamples } from "./floating-panel";
import { splitterExamples } from "./splitter";
import { tourExamples } from "./tour";
import { galleryExamples } from "./gallery";
import { contactExamples } from "./contact";
import { wizardExamples } from "./wizard";
import { cookieConsentExamples } from "./cookie-consent";
import { statusPageExamples } from "./status-page";
import { collectionHeaderExamples } from "./collection-header";
import { detailHeaderExamples } from "./detail-header";
import { blogPostsExamples } from "./blog-posts";
import { portfolioExamples } from "./portfolio";
import { changelogExamples } from "./changelog";
import { linkPageExamples } from "./link-page";
import { pageLoaderExamples } from "./page-loader";
import { productCardExamples } from "./product-card";
import { productGridExamples } from "./product-grid";
import { cartExamples } from "./cart";
import { checkoutExamples } from "./checkout";
import { authFormExamples } from "./auth-form";
import { settingsSectionExamples } from "./settings-section";
import { productHeaderExamples } from "./product-header";
import { categoryFiltersExamples } from "./category-filters";
import { billingOverviewExamples } from "./billing-overview";
import { profileHeaderExamples } from "./profile-header";
import { dashboardPanelExamples } from "./dashboard-panel";
import { resourcePageExamples } from "./resource-page";
import { serviceStatusExamples } from "./service-status";
import { kanbanBoardExamples } from "./kanban-board";
import { todoListExamples } from "./todo-list";
import { eventCalendarExamples } from "./event-calendar";
import { onboardingChecklistExamples } from "./onboarding-checklist";
import { activityFeedExamples } from "./activity-feed";
import { commentThreadExamples } from "./comment-thread";
import { chatPanelExamples } from "./chat-panel";

const EXAMPLES: Record<string, UsageExampleSet> = {
  button: buttonExamples,
  meter: meterExamples,
  tag: tagExamples,
  "tag-group": tagGroupExamples,
  toggle: toggleExamples,
  toolbar: toolbarExamples,
  alert: alertExamples,
  progress: progressExamples,
  skeleton: skeletonExamples,
  spinner: spinnerExamples,
  checkbox: checkboxExamples,
  "radio-group": radioGroupExamples,
  "radio-card-group": radioCardGroupExamples,
  "checkbox-card-group": checkboxCardGroupExamples,
  "video-embed": videoEmbedExamples,
  calendar: calendarExamples,
  attachment: attachmentExamples,
  kbd: kbdExamples,
  "command-menu": commandMenuExamples,
  "page-header": pageHeaderExamples,
  section: sectionExamples,
  "split-section": splitSectionExamples,
  hero: heroExamples,
  "feature-grid": featureGridExamples,
  "feature-tabs": featureTabsExamples,
  metrics: metricsExamples,
  "call-to-action": callToActionExamples,
  pricing: pricingExamples,
  footer: footerExamples,
  "header-nav": headerNavExamples,
  "description-list": descriptionListExamples,
  stat: statExamples,
  item: itemExamples,
  message: messageExamples,
  marker: markerExamples,
  "message-scroller": messageScrollerExamples,
  "prompt-input": promptInputExamples,
  trace: traceExamples,
  "code-block": codeBlockExamples,
  "line-chart": lineChartExamples,
  "area-chart": areaChartExamples,
  "bar-chart": barChartExamples,
  "donut-chart": donutChartExamples,
  "scatter-chart": scatterChartExamples,
  "dot-chart": dotChartExamples,
  "composed-chart": composedChartExamples,
  "waterfall-chart": waterfallChartExamples,
  "funnel-chart": funnelChartExamples,
  "candlestick-chart": candlestickChartExamples,
  "distribution-chart": distributionChartExamples,
  "map-chart": mapChartExamples,
  "gauge-chart": gaugeChartExamples,
  "radar-chart": radarChartExamples,
  "radial-chart": radialChartExamples,
  "histogram-chart": histogramChartExamples,
  "sankey-chart": sankeyChartExamples,
  "tree-chart": treeChartExamples,
  "network-chart": networkChartExamples,
  "gantt-chart": ganttChartExamples,
  "heatmap-chart": heatmapChartExamples,
  "waffle-chart": waffleChartExamples,
  "treemap-chart": treemapChartExamples,
  "sunburst-chart": sunburstChartExamples,
  "marimekko-chart": marimekkoChartExamples,
  sparkline: sparklineExamples,
  drawer: drawerExamples,
  "navigation-menu": navigationMenuExamples,
  "app-shell": appShellExamples,
  switch: switchExamples,
  "segmented-control": segmentedControlExamples,
  select: selectExamples,
  combobox: comboboxExamples,
  input: inputExamples,
  integrations: integrationsExamples,
  "search-input": searchInputExamples,
  "password-input": passwordInputExamples,
  "text-area": textAreaExamples,
  "number-field": numberFieldExamples,
  range: rangeExamples,
  "field-error": fieldErrorExamples,
  "date-input": dateInputExamples,
  "date-range-input": dateRangeInputExamples,
  "date-time-input": dateTimeInputExamples,
  dialog: dialogExamples,
  "alert-dialog": alertDialogExamples,
  sheet: sheetExamples,
  popover: popoverExamples,
  tooltip: tooltipExamples,
  "hover-card": hoverCardExamples,
  menu: menuExamples,
  "context-menu": contextMenuExamples,
  menubar: menubarExamples,
  accordion: accordionExamples,
  collapsible: collapsibleExamples,
  tabs: tabsExamples,
  breadcrumb: breadcrumbExamples,
  pagination: paginationExamples,
  navigation: navigationExamples,
  card: cardExamples,
  careers: careersExamples,
  divider: dividerExamples,
  "scroll-area": scrollAreaExamples,
  avatar: avatarExamples,
  "avatar-group": avatarGroupExamples,
  "avatar-label": avatarLabelExamples,
  awards: awardsExamples,
  icon: iconExamples,
  "pin-input": pinInputExamples,
  "tags-input": tagsInputExamples,
  team: teamExamples,
  locations: locationsExamples,
  reviews: reviewsExamples,
  editable: editableExamples,
  "empty-state": emptyStateExamples,
  events: eventsExamples,
  faq: faqExamples,
  "featured-icon": featuredIconExamples,
  "rating-group": ratingGroupExamples,
  "angle-slider": angleSliderExamples,
  "color-picker": colorPickerExamples,
  "signature-pad": signaturePadExamples,
  listbox: listboxExamples,
  "logo-cloud": logoCloudExamples,
  testimonials: testimonialsExamples,
  "comparison-table": comparisonTableExamples,
  prose: proseExamples,
  "tree-view": treeViewExamples,
  "data-table": dataTableExamples,
  steps: stepsExamples,
  carousel: carouselExamples,
  chip: chipExamples,
  clipboard: clipboardExamples,
  "qr-code": qrCodeExamples,
  timer: timerExamples,
  timeline: timelineExamples,
  banner: bannerExamples,
  marquee: marqueeExamples,
  "file-upload": fileUploadExamples,
  "image-cropper": imageCropperExamples,
  "floating-panel": floatingPanelExamples,
  splitter: splitterExamples,
  tour: tourExamples,
  gallery: galleryExamples,
  contact: contactExamples,
  wizard: wizardExamples,
  "cookie-consent": cookieConsentExamples,
  "status-page": statusPageExamples,
  "collection-header": collectionHeaderExamples,
  "detail-header": detailHeaderExamples,
  "blog-posts": blogPostsExamples,
  portfolio: portfolioExamples,
  changelog: changelogExamples,
  "link-page": linkPageExamples,
  "page-loader": pageLoaderExamples,
  "product-card": productCardExamples,
  "product-grid": productGridExamples,
  cart: cartExamples,
  checkout: checkoutExamples,
  "product-header": productHeaderExamples,
  "category-filters": categoryFiltersExamples,
  "billing-overview": billingOverviewExamples,
  "profile-header": profileHeaderExamples,
  "dashboard-panel": dashboardPanelExamples,
  "auth-form": authFormExamples,
  "settings-section": settingsSectionExamples,
  "resource-page": resourcePageExamples,
  "service-status": serviceStatusExamples,
  "kanban-board": kanbanBoardExamples,
  "todo-list": todoListExamples,
  "event-calendar": eventCalendarExamples,
  "onboarding-checklist": onboardingChecklistExamples,
  "activity-feed": activityFeedExamples,
  "comment-thread": commentThreadExamples,
  "chat-panel": chatPanelExamples,
};

/** Empty for a component whose guidance is all text pairs. */
export function usageExamplesFor(slug: string): UsageExampleSet {
  return EXAMPLES[slug] ?? {};
}

export { EXAMPLES as USAGE_EXAMPLES };
export type { UsageExamplePair, UsageExampleSet } from "./types";

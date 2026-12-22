import type { Type } from "@angular/core";
import { AccordionFixture } from "./accordion.fixture.js";
import { AlertDialogFixture } from "./alert-dialog.fixture.js";
import { AlertFixture } from "./alert.fixture.js";
import { AngleSliderFixture } from "./angle-slider.fixture.js";
import { AvatarFixture } from "./avatar.fixture.js";
import { AvatarGroupFixture } from "./avatar-group.fixture.js";
import { AvatarLabelFixture } from "./avatar-label.fixture.js";
import { BreadcrumbFixture } from "./breadcrumb.fixture.js";
import { ButtonFixture } from "./button.fixture.js";
import { CardFixture } from "./card.fixture.js";
import { CheckboxFixture } from "./checkbox.fixture.js";
import { ClipboardFixture } from "./clipboard.fixture.js";
import { CollapsibleFixture } from "./collapsible.fixture.js";
import { ComboboxFixture } from "./combobox.fixture.js";
import { ComboboxAsyncFixture } from "./combobox-async.fixture.js";
import { ContextMenuFixture } from "./context-menu.fixture.js";
import { DataTableFixture } from "./data-table.fixture.js";
import { DialogFixture } from "./dialog.fixture.js";
import { DividerFixture } from "./divider.fixture.js";
import { EditableFixture } from "./editable.fixture.js";
import { EmptyStateFixture } from "./empty-state.fixture.js";
import { FeaturedIconFixture } from "./featured-icon.fixture.js";
import { FieldFixture } from "./field.fixture.js";
import { FieldErrorFixture } from "./field-error.fixture.js";
import { FieldsetFixture } from "./fieldset.fixture.js";
import { LabelFixture } from "./label.fixture.js";
import { FileUploadFixture } from "./file-upload.fixture.js";
import { HoverCardFixture } from "./hover-card.fixture.js";
import { IconFixture } from "./icon.fixture.js";
import { InputFixture } from "./input.fixture.js";
import { ListboxFixture } from "./listbox.fixture.js";
import { MenuFixture } from "./menu.fixture.js";
import { MenuOptionsFixture } from "./menu-options.fixture.js";
import { MenubarFixture } from "./menubar.fixture.js";
import { MeterFixture } from "./meter.fixture.js";
import { NavigationFixture } from "./navigation.fixture.js";
import { NavSubItemFixture } from "./nav-sub-item.fixture.js";
import { NumberFieldFixture } from "./number-field.fixture.js";
import { PaginationFixture } from "./pagination.fixture.js";
import { PasswordInputFixture } from "./password-input.fixture.js";
import { PinInputFixture } from "./pin-input.fixture.js";
import { PopoverFixture } from "./popover.fixture.js";
import { PopoverInDialogFixture } from "./popover-in-dialog.fixture.js";
import { ProgressFixture } from "./progress.fixture.js";
import { QRCodeFixture } from "./qr-code.fixture.js";
import { RadioGroupFixture } from "./radio-group.fixture.js";
import { VideoEmbedFixture } from "./video-embed.fixture.js";
import { CalendarFixture } from "./calendar.fixture.js";
import { AttachmentFixture } from "./attachment.fixture.js";
import { KbdFixture } from "./kbd.fixture.js";
import {
  PageHeaderFixture,
  SectionHeaderFixture,
  SectionFooterFixture,
} from "./page-header.fixture.js";
import { DescriptionListFixture } from "./description-list.fixture.js";
import { StatFixture } from "./stat.fixture.js";
import { AreaChartFixture } from "./area-chart.fixture.js";
import { BarChartFixture } from "./bar-chart.fixture.js";
import { LinkedChartsFixture } from "./linked-charts.fixture.js";
import { CandlestickChartFixture } from "./candlestick-chart.fixture.js";
import { DonutChartFixture } from "./donut-chart.fixture.js";
import { ComposedChartFixture } from "./composed-chart.fixture.js";
import { DotChartFixture } from "./dot-chart.fixture.js";
import { ScatterChartFixture } from "./scatter-chart.fixture.js";
import { WaterfallChartFixture } from "./waterfall-chart.fixture.js";
import { FunnelChartFixture } from "./funnel-chart.fixture.js";
import { DistributionChartFixture } from "./distribution-chart.fixture.js";
import { MapChartFixture } from "./map-chart.fixture.js";
import { GaugeChartFixture } from "./gauge-chart.fixture.js";
import { RadarChartFixture } from "./radar-chart.fixture.js";
import { RadialChartFixture } from "./radial-chart.fixture.js";
import { HistogramChartFixture } from "./histogram-chart.fixture.js";
import { SankeyChartFixture } from "./sankey-chart.fixture.js";
import { TreeChartFixture } from "./tree-chart.fixture.js";
import { NetworkChartFixture } from "./network-chart.fixture.js";
import { GanttChartFixture } from "./gantt-chart.fixture.js";
import { HeatmapChartFixture } from "./heatmap-chart.fixture.js";
import { WaffleChartFixture } from "./waffle-chart.fixture.js";
import { TreemapChartFixture } from "./treemap-chart.fixture.js";
import { SunburstChartFixture } from "./sunburst-chart.fixture.js";
import { MarimekkoChartFixture } from "./marimekko-chart.fixture.js";
import { LineChartFixture } from "./line-chart.fixture.js";
import { SparklineFixture } from "./sparkline.fixture.js";
import { ContainerFixture } from "./container.fixture.js";
import { GridFixture } from "./grid.fixture.js";
import { SectionFixture } from "./section.fixture.js";
import { SplitSectionFixture } from "./split-section.fixture.js";
import { HeroFixture } from "./hero.fixture.js";
import { FeatureGridFixture } from "./feature-grid.fixture.js";
import { MetricsFixture } from "./metrics.fixture.js";
import { CallToActionFixture } from "./call-to-action.fixture.js";
import { ProseFixture } from "./prose.fixture.js";
import { FooterFixture } from "./footer.fixture.js";
import { PricingFixture } from "./pricing.fixture.js";
import { FAQFixture } from "./faq.fixture.js";
import { LogoCloudFixture } from "./logo-cloud.fixture.js";
import { TestimonialsFixture } from "./testimonials.fixture.js";
import { ComparisonTableFixture } from "./comparison-table.fixture.js";
import { HeaderNavFixture } from "./header-nav.fixture.js";
import { FeatureTabsFixture } from "./feature-tabs.fixture.js";
import { TeamFixture } from "./team.fixture.js";
import { TimelineFixture } from "./timeline.fixture.js";
import { GalleryFixture } from "./gallery.fixture.js";
import { BannerFixture } from "./banner.fixture.js";
import { AwardsFixture } from "./awards.fixture.js";
import { IntegrationsFixture } from "./integrations.fixture.js";
import { ContactFixture } from "./contact.fixture.js";
import { LocationsFixture } from "./locations.fixture.js";
import { WizardFixture } from "./wizard.fixture.js";
import { CookieConsentFixture } from "./cookie-consent.fixture.js";
import { StatusPageFixture } from "./status-page.fixture.js";
import { ReviewsFixture } from "./reviews.fixture.js";
import { CollectionHeaderFixture } from "./collection-header.fixture.js";
import { DetailHeaderFixture } from "./detail-header.fixture.js";
import { BlogPostsFixture } from "./blog-posts.fixture.js";
import { PortfolioFixture } from "./portfolio.fixture.js";
import { CareersFixture } from "./careers.fixture.js";
import { EventsFixture } from "./events.fixture.js";
import { ChangelogFixture } from "./changelog.fixture.js";
import { LinkPageFixture } from "./link-page.fixture.js";
import { PageLoaderFixture } from "./page-loader.fixture.js";
import { ProductCardFixture } from "./product-card.fixture.js";
import { ProductGridFixture } from "./product-grid.fixture.js";
import { ProductHeaderFixture } from "./product-header.fixture.js";
import { CategoryFiltersFixture } from "./category-filters.fixture.js";
import { CartFixture } from "./cart.fixture.js";
import { CheckoutFixture } from "./checkout.fixture.js";
import { AuthFormFixture } from "./auth-form.fixture.js";
import { SettingsSectionFixture } from "./settings-section.fixture.js";
import { BillingOverviewFixture } from "./billing-overview.fixture.js";
import { ProfileHeaderFixture } from "./profile-header.fixture.js";
import { ResourcePageFixture } from "./resource-page.fixture.js";
import { DashboardPanelFixture } from "./dashboard-panel.fixture.js";
import { ServiceStatusFixture } from "./service-status.fixture.js";
import { ActivityFeedFixture } from "./activity-feed.fixture.js";
import { OnboardingChecklistFixture } from "./onboarding-checklist.fixture.js";
import { CommentThreadFixture } from "./comment-thread.fixture.js";
import { TodoListFixture } from "./todo-list.fixture.js";
import { ChatPanelFixture } from "./chat-panel.fixture.js";
import { KanbanBoardFixture } from "./kanban-board.fixture.js";
import { EventCalendarFixture } from "./event-calendar.fixture.js";
import { ItemFixture, ItemGroupFixture } from "./item.fixture.js";
import { BubbleFixture, MessageFixture, MessageGroupFixture } from "./message.fixture.js";
import { MarkerFixture } from "./marker.fixture.js";
import { MessageScrollerFixture } from "./message-scroller.fixture.js";
import { PromptInputFixture } from "./prompt-input.fixture.js";
import { TraceFixture } from "./trace.fixture.js";
import { CodeBlockFixture } from "./code-block.fixture.js";
import { DrawerFixture } from "./drawer.fixture.js";
import { NavigationMenuFixture } from "./navigation-menu.fixture.js";
import { AppShellFixture } from "./app-shell.fixture.js";
import { CommandMenuFixture } from "./command-menu.fixture.js";
import { RadioCardGroupFixture } from "./radio-card-group.fixture.js";
import { CheckboxCardGroupFixture } from "./checkbox-card-group.fixture.js";
import { RangeFixture } from "./range.fixture.js";
import { RatingGroupFixture } from "./rating-group.fixture.js";
import { ScrollAreaFixture } from "./scroll-area.fixture.js";
import { SearchInputFixture } from "./search-input.fixture.js";
import { SegmentedControlFixture } from "./segmented-control.fixture.js";
import { SwitchFixture } from "./switch.fixture.js";
import { SelectFixture } from "./select.fixture.js";
import { SelectInDialogFixture } from "./select-in-dialog.fixture.js";
import { SheetFixture } from "./sheet.fixture.js";
import { SkeletonFixture } from "./skeleton.fixture.js";
import { SpinnerFixture } from "./spinner.fixture.js";
import { SplitterFixture } from "./splitter.fixture.js";
import { StepsFixture } from "./steps.fixture.js";
import { TabsFixture } from "./tabs.fixture.js";
import { ChipFixture } from "./chip.fixture.js";
import { TagFixture } from "./tag.fixture.js";
import { TagGroupFixture } from "./tag-group.fixture.js";
import { TagsInputFixture } from "./tags-input.fixture.js";
import { TextAreaFixture } from "./text-area.fixture.js";
import { TimerFixture } from "./timer.fixture.js";
import { TreeViewFixture } from "./tree-view.fixture.js";
import { ToastFixture } from "./toast.fixture.js";
import { ToggleFixture } from "./toggle.fixture.js";
import { ToolbarFixture } from "./toolbar.fixture.js";
import { TooltipFixture } from "./tooltip.fixture.js";
import { DateInputFixture } from "./date-input.fixture.js";
import { DatePickerFixture } from "./date-picker.fixture.js";
import { DateRangeInputFixture } from "./date-range-input.fixture.js";
import { DateTimeInputFixture } from "./date-time-input.fixture.js";
import { CarouselFixture } from "./carousel.fixture.js";
import { ColorPickerFixture } from "./color-picker.fixture.js";
import { FloatingPanelFixture } from "./floating-panel.fixture.js";
import { ImageCropperFixture } from "./image-cropper.fixture.js";
import { MarqueeFixture } from "./marquee.fixture.js";
import { SignaturePadFixture } from "./signature-pad.fixture.js";
import { TourFixture } from "./tour.fixture.js";
import { TourAnchoredFixture } from "./tour-anchored.fixture.js";

/**
 * Which components the Angular library implements, as far as this gate is
 * concerned.
 *
 * Angular is compared in the browser only. The SSR half of the gate renders
 * React, Svelte and Vue on the server, and putting Angular there would mean
 * `@angular/platform-server` and a second rendering path that no consumer of
 * this library uses — while the browser half already exercises exactly what
 * matters, in the engine the CSS is written for.
 */
export const ANGULAR_FIXTURES: Record<string, Type<unknown>> = {
  Accordion: AccordionFixture,
  Alert: AlertFixture,
  AlertDialog: AlertDialogFixture,
  AngleSlider: AngleSliderFixture,
  Avatar: AvatarFixture,
  AvatarGroup: AvatarGroupFixture,
  AvatarLabel: AvatarLabelFixture,
  Breadcrumb: BreadcrumbFixture,
  Button: ButtonFixture,
  Card: CardFixture,
  Checkbox: CheckboxFixture,
  Clipboard: ClipboardFixture,
  Collapsible: CollapsibleFixture,
  Combobox: ComboboxFixture,
  ComboboxAsync: ComboboxAsyncFixture,
  ContextMenu: ContextMenuFixture,
  DataTable: DataTableFixture,
  Dialog: DialogFixture,
  Divider: DividerFixture,
  Editable: EditableFixture,
  EmptyState: EmptyStateFixture,
  FeaturedIcon: FeaturedIconFixture,
  Field: FieldFixture,
  FieldError: FieldErrorFixture,
  Fieldset: FieldsetFixture,
  Label: LabelFixture,
  FileUpload: FileUploadFixture,
  HoverCard: HoverCardFixture,
  Icon: IconFixture,
  Input: InputFixture,
  Listbox: ListboxFixture,
  Menu: MenuFixture,
  MenuOptions: MenuOptionsFixture,
  Menubar: MenubarFixture,
  Meter: MeterFixture,
  Navigation: NavigationFixture,
  NavSubItem: NavSubItemFixture,
  NumberField: NumberFieldFixture,
  Pagination: PaginationFixture,
  PasswordInput: PasswordInputFixture,
  PinInput: PinInputFixture,
  Popover: PopoverFixture,
  Progress: ProgressFixture,
  QRCode: QRCodeFixture,
  RadioGroup: RadioGroupFixture,
  VideoEmbed: VideoEmbedFixture,
  Calendar: CalendarFixture,
  Attachment: AttachmentFixture,
  Kbd: KbdFixture,
  PageHeader: PageHeaderFixture,
  SectionHeader: SectionHeaderFixture,
  SectionFooter: SectionFooterFixture,
  DescriptionList: DescriptionListFixture,
  Stat: StatFixture,
  LineChart: LineChartFixture,
  AreaChart: AreaChartFixture,
  BarChart: BarChartFixture,
  LinkedCharts: LinkedChartsFixture,
  DonutChart: DonutChartFixture,
  DotChart: DotChartFixture,
  ComposedChart: ComposedChartFixture,
  ScatterChart: ScatterChartFixture,
  WaterfallChart: WaterfallChartFixture,
  FunnelChart: FunnelChartFixture,
  CandlestickChart: CandlestickChartFixture,
  DistributionChart: DistributionChartFixture,
  MapChart: MapChartFixture,
  GaugeChart: GaugeChartFixture,
  RadarChart: RadarChartFixture,
  RadialChart: RadialChartFixture,
  HistogramChart: HistogramChartFixture,
  SankeyChart: SankeyChartFixture,
  TreeChart: TreeChartFixture,
  NetworkChart: NetworkChartFixture,
  GanttChart: GanttChartFixture,
  HeatmapChart: HeatmapChartFixture,
  WaffleChart: WaffleChartFixture,
  TreemapChart: TreemapChartFixture,
  SunburstChart: SunburstChartFixture,
  MarimekkoChart: MarimekkoChartFixture,
  Sparkline: SparklineFixture,
  Item: ItemFixture,
  ItemGroup: ItemGroupFixture,
  Message: MessageFixture,
  MessageGroup: MessageGroupFixture,
  Bubble: BubbleFixture,
  Marker: MarkerFixture,
  MessageScroller: MessageScrollerFixture,
  PromptInput: PromptInputFixture,
  Trace: TraceFixture,
  CodeBlock: CodeBlockFixture,
  Drawer: DrawerFixture,
  NavigationMenu: NavigationMenuFixture,
  AppShell: AppShellFixture,
  CommandMenu: CommandMenuFixture,
  RadioCardGroup: RadioCardGroupFixture,
  CheckboxCardGroup: CheckboxCardGroupFixture,
  Range: RangeFixture,
  RatingGroup: RatingGroupFixture,
  ScrollArea: ScrollAreaFixture,
  SearchInput: SearchInputFixture,
  SegmentedControl: SegmentedControlFixture,
  Switch: SwitchFixture,
  Select: SelectFixture,
  SelectInDialog: SelectInDialogFixture,
  Sheet: SheetFixture,
  Skeleton: SkeletonFixture,
  Spinner: SpinnerFixture,
  Splitter: SplitterFixture,
  Steps: StepsFixture,
  Tabs: TabsFixture,
  Tag: TagFixture,
  TagGroup: TagGroupFixture,
  Chip: ChipFixture,
  TagsInput: TagsInputFixture,
  TextArea: TextAreaFixture,
  Timer: TimerFixture,
  Toast: ToastFixture,
  Toggle: ToggleFixture,
  Toolbar: ToolbarFixture,
  TreeView: TreeViewFixture,
  Tooltip: TooltipFixture,
  /**
   * Not a component — an *arrangement* of two of them, and the one this port was
   * most likely to get wrong. It has no React counterpart to be compared
   * against; what it proves is asserted directly in the browser spec.
   */
  PopoverInDialog: PopoverInDialogFixture,
  DateInput: DateInputFixture,
  DatePicker: DatePickerFixture,
  DateRangeInput: DateRangeInputFixture,
  DateTimeInput: DateTimeInputFixture,
  Carousel: CarouselFixture,
  ColorPicker: ColorPickerFixture,
  FloatingPanel: FloatingPanelFixture,
  ImageCropper: ImageCropperFixture,
  Marquee: MarqueeFixture,
  SignaturePad: SignaturePadFixture,
  Tour: TourFixture,
  TourAnchored: TourAnchoredFixture,
  // The blocks (@ui-organized/angular-blocks).
  Section: SectionFixture,
  Container: ContainerFixture,
  Grid: GridFixture,
  SplitSection: SplitSectionFixture,
  Hero: HeroFixture,
  FeatureGrid: FeatureGridFixture,
  Metrics: MetricsFixture,
  CallToAction: CallToActionFixture,
  Prose: ProseFixture,
  Footer: FooterFixture,
  Pricing: PricingFixture,
  FAQ: FAQFixture,
  LogoCloud: LogoCloudFixture,
  Testimonials: TestimonialsFixture,
  ComparisonTable: ComparisonTableFixture,
  HeaderNav: HeaderNavFixture,
  FeatureTabs: FeatureTabsFixture,
  Team: TeamFixture,
  Timeline: TimelineFixture,
  Gallery: GalleryFixture,
  Banner: BannerFixture,
  Awards: AwardsFixture,
  Integrations: IntegrationsFixture,
  Contact: ContactFixture,
  Locations: LocationsFixture,
  Wizard: WizardFixture,
  CookieConsent: CookieConsentFixture,
  StatusPage: StatusPageFixture,
  Reviews: ReviewsFixture,
  CollectionHeader: CollectionHeaderFixture,
  DetailHeader: DetailHeaderFixture,
  BlogPosts: BlogPostsFixture,
  Portfolio: PortfolioFixture,
  Careers: CareersFixture,
  Events: EventsFixture,
  Changelog: ChangelogFixture,
  LinkPage: LinkPageFixture,
  PageLoader: PageLoaderFixture,
  ProductCard: ProductCardFixture,
  ProductGrid: ProductGridFixture,
  ProductHeader: ProductHeaderFixture,
  CategoryFilters: CategoryFiltersFixture,
  Cart: CartFixture,
  Checkout: CheckoutFixture,
  AuthForm: AuthFormFixture,
  SettingsSection: SettingsSectionFixture,
  BillingOverview: BillingOverviewFixture,
  ProfileHeader: ProfileHeaderFixture,
  ResourcePage: ResourcePageFixture,
  DashboardPanel: DashboardPanelFixture,
  ServiceStatus: ServiceStatusFixture,
  ActivityFeed: ActivityFeedFixture,
  OnboardingChecklist: OnboardingChecklistFixture,
  CommentThread: CommentThreadFixture,
  TodoList: TodoListFixture,
  ChatPanel: ChatPanelFixture,
  KanbanBoard: KanbanBoardFixture,
  EventCalendar: EventCalendarFixture,
};

export function angularFixtureFor(component: string): Type<unknown> {
  const fixture = ANGULAR_FIXTURES[component];
  if (!fixture) throw new Error(`parity harness: no Angular fixture for "${component}"`);
  return fixture;
}

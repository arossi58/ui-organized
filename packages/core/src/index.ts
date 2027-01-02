// The framework-neutral JavaScript API: cva variant recipes and pure helpers.
//
// Nothing in this file — or anything it reaches — may import a framework or
// touch the DOM. Four component libraries consume it, and the moment it needs
// React it stops being shareable. Node-only tooling lives behind the separate
// "./contract" entry for the same reason.
//
// The recipes are plain functions from props to a class string, and the classes
// they name are defined in the stylesheets alongside them.

export { CONTROL_ICON_SIZE, CONTROL_TEXT_CLASS } from "./controlSize.js";
export type { ControlSize } from "./controlSize.js";

export { OMIT_ARIA, clipboardTriggerLabel, closeTriggerLabel, popupControls } from "./aria.js";

export { initials } from "./initials.js";

export { createIconRegistry } from "./icons/registry.js";
export type {
  IconLibrary,
  IconNameMap,
  IconRegistry,
  IconSet,
  RegisterIconsOptions,
  SystemGlyphMap,
} from "./icons/registry.js";
export { isNativeName, toNativeName } from "./icons/nativeName.js";
/** @internal The components' own glyphs; never a public icon name. */
export { SYSTEM_GLYPHS } from "./icons/systemGlyphs.js";
export type { SystemGlyph } from "./icons/systemGlyphs.js";
export {
  DEFAULT_ICON_CONFIG,
  ICON_VIEWBOX,
  resolveSystemGlyph,
  resolveIconStroke,
  resolveIconSvgProps,
} from "./icons/resolve.js";
export type { IconConfig, IconStyle } from "./icons/resolve.js";

export {
  formatOklch,
  formatOklchComponents,
  oklchToRgba,
  parseOklch,
  rgbaToOklch,
  toParsableColor,
} from "./color/oklch.js";
export type { Oklch, Rgba } from "./color/oklch.js";
export {
  COLOR_NOTATIONS,
  COLOR_NOTATION_FIELDS,
  INITIAL_NOTATION,
  MACHINE_FORMAT,
  formatChannel,
  normalizeHex,
  readChannelInput,
} from "./color/notation.js";
export type {
  ColorChannelField,
  ColorChannelName,
  ColorField,
  ColorNotation,
  ColorNotationOption,
  ColorPickerFormat,
  ColorTextField,
} from "./color/notation.js";

export {
  defaultPaginationCompactLabel,
  fitPagination,
  getPageItems,
  observePaginationFit,
  PAGINATION_COMPACT_ATTRIBUTE,
  PAGINATION_FULL_WIDTH_PROPERTY,
  range,
  withEllipsisPages,
} from "./pagination.js";
export type {
  Ellipsis,
  PageItem,
  PaginationFitOptions,
  PaginationListLike,
  PaginationRootLike,
} from "./pagination.js";

// What form controls submit: `formValue="data"`, the rating's empty value, and
// the visually-hidden style that lets the browser report a required field.
export {
  VISUALLY_HIDDEN_CSS,
  dateFormValues,
  numberFormValue,
  passFocus,
  ratingFormValue,
  visuallyHiddenStyle,
} from "./formValue.js";
export type { FormValue } from "./formValue.js";

// The text a NumberField writes a number as, in its locale and format.
export { createNumberFieldText, numberText } from "./numberText.js";
export type { NumberFieldText } from "./numberText.js";

export {
  addDays,
  addMonths,
  clampYMD,
  compareYMD,
  dateToYMD,
  dayLabel,
  endOfMonth,
  isSameMonth,
  isSameYMD,
  isWithin,
  monthGrid,
  monthLabel,
  monthName,
  pad2,
  parseISODate,
  presetWithin,
  resolveDatePreset,
  startOfMonth,
  startOfWeek,
  toISODate,
  todayYMD,
  weekdayLabels,
  ymdToDate,
} from "./date/dateUtils.js";
export type { YMD, YMDRange, DatePresetName, DatePresetValue } from "./date/dateUtils.js";
export { firstDayOfWeek, formatTypedDate, isWeekendDay, pastedDateText, readTypedDate, typedDatePlaceholder } from "./date/typedDate.js";
export { calendarPanelStyles } from "./components/Calendar/Calendar.styles.js";
export type { CalendarPanelVariants } from "./components/Calendar/Calendar.styles.js";

export { accordionStyles } from "./components/Accordion/Accordion.styles.js";
export type { AccordionVariants } from "./components/Accordion/Accordion.styles.js";
export { alertStyles } from "./components/Alert/Alert.styles.js";
export type { AlertVariants } from "./components/Alert/Alert.styles.js";
export { angleSliderStyles } from "./components/AngleSlider/AngleSlider.styles.js";
export type { AngleSliderVariants } from "./components/AngleSlider/AngleSlider.styles.js";
export {
  avatarStyles,
  AVATAR_STATUS_LABEL,
  AVATAR_BADGE_ICON_SIZE,
  type AvatarStatus,
} from "./components/Avatar/Avatar.styles.js";
export type { AvatarVariants } from "./components/Avatar/Avatar.styles.js";
export {
  avatarGroupStyles,
  splitAvatarGroup,
  defaultAvatarGroupMoreLabel,
} from "./components/AvatarGroup/AvatarGroup.styles.js";
export type { AvatarGroupVariants } from "./components/AvatarGroup/AvatarGroup.styles.js";
export {
  avatarLabelStyles,
  AVATAR_LABEL_TEXT_CLASS,
  avatarLabelAnnouncement,
  type AvatarLabelSize,
} from "./components/AvatarLabel/AvatarLabel.styles.js";
export type { AvatarLabelVariants } from "./components/AvatarLabel/AvatarLabel.styles.js";
export { buttonStyles } from "./components/Button/Button.styles.js";
export type { ButtonVariants } from "./components/Button/Button.styles.js";
export { cardStyles } from "./components/Card/Card.styles.js";
export type { CardVariants } from "./components/Card/Card.styles.js";
export { carouselStyles, keepCarouselOnPage } from "./components/Carousel/Carousel.styles.js";
export type {
  CarouselPagePosition,
  CarouselStrip,
  CarouselVariants,
  CarouselWindow,
} from "./components/Carousel/Carousel.styles.js";
export { checkboxBaseClass } from "./components/Checkbox/Checkbox.styles.js";
export { chipStyles, chipSegmentStyles } from "./components/Chip/Chip.styles.js";
export type { ChipSegmentPart } from "./components/Chip/Chip.styles.js";
export { clipboardStyles } from "./components/Clipboard/Clipboard.styles.js";
export type { ClipboardVariants } from "./components/Clipboard/Clipboard.styles.js";
export { colorPickerStyles } from "./components/ColorPicker/ColorPicker.styles.js";
export type { ColorPickerVariants } from "./components/ColorPicker/ColorPicker.styles.js";
export { comboboxFieldStyles, comboboxTextOnLeave } from "./components/Combobox/Combobox.styles.js";
export type { ComboboxVariants } from "./components/Combobox/Combobox.styles.js";
export { dateInputFieldStyles } from "./components/DateInput/DateInput.styles.js";
export type { DateInputVariants } from "./components/DateInput/DateInput.styles.js";
export { datePickerStyles } from "./components/DatePicker/DatePicker.styles.js";
export type { DatePickerVariants } from "./components/DatePicker/DatePicker.styles.js";
export { dateRangeInputFieldStyles } from "./components/DateRangeInput/DateRangeInput.styles.js";
export type { DateRangeInputVariants } from "./components/DateRangeInput/DateRangeInput.styles.js";
export { dateTimeInputFieldStyles } from "./components/DateTimeInput/DateTimeInput.styles.js";
export type { DateTimeInputVariants } from "./components/DateTimeInput/DateTimeInput.styles.js";
export { dialogStyles } from "./components/Dialog/Dialog.styles.js";
export type { DialogVariants } from "./components/Dialog/Dialog.styles.js";
export { dividerStyles } from "./components/Divider/Divider.styles.js";
export type { DividerVariants } from "./components/Divider/Divider.styles.js";
export { editableStyles } from "./components/Editable/Editable.styles.js";
export type { EditableVariants } from "./components/Editable/Editable.styles.js";
export {
  emptyStateStyles,
  EMPTY_STATE_ICON_SIZE,
  EMPTY_STATE_TEXT_CLASS,
  type EmptyStateSize,
} from "./components/EmptyState/EmptyState.styles.js";
export type { EmptyStateVariants } from "./components/EmptyState/EmptyState.styles.js";
export { fieldStyles } from "./components/Field/Field.styles.js";
export type { FieldVariants } from "./components/Field/Field.styles.js";
export {
  featuredIconStyles,
  FEATURED_ICON_GLYPH_SIZE,
  type FeaturedIconSize,
} from "./components/FeaturedIcon/FeaturedIcon.styles.js";
export type { FeaturedIconVariants } from "./components/FeaturedIcon/FeaturedIcon.styles.js";
export { fileUploadStyles } from "./components/FileUpload/FileUpload.styles.js";
export type { FileUploadVariants } from "./components/FileUpload/FileUpload.styles.js";
export { floatingPanelStyles } from "./components/FloatingPanel/FloatingPanel.styles.js";
export type { FloatingPanelVariants } from "./components/FloatingPanel/FloatingPanel.styles.js";
export { iconBaseClass } from "./components/Icon/Icon.styles.js";
export { imageCropperStyles } from "./components/ImageCropper/ImageCropper.styles.js";
export type { ImageCropperVariants } from "./components/ImageCropper/ImageCropper.styles.js";
export { inputFieldStyles } from "./components/Input/Input.styles.js";
export type { InputVariants } from "./components/Input/Input.styles.js";
export { listboxStyles } from "./components/Listbox/Listbox.styles.js";
export type { ListboxVariants } from "./components/Listbox/Listbox.styles.js";
export {
  marqueeStyles,
  MARQUEE_PAUSE_LABEL,
  MARQUEE_PLAY_LABEL,
} from "./components/Marquee/Marquee.styles.js";
export type { MarqueeVariants } from "./components/Marquee/Marquee.styles.js";
export { meterStyles } from "./components/Meter/Meter.styles.js";
export type { MeterVariants } from "./components/Meter/Meter.styles.js";
export {
  navItemStyles,
  navSubItemStyles,
  SIDEBAR_NAVIGATION_SELECTOR,
  isSidebarNavigation,
} from "./components/Navigation/Navigation.styles.js";
export type {
  NavItemVariants,
  NavSubItemVariants,
} from "./components/Navigation/Navigation.styles.js";
export { numberFieldStyles } from "./components/NumberField/NumberField.styles.js";
export type { NumberFieldVariants } from "./components/NumberField/NumberField.styles.js";
export { passwordInputFieldStyles } from "./components/PasswordInput/PasswordInput.styles.js";
export type { PasswordInputVariants } from "./components/PasswordInput/PasswordInput.styles.js";
export { pinInputBackspace, pinInputStyles } from "./components/PinInput/PinInput.styles.js";
export type { PinInputVariants } from "./components/PinInput/PinInput.styles.js";
export { progressStyles } from "./components/Progress/Progress.styles.js";
export type { ProgressVariants } from "./components/Progress/Progress.styles.js";
export { qrCodeStyles } from "./components/QRCode/QRCode.styles.js";
export type { QRCodeVariants } from "./components/QRCode/QRCode.styles.js";
export { radioGroupStyles } from "./components/Radio/Radio.styles.js";
export type { RadioGroupVariants } from "./components/Radio/Radio.styles.js";
export { radioCardGroupStyles } from "./components/RadioCardGroup/RadioCardGroup.styles.js";
export type { RadioCardGroupVariants } from "./components/RadioCardGroup/RadioCardGroup.styles.js";
export { checkboxCardGroupStyles } from "./components/CheckboxCardGroup/CheckboxCardGroup.styles.js";
export type { CheckboxCardGroupVariants } from "./components/CheckboxCardGroup/CheckboxCardGroup.styles.js";
export { rangeStyles } from "./components/Range/Range.styles.js";
export type { RangeVariants } from "./components/Range/Range.styles.js";
export { ratingGroupStyles } from "./components/RatingGroup/RatingGroup.styles.js";
export type { RatingGroupVariants } from "./components/RatingGroup/RatingGroup.styles.js";
export { searchInputFieldStyles } from "./components/SearchInput/SearchInput.styles.js";
export type { SearchInputVariants } from "./components/SearchInput/SearchInput.styles.js";
export { segmentedControlStyles } from "./components/SegmentedControl/SegmentedControl.styles.js";
export type { SegmentedControlVariants } from "./components/SegmentedControl/SegmentedControl.styles.js";
export { selectFieldStyles } from "./components/Select/Select.styles.js";
export type { SelectVariants } from "./components/Select/Select.styles.js";
export { sheetStyles } from "./components/Sheet/Sheet.styles.js";
export type { SheetVariants } from "./components/Sheet/Sheet.styles.js";
export { signaturePadStyles } from "./components/SignaturePad/SignaturePad.styles.js";
export type { SignaturePadVariants } from "./components/SignaturePad/SignaturePad.styles.js";
export { skeletonStyles } from "./components/Skeleton/Skeleton.styles.js";
export type { SkeletonVariants } from "./components/Skeleton/Skeleton.styles.js";
export { spinnerStyles } from "./components/Spinner/Spinner.styles.js";
export type { SpinnerVariants } from "./components/Spinner/Spinner.styles.js";
export { splitterStyles } from "./components/Splitter/Splitter.styles.js";
export type { SplitterVariants } from "./components/Splitter/Splitter.styles.js";
export { stepsStyles } from "./components/Steps/Steps.styles.js";
export type { StepsVariants } from "./components/Steps/Steps.styles.js";
export { switchBaseClass } from "./components/Switch/Switch.styles.js";
export { tabsStyles } from "./components/Tabs/Tabs.styles.js";
export type { TabsVariants } from "./components/Tabs/Tabs.styles.js";
export { tagStyles, resolveTagAppearance, type TagAppearance } from "./components/Tag/Tag.styles.js";
export type { TagVariants } from "./components/Tag/Tag.styles.js";
export {
  tagGroupStyles,
  TAG_GROUP_TAG_SIZE,
  TAG_GROUP_TEXT_CLASS,
  TAG_GROUP_ICON_SIZE,
  type TagGroupSize,
} from "./components/TagGroup/TagGroup.styles.js";
export type { TagGroupVariants } from "./components/TagGroup/TagGroup.styles.js";
export { tagsInputStyles } from "./components/TagsInput/TagsInput.styles.js";
export type { TagsInputVariants } from "./components/TagsInput/TagsInput.styles.js";
export { textAreaFieldStyles } from "./components/TextArea/TextArea.styles.js";
export type { TextAreaVariants } from "./components/TextArea/TextArea.styles.js";
export { timerStyles } from "./components/Timer/Timer.styles.js";
export type { TimerVariants } from "./components/Timer/Timer.styles.js";
export { toastStyles } from "./components/Toast/Toast.styles.js";
export type { ToastVariants } from "./components/Toast/Toast.styles.js";
export { toggleStyles } from "./components/Toggle/Toggle.styles.js";
export type { ToggleVariants } from "./components/Toggle/Toggle.styles.js";
export {
  tourStyles,
  tourClipPath,
  growTourRect,
  observeDocumentHeight,
  scrollTourTargetIntoView,
  defaultTourActions,
  TOUR_SPOTLIGHT_OFFSET,
  TOUR_GUTTER,
} from "./components/Tour/Tour.styles.js";
export type {
  TourVariants,
  TourRect,
  TourDefaultAction,
  TourDocument,
  TourTarget,
} from "./components/Tour/Tour.styles.js";
export { treeViewStyles } from "./components/TreeView/TreeView.styles.js";
export type { TreeViewVariants } from "./components/TreeView/TreeView.styles.js";
export { videoEmbedStyles, videoEmbedKind, VIDEO_EMBED_ALLOW } from "./components/VideoEmbed/VideoEmbed.styles.js";
export type { VideoEmbedVariants } from "./components/VideoEmbed/VideoEmbed.styles.js";
export { attachmentStyles, formatFileSize, clampProgress } from "./components/Attachment/Attachment.styles.js";
export type { AttachmentVariants, AttachmentStatus } from "./components/Attachment/Attachment.styles.js";
export { fitTagCount, measureTagRow, TAG_MORE_WIDTH } from "./tagOverflow.js";
export type { TagRowLike } from "./tagOverflow.js";
export { followCurrentStep, scrollCurrentStepIntoView, STEPS_FOCUS_ROOM } from "./stepsScroll.js";
export type { StepsListLike, StepsRootLike } from "./stepsScroll.js";
export {
  detectPlatform,
  formatKey,
  hotkeyKeys,
  parseHotkey,
  matchesHotkey,
  isTextEntry,
  isComposingKey,
} from "./keys.js";
export type {
  KeyPlatform,
  KeyLabel,
  Hotkey,
  KeyEventLike,
  NavigatorLike,
  ComposingKeyEventLike,
} from "./keys.js";
export {
  MIRRORED_GLYPHS,
  ICON_MIRROR_CLASS,
  isMirroredGlyph,
  arrowStep,
  logicalKey,
  localeDirection,
  localeForDirection,
} from "./direction.js";
export type { Direction } from "./direction.js";
export {
  TYPEAHEAD_TIMEOUT,
  createTypeaheadState,
  isTypingAhead,
  isTypeaheadKey,
  typeahead,
} from "./typeahead.js";
export type { TypeaheadState, TypeaheadKeyEvent, TypeaheadOptions } from "./typeahead.js";
export { createContains } from "./contains.js";
export { COMBOBOX_LIMIT, COMBOBOX_MORE_MESSAGE, limitMatches } from "./comboboxLimit.js";
export type { LimitedMatches } from "./comboboxLimit.js";
export { kbdStyles, kbdLabels } from "./components/Kbd/Kbd.styles.js";
export type { KbdVariants, KbdPlatform } from "./components/Kbd/Kbd.styles.js";
export {
  filterCommandItems,
  groupCommandItems,
  firstCommand,
  orderCommandItems,
} from "./components/CommandMenu/CommandMenu.styles.js";
export type { CommandMenuItemLike } from "./components/CommandMenu/CommandMenu.styles.js";
export {
  pageHeaderStyles,
  sectionHeaderStyles,
  sectionFooterStyles,
  PAGE_HEADER_TEXT_CLASS,
  SECTION_HEADER_TEXT_CLASS,
  SECTION_HEADER_HOOKS,
  SECTION_FOOTER_TEXT_CLASS,
} from "./components/PageHeader/PageHeader.styles.js";
export type {
  PageHeaderVariants,
  PageHeaderSize,
  SectionHeaderVariants,
  SectionHeaderSize,
  SectionHeaderHook,
  SectionFooterVariants,
} from "./components/PageHeader/PageHeader.styles.js";
export { descriptionListStyles } from "./components/DescriptionList/DescriptionList.styles.js";
export type { DescriptionListVariants } from "./components/DescriptionList/DescriptionList.styles.js";
export {
  statStyles,
  statClass,
  resolveStatSentiment,
  STAT_SENTIMENT_TAG_VARIANT,
  STAT_TREND_GLYPH,
  STAT_TREND_LABEL,
  STAT_TEXT_CLASS,
} from "./components/Stat/Stat.styles.js";
export type { StatVariants, StatSize, StatTrend, StatSentiment } from "./components/Stat/Stat.styles.js";
export {
  itemStyles,
  itemGroupStyles,
  ITEM_TEXT_CLASS,
  ITEM_ICON_SIZE,
  type ItemVariants,
  type ItemGroupVariants,
  type ItemSize,
  type ItemVariant,
} from "./components/Item/Item.styles.js";
export {
  messageStyles,
  messageGroupStyles,
  bubbleStyles,
  MESSAGE_TEXT_CLASS,
  type MessageAlign,
  type MessageVariants,
  type MessageGroupVariants,
  type BubbleVariant,
  type BubbleVariants,
} from "./components/Message/Message.styles.js";
export {
  markerStyles,
  MARKER_TEXT_CLASS,
  MARKER_ICON_SIZE,
  type MarkerVariant,
  type MarkerAlign,
  type MarkerVariants,
} from "./components/Marker/Marker.styles.js";
export {
  messageScrollerStyles,
  MESSAGE_SCROLLER_DEFAULTS,
  type MessageScrollerPosition,
} from "./components/MessageScroller/MessageScroller.styles.js";
export {
  promptInputStyles,
  PROMPT_INPUT_DEFAULTS,
  type PromptInputStatus,
} from "./components/PromptInput/PromptInput.styles.js";
export {
  isPromptSubmitKey,
  isPromptBusy,
  canSubmitPrompt,
  pressFocusesPrompt,
  type PromptKeyEventLike,
} from "./promptInput.js";
export {
  traceStyles,
  traceStepStyles,
  TRACE_STEP_STATUS_LABELS,
  TRACE_TEXT_CLASS,
  TRACE_ICON_SIZE,
  type TraceStepStatus,
  type TraceStepVariants,
} from "./components/Trace/Trace.styles.js";
export { traceStepOpen } from "./trace.js";
export {
  codeBlockStyles,
  codeBlockTheme,
  codeBlockMaxHeight,
  CODE_BLOCK_TITLE_CLASS,
  type CodeBlockVariants,
  type CodeBlockVariant,
} from "./components/CodeBlock/CodeBlock.styles.js";
export {
  buildCodeLines,
  splitCodeLines,
  splitHighlightedLines,
  parseLineSpec,
  diffKindOf,
  lineNumberDigits,
} from "./codeLines.js";
export type { CodeLine, CodeDiffKind, CodeHighlighter, CodeLineSpec, BuildCodeLinesOptions } from "./codeLines.js";
export { DRAWER_CLASS, DRAWER_CLOSE_ICON_SIZE } from "./components/Drawer/Drawer.styles.js";
export {
  NAVIGATION_MENU_CLASS,
  NAVIGATION_MENU_CHEVRON_SIZE,
  NAVIGATION_MENU_LINK_ICON_SIZE,
  NAVIGATION_MENU_OPEN_DELAY,
  NAVIGATION_MENU_CLOSE_DELAY,
  navigationMenuContentStyles,
  type NavigationMenuContentVariants,
  type NavigationMenuColumns,
} from "./components/NavigationMenu/NavigationMenu.styles.js";
export {
  appShellStyles,
  appShellNarrowQuery,
  appShellDataLayout,
  resolveAppShellLayout,
  APP_SHELL_CLASS,
  APP_SHELL_BREAKPOINT,
  APP_HEADER_CLASS,
  APP_HEADER_MENU_ICON_SIZE,
  type AppShellVariants,
  type AppShellLayout,
  type AppShellResolvedLayout,
  type AppShellScroll,
} from "./components/AppShell/AppShell.styles.js";
export {
  DRAWER_SWIPE,
  drawerDragOffset,
  drawerDragStarted,
  drawerReleaseVelocity,
  drawerShouldDismiss,
  drawerSwipeProgress,
  drawerSwipeStrength,
} from "./drawerSwipe.js";
export type { DrawerSwipeSample } from "./drawerSwipe.js";

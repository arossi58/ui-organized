export { UioPart, stateFlag, UIO_PART_ATTRIBUTES } from "./lib/part.js";
export { UioAlert, type AlertVariant } from "./lib/alert/alert.js";
export { UioButton, type ButtonIntent } from "./lib/button/button.js";
export { UioFieldError } from "./lib/field-error/field-error.js";
export { HostPresence } from "./lib/host-presence.js";
export { provideDirection, injectDirection } from "./lib/direction.js";
export { UioInteractionState } from "./lib/interaction-state.js";
export { UioSwitch } from "./lib/switch/switch.js";
export { UioCheckbox } from "./lib/checkbox/checkbox.js";
export { UioFieldContext, type FieldDescribedPart } from "./lib/field/field-context.js";
export {
  UioField,
  UioFieldLabel,
  UioLabel,
  UioFieldControl,
  UioFieldDescription,
  type FieldLayout,
} from "./lib/field/field.js";
export { UioFieldset, UioFieldsetLegend, withFieldsetDisabled } from "./lib/field/fieldset.js";
export { UioInput, UioInputStartAddon, UioInputEndAddon, type InputSize } from "./lib/input/input.js";
export { UioTextArea, type TextAreaSize, type TextAreaResize } from "./lib/text-area/text-area.js";
export { UioRadioGroup, type RadioOption, type RadioOrientation } from "./lib/radio/radio.js";
export {
  UioRadioCardGroup,
  type SelectionCardOption,
  type SelectionCardColumns,
  type SelectionCardSize,
  type SelectionCardIndicator,
} from "./lib/radio-card-group/radio-card-group.js";
export { UioCheckboxCardGroup } from "./lib/checkbox-card-group/checkbox-card-group.js";
export { VISUALLY_HIDDEN_INPUT, injectMachineIds, nextMachineId } from "./lib/part-ids.js";
export {
  UioCard,
  UioCardHeader,
  UioCardBody,
  UioCardFooter,
  type CardVariant,
  type CardPadding,
} from "./lib/card/card.js";
export { UioDivider, type DividerOrientation, type DividerSpacing, type DividerLabelPosition } from "./lib/divider/divider.js";
export { UioTag, type TagVariant, type TagSize, type TagShape, type TagAppearance } from "./lib/tag/tag.js";
export {
  UioTagGroup,
  type TagGroupVariant,
  type TagGroupSize,
  type TagGroupTagPosition,
} from "./lib/tag-group/tag-group.js";
export { UioChip, UioChipSegment } from "./lib/chip/chip.js";
// Re-exported from core, the way React's Chip barrel does: a segment's `part`
// is one of these, and a consumer cannot name the input's type without it.
export type { ChipSegmentPart } from "@ui-organized/core";
export {
  UioSkeleton,
  UioSkeletonGroup,
  toCssSize,
  type SkeletonVariant,
} from "./lib/skeleton/skeleton.js";
export { UioSpinner, type SpinnerSize } from "./lib/spinner/spinner.js";
export {
  UioFeaturedIcon,
  type FeaturedIconVariant,
  type FeaturedIconAppearance,
  type FeaturedIconShape,
  type FeaturedIconSize,
} from "./lib/featured-icon/featured-icon.js";
export {
  UioEmptyState,
  UioEmptyStateMedia,
  UioEmptyStateActions,
  type EmptyStateSize,
} from "./lib/empty-state/empty-state.js";
export {
  getIconSet,
  registerIconSet,
  registeredLibraries,
  // `registerIcons` with the library spelled out. Apps import the bound one from
  // the library's subpath; this is for setups that pass `icons` explicitly.
  registerIcons as registerLibraryIcons,
  registeredNames,
  ngIconsSvgProps,
  type IconLibrary,
  type IconMarkup,
  type IconNameMap,
  type IconSet,
  type RegisterIconsOptions,
  type SystemGlyphMap,
} from "./lib/icons/registry.js";
export {
  UIO_ICON_CONFIG,
  injectIconConfig,
  provideIconConfig,
  type UioIconConfig,
} from "./lib/icons/icon-config.js";
export { UioIcon, applySvgProps, parseIconMarkup, type IconName } from "./lib/icons/icon.js";
/**
 * @internal For the sibling packages (`@ui-organized/angular-table`) to draw the
 * same glyphs the components do. Not an icon vocabulary: apps name icons the
 * way their library does, with `uioIcon name` and `registerIcons`.
 */
export { glyph as internalGlyph, type IconGlyph } from "./lib/icons/glyph.js";
/** The native name an icon export registers under: `XMarkIcon` → `"x-mark"`. */
export { toNativeName } from "@ui-organized/core";
export { UioOverlayStacking, applyOverlayStacking } from "./lib/overlay/stacking.js";
export {
  createSurface,
  applySurfaceStacking,
  raiseSurface,
  setSurfaceInteractive,
} from "./lib/overlay/surface.js";
export {
  anchoredPositions,
  toPlacement,
  sideOf,
  type OverlaySide,
  type OverlayAlign,
  type OverlayPlacement,
  type AnchoredPosition,
} from "./lib/overlay/anchor.js";
export { pushLayer, removeLayer, type DismissibleLayer } from "./lib/overlay/dismiss.js";
export { hideOthersFrom } from "./lib/overlay/aria-hidden.js";
export { firstFocusable, focusInside, restoreFocus } from "./lib/overlay/focus.js";
export { UioDialogContext } from "./lib/dialog/dialog-context.js";
export {
  UioDialog,
  UioDialogTrigger,
  UioDialogTitle,
  UioDialogDescription,
  UioDialogFooter,
  UioDialogClose,
  type DialogSize,
} from "./lib/dialog/dialog.js";
export { flushNow } from "./lib/overlay/flush.js";
export { AnchoredSurface } from "./lib/overlay/anchored.js";
export { UioPopoverContext } from "./lib/popover/popover-context.js";
export {
  UioPopover,
  UioPopoverTrigger,
  UioPopoverTitle,
  UioPopoverDescription,
  UioPopoverClose,
} from "./lib/popover/popover.js";
export {
  UioTooltip,
  UioTooltipSurface,
  UioTooltipDelays,
  provideTooltipDelays,
  type TooltipSurfaceState,
} from "./lib/tooltip/tooltip.js";
export { firstEnabled, moveHighlight, inDomOrder, type Navigable } from "./lib/overlay/roving.js";
export {
  UioMenu,
  UioMenuTrigger,
  UioMenuItem,
  UioMenuSeparator,
  UioMenuGroup,
  UioMenuGroupLabel,
  UioMenuCheckboxItem,
  UioMenuRadioGroup,
  UioMenuRadioItem,
} from "./lib/menu/menu.js";
export {
  UioSelect,
  type SelectOption,
  type SelectSize,
  type SelectVariant,
} from "./lib/select/select.js";
export { UioTabs, type TabItem, type TabsOrientation, type TabsSize, type TabsVariant } from "./lib/tabs/tabs.js";
export {
  UioAccordion,
  type AccordionHeadingLevel,
  type AccordionItem,
  type AccordionSize,
  type AccordionVariant,
} from "./lib/accordion/accordion.js";
export {
  UioToaster,
  UioToastRegion,
  type ToastAction,
  type ToastOptions,
  type ToastRecord,
  type ToastStatus,
} from "./lib/toast/toast.js";
export { UioBreadcrumb, type BreadcrumbItem } from "./lib/breadcrumb/breadcrumb.js";
export { UioMenubarContext } from "./lib/menubar/menubar-context.js";
export { UioMenubar, type MenubarOrientation } from "./lib/menubar/menubar.js";
export { UioToolbar, UioToolbarGroup, type ToolbarOrientation } from "./lib/toolbar/toolbar.js";
export { UioMeter, type MeterSize, type MeterVariant } from "./lib/meter/meter.js";
export { UioPagination } from "./lib/pagination/pagination.js";
export { UioNavContext } from "./lib/navigation/nav-context.js";
export {
  UioNavItem,
  UioNavSubItem,
  UioNavProvider,
  UioSidebar,
  type NavSubItem,
} from "./lib/navigation/navigation.js";
export {
  UioCollapsibleContext,
  type CollapsiblePhase,
} from "./lib/collapsible/collapsible-context.js";
export {
  UioCollapsible,
  UioCollapsibleTrigger,
  UioCollapsibleContent,
} from "./lib/collapsible/collapsible.js";
export { UioToggleGroupContext, type ToggleGroupItem } from "./lib/toggle/toggle-group-context.js";
export {
  UioToggle,
  UioToggleGroup,
  type ToggleSize,
  type ToggleOrientation,
} from "./lib/toggle/toggle.js";
export {
  UioNumberField,
  stepValue,
  type NumberFieldSize,
} from "./lib/number-field/number-field.js";
export { UioPasswordInput, type PasswordInputSize } from "./lib/password-input/password-input.js";
export { UioSearchInput, type SearchInputSize } from "./lib/search-input/search-input.js";
export {
  UioSegmentedControl,
  type SegmentedControlItem,
  type SegmentedControlSize,
} from "./lib/segmented-control/segmented-control.js";
export { UioAvatar, type AvatarSize, type AvatarShape } from "./lib/avatar/avatar.js";
export type { AvatarStatus } from "@ui-organized/core";
export { UioAvatarGroup, type AvatarGroupItem } from "./lib/avatar-group/avatar-group.js";
export { UioAvatarLabel, type AvatarLabelSize } from "./lib/avatar-label/avatar-label.js";
export {
  UioProgress,
  type ProgressVariant,
  type ProgressSize,
  type ProgressShape,
} from "./lib/progress/progress.js";
export {
  UioClipboard,
  type ClipboardSize,
  type ClipboardVariant,
} from "./lib/clipboard/clipboard.js";
export {
  UioListbox,
  type ListboxOption,
  type ListboxSize,
  type ListboxVariant,
  type ListboxSelectionMode,
} from "./lib/listbox/listbox.js";
export { UioScrollArea, type ScrollAreaOrientation } from "./lib/scroll-area/scroll-area.js";
export { UioCombobox, type ComboboxOption, type ComboboxSize } from "./lib/combobox/combobox.js";
export {
  UioAlertDialog,
  UioAlertDialogTrigger,
  UioAlertDialogTitle,
  UioAlertDialogDescription,
  UioAlertDialogFooter,
  UioAlertDialogCancel,
  UioAlertDialogConfirm,
  type AlertDialogSize,
  type AlertDialogIntent,
} from "./lib/alert-dialog/alert-dialog.js";
export {
  UioSheet,
  UioSheetTrigger,
  UioSheetTitle,
  UioSheetDescription,
  UioSheetFooter,
  UioSheetClose,
  type SheetSide,
  type SheetSize,
} from "./lib/sheet/sheet.js";
export { UioHoverCard, UioHoverCardTrigger } from "./lib/hover-card/hover-card.js";
export { PointerSurface, type AnchorPoint } from "./lib/context-menu/pointer-surface.js";
export {
  UioContextMenu,
  UioContextMenuTrigger,
  UioContextMenuItem,
  UioContextMenuSeparator,
  UioContextMenuGroup,
  UioContextMenuGroupContext,
  UioContextMenuGroupLabel,
  UioContextMenuCheckboxItem,
  UioContextMenuRadioGroup,
  UioContextMenuRadioContext,
  UioContextMenuRadioItem,
} from "./lib/context-menu/context-menu.js";
export {
  UioSplitter,
  resolveSplitterSizes,
  splitterAriaValues,
  applySplitterDelta,
  type SplitterPanelDef,
  type SplitterAriaValues,
  type SplitterOrientation,
  type SplitterVariant,
} from "./lib/splitter/splitter.js";
export {
  UioTreeView,
  type TreeViewNode,
  type TreeViewSize,
  type TreeViewVariant,
  type TreeViewSelectionMode,
} from "./lib/tree-view/tree-view.js";
export {
  UioPinInput,
  toCells,
  type PinInputSize,
  type PinInputVariant,
  type PinInputType,
} from "./lib/pin-input/pin-input.js";
export { UioTagsInput, type TagsInputSize } from "./lib/tags-input/tags-input.js";
export {
  UioRatingGroup,
  type RatingGroupSize,
  type RatingGroupVariant,
} from "./lib/rating-group/rating-group.js";
export {
  UioEditable,
  type EditableSize,
  type EditableActivationMode,
  type EditableSubmitMode,
} from "./lib/editable/editable.js";
export {
  UioFileUpload,
  formatFileSize,
  acceptsFile,
  type FileUploadSize,
  type FileUploadVariant,
  type FileRejection,
  type FileRejectionReason,
  type FileUploadStatus,
} from "./lib/file-upload/file-upload.js";
export {
  UioSteps,
  type StepItem,
  type StepsSize,
  type StepsOrientation,
  type StepsVariant,
} from "./lib/steps/steps.js";
export { UioRange, nearestSnapIndex, snapToStep, type RangeSize } from "./lib/range/range.js";
export {
  UioAngleSlider,
  ANGLE_MIN,
  ANGLE_MAX,
  clampAngle,
  constrainAngle,
  angleAtPoint,
  snapAngleToStep,
  type AngleSliderSize,
} from "./lib/angle-slider/angle-slider.js";
export {
  UioTimer,
  msToTime,
  formatTimerTime,
  nextTimerValue,
  hasReachedTarget,
  type TimerPart,
  type TimerTime,
  type TimerAction,
  type TimerSize,
  type TimerVariant,
} from "./lib/timer/timer.js";
export { UioQrCode, type QRCodeSize, type QRCodeVariant } from "./lib/qr-code/qr-code.js";
export {
  encodeQr,
  qrPathData,
  type QrErrorCorrection,
  type QrMatrix,
  type QrEncodeOptions,
} from "./lib/qr-code/qr-encoder.js";
export { UioDateInput, type DateInputSize } from "./lib/date-input/date-input.js";
export { UioDateTimeInput, type DateTimeInputSize } from "./lib/date-time-input/date-time-input.js";
export {
  UioDateRangeInput,
  type DateRangeInputSize,
  type DateRangeValue,
} from "./lib/date-range-input/date-range-input.js";
export {
  UioDatePicker,
  type DatePickerSize,
  type DatePickerVariant,
  type DatePickerSelectionMode,
} from "./lib/date-picker/date-picker.js";
export {
  UioCarousel,
  carouselSnapPoints,
  carouselSeedPageCount,
  type CarouselSlide,
  type CarouselSize,
  type CarouselVariant,
  type CarouselOrientation,
} from "./lib/carousel/carousel.js";
export {
  UioMarquee,
  marqueeMultiplier,
  marqueeDuration,
  marqueeTranslate,
  type MarqueeItem,
  type MarqueeOrientation,
} from "./lib/marquee/marquee.js";
export {
  UioSignaturePad,
  signatureDataUrl,
  type SignaturePadSize,
  type SignaturePadVariant,
  type SignatureImageType,
  type SignatureDrawEnd,
} from "./lib/signature-pad/signature-pad.js";
export {
  SIGNATURE_STROKE_DEFAULTS,
  smoothSignaturePoints,
  signatureRadii,
  signatureOutline,
  signaturePathData,
  signatureStroke,
  type SignaturePoint,
  type SignatureStrokeOptions,
} from "./lib/signature-pad/signature-stroke.js";
export {
  UioImageCropper,
  type ImageCropperSize,
  type CropShape,
  type CropRect,
  type ImageCropperArea,
  type ImageCropperAreaChange,
  type CroppedImageOptions,
  type GetCroppedImage,
} from "./lib/image-cropper/image-cropper.js";
export {
  CROP_HANDLES,
  DEFAULT_VIEWPORT_FILL,
  computeInitialCrop,
  computeResizeCrop,
  computeMoveCrop,
  computeKeyboardCrop,
  computeDefaultCropDimensions,
  adjustCropAspectRatio,
  resolveSizeLimits,
  resolveCropAspectRatio,
  getKeyboardMoveDelta,
  getMaxBounds,
  centerRect,
  type HandlePosition,
  type Rect,
  type Size,
  type Point,
} from "./lib/image-cropper/crop-geometry.js";
export {
  UioFloatingPanel,
  UioFloatingPanelTrigger,
  UioFloatingPanelTitle,
  UioFloatingPanelBody,
  UioFloatingPanelClose,
  type FloatingPanelSize,
  type FloatingPanelVariant,
  type PanelSize,
  type PanelPosition,
} from "./lib/floating-panel/floating-panel.js";
export {
  UioTour,
  normalizeTourStep,
  effectiveTourSteps,
  tourProgressText,
  type TourStep,
  type TourStepAction,
  type TourStepType,
  type TourActionKind,
  type TourSize,
  type TourVariant,
} from "./lib/tour/tour.js";
export {
  UioColorPicker,
  type ColorPickerSize,
  type ColorPickerVariant,
} from "./lib/color-picker/color-picker.js";
export {
  parseColor,
  colorToString,
  toColorFormat,
  rgbToHsb,
  rgbToHsl,
  hsbToHsl,
  hslToHsb,
  hsbToRgb,
  hslToRgb,
  colorChannels,
  channelValue,
  channelRange,
  channelPercent,
  withChannelValue,
  isSameColor,
  roundTo,
  type ColorValue,
  type ColorFormat,
  type ColorNotation,
  type RgbaColor,
  type HslaColor,
  type HsbaColor,
  type ChannelRange,
} from "./lib/color-picker/color.js";
export { UioVideoEmbed } from "./lib/video-embed/video-embed.js";
export { UioCalendar, UioCalendarFooter, type CalendarVariant } from "./lib/calendar/calendar.js";
export type { DatePreset } from "./lib/calendar/calendar-presets.js";
export { UioAttachment, type AttachmentStatus, type AttachmentVariant } from "./lib/attachment/attachment.js";
export { UioKbd, type KbdPlatform, type KbdSize } from "./lib/kbd/kbd.js";
export { UioCommandMenu, type CommandMenuItem } from "./lib/command-menu/command-menu.js";
export {
  UioPageHeader,
  UioPageHeaderBreadcrumbs,
  UioPageHeaderActions,
  UioPageHeaderTabs,
  UioSectionHeader,
  UioSectionHeaderActions,
  UioSectionFooter,
  UioSectionFooterContent,
  UioSectionFooterActions,
  type PageHeaderSize,
  type SectionHeaderSize,
} from "./lib/page-header/page-header.js";
export {
  UioDescriptionList,
  UioDescriptionListItem,
  type DescriptionListEntry,
} from "./lib/description-list/description-list.js";
export {
  UioStat,
  UioStatChart,
  type StatSentiment,
  type StatSize,
  type StatTrend,
} from "./lib/stat/stat.js";
export {
  UioItem,
  UioItemGroup,
  UioItemMedia,
  UioItemActions,
  UioItemLink,
  type ItemSize,
  type ItemVariant,
} from "./lib/item/item.js";
export {
  UioMessage,
  UioMessageGroup,
  UioMessageAvatar,
  UioMessageHeader,
  UioMessageFooter,
  UioBubble,
  UioBubbleReactions,
  UioMessageAlignSource,
  type MessageAlign,
  type BubbleVariant,
} from "./lib/message/message.js";
export { UioMarker, type MarkerAlign, type MarkerVariant } from "./lib/marker/marker.js";
export { UioMessageScroller, type MessageScrollerPosition } from "./lib/message-scroller/message-scroller.js";
export {
  UioPromptInput,
  UioPromptInputAttachments,
  UioPromptInputTools,
  type PromptInputStatus,
} from "./lib/prompt-input/prompt-input.js";
export {
  UioTrace,
  UioTraceStep,
  UioTraceStepDetails,
  type TraceStepStatus,
} from "./lib/trace/trace.js";
export {
  UioCodeBlock,
  type CodeBlockVariant,
  type CodeHighlighter,
  type CodeLineSpec,
} from "./lib/code-block/code-block.js";
export {
  UioDrawer,
  UioDrawerTrigger,
  UioDrawerTitle,
  UioDrawerDescription,
  UioDrawerFooter,
  UioDrawerClose,
} from "./lib/drawer/drawer.js";
export {
  UioNavigationMenu,
  UioNavigationMenuItem,
  UioNavigationMenuLink,
  type NavigationMenuColumns,
} from "./lib/navigation-menu/navigation-menu.js";
export {
  UioAppShell,
  UioAppShellSidebar,
  UioAppHeader,
  UioAppHeaderLogo,
  UioAppHeaderNav,
  UioAppHeaderActions,
  type AppShellLayout,
  type AppShellResolvedLayout,
  type AppShellScroll,
} from "./lib/app-shell/app-shell.js";

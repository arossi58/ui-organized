// The public surface of @ui-organized/vue.
//
// Component styles are NOT imported here. Each component imports its own
// stylesheet from @ui-organized/core, and the library build keeps one output
// module per source module (`preserveModules` in vite.config.ts) so that import
// stays beside its component. The consumer's bundler then drops the sheet along
// with any component the app never imports: an app that uses three components
// ships three component stylesheets. Consumers who want the whole sheet at once
// take `@ui-organized/vue/styles.css`.
//
// Neither half of that used to hold. The build was a single file, which hoisted
// all sixty-six component imports into this entry, so importing anything
// brought every stylesheet; and nothing imported the typography and base rules
// below, so the `.text-*` classes the components set their labels in had no
// rules behind them. Either way an app needed the whole sheet.
//
// package.json lists `./dist/index.js` in `sideEffects` for these two imports.
// A bundler told this entry is pure keeps the components imported through it
// and drops its own bare imports, with no error. `scripts/smoke-css.mjs` builds
// a one-Button app to catch either regression.

// Global typography utilities (`.text-{weight}-{step}`) — the single source of
// truth for text styles. Imported first so component CSS can override on source
// order where needed, the order React's entry and core's `styles.css` use.
import "@ui-organized/core/typography.css";
// Restores `[hidden] { display: none }`, which component-level `display` rules
// beat by accident. A correctness rule, not styling — see core's base.css. It
// used to reach a Vue app only through `styles.css`, so one without it kept
// every hidden part that sets `display` on screen.
import "@ui-organized/core/base.css";

export { Icon } from "./components/Icon/index.js";
export type { IconComponent, IconName, IconProps } from "./components/Icon/index.js";

export { default as IconProvider } from "./context/IconProvider.vue";
export type { IconProviderProps } from "./context/IconProvider.types.js";
export { provideIconConfig, useIconConfig } from "./context/iconContext.js";
export type { IconConfig, IconConfigRef } from "./context/iconContext.js";
export { default as DirectionProvider } from "./context/DirectionProvider.vue";
export type { DirectionProviderProps } from "./context/DirectionProvider.types.js";
export { useDirection, useLocale } from "./context/direction.js";

// The registry, not the sets: this entry must not reach any icon library, or the
// optional peers become mandatory again. See ./icons/registry.ts.
export {
  getIconSet, registeredLibraries, registerIconSet,
  // `registerIcons` with the library spelled out. Apps import the bound one from
  // the library's subpath; this is for setups that pass `icons` explicitly.
  registerIcons as registerLibraryIcons,
  registeredNames,
} from "./icons/registry.js";
export type {
  IconLibrary,
  IconNameMap,
  IconSet,
  RegisterIconsOptions,
  SystemGlyphMap,
} from "./icons/registry.js";
/**
 * @internal For the sibling packages (`@ui-organized/vue-table`) to draw the
 * same glyphs the components do. Not an icon vocabulary: apps name icons the
 * way their library does, with `<Icon name>` and `registerIcons`.
 */
export { glyph as internalGlyph } from "./icons/glyph.js";
/** The native name an icon export registers under: `XMarkIcon` → `"x-mark"`. */
export { toNativeName } from "@ui-organized/core";

export { Button } from "./components/Button/index.js";
export type { ButtonProps } from "./components/Button/index.js";

export { Card, CardHeader, CardBody, CardFooter } from "./components/Card/index.js";
export type { CardProps } from "./components/Card/index.js";

export { Divider } from "./components/Divider/index.js";
export type { DividerProps } from "./components/Divider/index.js";

export { Skeleton } from "./components/Skeleton/index.js";
export type { SkeletonProps } from "./components/Skeleton/index.js";
export { Spinner } from "./components/Spinner/index.js";
export type { SpinnerProps } from "./components/Spinner/index.js";
export { FeaturedIcon } from "./components/FeaturedIcon/index.js";
export type { FeaturedIconProps } from "./components/FeaturedIcon/index.js";
export { EmptyState } from "./components/EmptyState/index.js";
export type { EmptyStateProps } from "./components/EmptyState/index.js";

export { Tag } from "./components/Tag/index.js";
export type { TagProps } from "./components/Tag/index.js";
export { TagGroup } from "./components/TagGroup/index.js";
export type { TagGroupProps } from "./components/TagGroup/index.js";

export { Chip, ChipSegment } from "./components/Chip/index.js";
export type { ChipProps, ChipSegmentPart, ChipSegmentProps } from "./components/Chip/index.js";

export { FieldError } from "./components/FieldError/index.js";
export type { FieldErrorProps } from "./components/FieldError/index.js";

export { Switch } from "./components/Switch/index.js";
export type { SwitchProps } from "./components/Switch/index.js";

export { Avatar } from "./components/Avatar/index.js";
export type { AvatarProps } from "./components/Avatar/index.js";
export { AvatarGroup } from "./components/AvatarGroup/index.js";
export type { AvatarGroupItem, AvatarGroupProps } from "./components/AvatarGroup/index.js";
export { AvatarLabel } from "./components/AvatarLabel/index.js";
export type { AvatarLabelProps } from "./components/AvatarLabel/index.js";

export { Checkbox } from "./components/Checkbox/index.js";
export type { CheckboxProps } from "./components/Checkbox/index.js";

export { Input } from "./components/Input/index.js";
export type { InputProps } from "./components/Input/index.js";

export { TextArea } from "./components/TextArea/index.js";
export type { TextAreaProps } from "./components/TextArea/index.js";

export {
  Field, FieldLabel, Label, FieldDescription, FieldControl, FieldErrorMessage,
  Fieldset, FieldsetLegend,
} from "./components/Field/index.js";
export type { FieldProps, FieldErrorMessageProps } from "./components/Field/index.js";

export { Progress } from "./components/Progress/index.js";
export type { ProgressProps } from "./components/Progress/index.js";

export { Tabs } from "./components/Tabs/index.js";
export type { TabsProps, TabItem } from "./components/Tabs/index.js";

export { Accordion } from "./components/Accordion/index.js";
export type { AccordionProps, AccordionItem } from "./components/Accordion/index.js";

export { RadioGroup } from "./components/Radio/index.js";
export type { RadioGroupProps, RadioOption } from "./components/Radio/index.js";
export { RadioCardGroup } from "./components/RadioCardGroup/index.js";
export type { RadioCardGroupProps, SelectionCardOption } from "./components/RadioCardGroup/index.js";
export { CheckboxCardGroup } from "./components/CheckboxCardGroup/index.js";
export type { CheckboxCardGroupProps } from "./components/CheckboxCardGroup/index.js";

export { Select } from "./components/Select/index.js";
export type { SelectProps, SelectOption } from "./components/Select/index.js";

export { Combobox } from "./components/Combobox/index.js";
export type { ComboboxProps, ComboboxOption } from "./components/Combobox/index.js";

export {
  Popover, PopoverTrigger, PopoverContent, PopoverTitle, PopoverDescription, PopoverClose,
} from "./components/Popover/index.js";
export type {
  PopoverProps, PopoverContentProps, PopoverSide, PopoverAlign,
} from "./components/Popover/index.js";

export {
  Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription, DialogClose, DialogFooter,
} from "./components/Dialog/index.js";
export type { DialogProps, DialogContentProps } from "./components/Dialog/index.js";

export { Tooltip, TooltipProvider } from "./components/Tooltip/index.js";
export type {
  TooltipProps, TooltipProviderProps, TooltipSide, TooltipAlign,
} from "./components/Tooltip/index.js";

export {
  Menu, MenuTrigger, MenuContent, MenuItem, MenuSeparator, MenuGroup, MenuGroupLabel,
  MenuRadioGroup, MenuCheckboxItem, MenuRadioItem,
} from "./components/Menu/index.js";
export type {
  MenuProps, MenuContentProps, MenuItemProps, MenuCheckboxItemProps,
  MenuRadioItemProps, MenuRadioGroupProps, MenuSide, MenuAlign,
} from "./components/Menu/index.js";

export { ToastProvider, useToastManager } from "./components/Toast/index.js";
export type { ToastOptions, ToastStatus } from "./components/Toast/index.js";

export {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogConfirm,
} from "./components/AlertDialog/index.js";
export type {
  AlertDialogProps, AlertDialogContentProps, AlertDialogConfirmProps,
} from "./components/AlertDialog/index.js";

export {
  Sheet, SheetTrigger, SheetContent, SheetTitle, SheetDescription, SheetClose, SheetFooter,
} from "./components/Sheet/index.js";
export type { SheetProps, SheetContentProps, SheetVariants } from "./components/Sheet/index.js";

export {
  HoverCard, HoverCardTrigger, HoverCardContent,
} from "./components/HoverCard/index.js";
export type {
  HoverCardProps, HoverCardContentProps, HoverCardSide, HoverCardAlign,
} from "./components/HoverCard/index.js";

export {
  ContextMenu, ContextMenuTrigger, ContextMenuContent, ContextMenuItem, ContextMenuSeparator,
  ContextMenuGroup, ContextMenuGroupLabel, ContextMenuRadioGroup, ContextMenuCheckboxItem,
  ContextMenuRadioItem,
} from "./components/ContextMenu/index.js";
export type {
  ContextMenuProps, ContextMenuContentProps, ContextMenuItemProps,
  ContextMenuCheckboxItemProps, ContextMenuRadioItemProps, ContextMenuRadioGroupProps,
} from "./components/ContextMenu/index.js";

export { Listbox } from "./components/Listbox/index.js";
export type {
  ListboxProps, ListboxOption, ListboxVariants,
} from "./components/Listbox/index.js";

export { ScrollArea } from "./components/ScrollArea/index.js";
export type { ScrollAreaProps } from "./components/ScrollArea/index.js";

export { Collapsible, CollapsibleTrigger, CollapsibleContent } from "./components/Collapsible/index.js";
export type {
  CollapsibleProps, CollapsibleTriggerProps, CollapsibleContentProps,
} from "./components/Collapsible/index.js";

export { Toggle, ToggleGroup } from "./components/Toggle/index.js";
export type { ToggleProps, ToggleGroupProps, ToggleVariants } from "./components/Toggle/index.js";

export { NumberField } from "./components/NumberField/index.js";
export type { NumberFieldProps, NumberFieldVariants } from "./components/NumberField/index.js";

export { PasswordInput } from "./components/PasswordInput/index.js";
export type { PasswordInputProps, PasswordInputVariants } from "./components/PasswordInput/index.js";

export { SearchInput } from "./components/SearchInput/index.js";
export type { SearchInputProps, SearchInputVariants } from "./components/SearchInput/index.js";

export { SegmentedControl } from "./components/SegmentedControl/index.js";
export type {
  SegmentedControlProps, SegmentedControlItem, SegmentedControlVariants,
} from "./components/SegmentedControl/index.js";

export { Clipboard } from "./components/Clipboard/index.js";
export type { ClipboardProps, ClipboardVariants } from "./components/Clipboard/index.js";

export { Alert } from "./components/Alert/index.js";
export type { AlertProps, AlertVariants } from "./components/Alert/index.js";

export { Breadcrumb } from "./components/Breadcrumb/index.js";
export type { BreadcrumbProps, BreadcrumbItem } from "./components/Breadcrumb/index.js";

export { Meter } from "./components/Meter/index.js";
export type { MeterProps, MeterVariants } from "./components/Meter/index.js";

export { Toolbar, ToolbarGroup } from "./components/Toolbar/index.js";
export type { ToolbarProps } from "./components/Toolbar/index.js";

export { Menubar, useInMenubar } from "./components/Menubar/index.js";
export type { MenubarProps } from "./components/Menubar/index.js";

export { Pagination } from "./components/Pagination/index.js";
export type { PaginationProps } from "./components/Pagination/index.js";

export {
  Sidebar, NavItem, NavSubItem, NavProvider, provideNavContext, useNavContext,
} from "./components/Navigation/index.js";
export type {
  SidebarProps, NavItemProps, NavSubItemProps, NavProviderProps,
  NavContextValue, NavContextRef, NavItemVariants, NavSubItemVariants,
} from "./components/Navigation/index.js";

export { PinInput } from "./components/PinInput/index.js";
export type { PinInputProps, PinInputVariants } from "./components/PinInput/index.js";

export { TagsInput } from "./components/TagsInput/index.js";
export type { TagsInputProps, TagsInputVariants } from "./components/TagsInput/index.js";

export { RatingGroup } from "./components/RatingGroup/index.js";
export type { RatingGroupProps, RatingGroupVariants } from "./components/RatingGroup/index.js";

export { Editable } from "./components/Editable/index.js";
export type { EditableProps, EditableVariants } from "./components/Editable/index.js";

export { FileUpload } from "./components/FileUpload/index.js";
export type { FileUploadProps, FileUploadStatus, FileUploadVariants } from "./components/FileUpload/index.js";

export { Range } from "./components/Range/index.js";
export type { RangeProps, RangeVariants } from "./components/Range/index.js";

export { AngleSlider } from "./components/AngleSlider/index.js";
export type { AngleSliderProps, AngleSliderVariants } from "./components/AngleSlider/index.js";

// The date cluster. `Calendar` is the public, ISO-string month grid; the day
// grid inside it (CalendarGrid) and `DateField` stay internal: they are the
// shared pieces these are built from.
export { Calendar } from "./components/Calendar/index.js";
export type { CalendarProps, DatePreset } from "./components/Calendar/index.js";
export { DateInput } from "./components/DateInput/index.js";
export type { DateInputProps, DateInputVariants } from "./components/DateInput/index.js";

export { DateTimeInput } from "./components/DateTimeInput/index.js";
export type {
  DateTimeInputProps, DateTimeInputVariants,
} from "./components/DateTimeInput/index.js";

export { DateRangeInput } from "./components/DateRangeInput/index.js";
export type {
  DateRangeInputProps, DateRangeValue, DateRangeInputVariants,
} from "./components/DateRangeInput/index.js";

export { DatePicker } from "./components/DatePicker/index.js";
export type { DatePickerProps, DatePickerVariants } from "./components/DatePicker/index.js";

export { TreeView } from "./components/TreeView/index.js";
export type { TreeViewProps, TreeViewNode, TreeViewVariants } from "./components/TreeView/index.js";

export { Splitter } from "./components/Splitter/index.js";
export type { SplitterProps, SplitterPanelDef, SplitterVariants } from "./components/Splitter/index.js";

// `TreeNode` is deliberately absent: it is TreeView's own recursion, with no
// standalone use and no DOM a consumer could target.
export { Steps } from "./components/Steps/index.js";
export type { StepsProps, StepItem, StepsVariants } from "./components/Steps/index.js";

export { Carousel } from "./components/Carousel/index.js";
export type { CarouselProps, CarouselSlide, CarouselVariants } from "./components/Carousel/index.js";

export { Marquee } from "./components/Marquee/index.js";
export type { MarqueeProps, MarqueeItem, MarqueeVariants } from "./components/Marquee/index.js";

export { Timer } from "./components/Timer/index.js";
export type { TimerProps, TimerPart, TimerVariants } from "./components/Timer/index.js";

// Added on behalf of this wave's other three Vue components, whose author does
// not edit this file. It matters more here than in Svelte: this package is a
// rollup lib build keyed off this barrel, so a component it does not export is
// not in `dist` at all — see the stopgap notes in tooling/parity/src/fixtures.
// Names taken from each component's own index.ts, which is the authoritative list.
export { QRCode } from "./components/QRCode/index.js";
export type { QRCodeProps, QRCodeVariants } from "./components/QRCode/index.js";

export { ImageCropper } from "./components/ImageCropper/index.js";
export type {
  ImageCropperProps, CropRect, ImageCropperArea, CroppedImageOptions, GetCroppedImage,
  ImageCropperVariants,
} from "./components/ImageCropper/index.js";

export { SignaturePad } from "./components/SignaturePad/index.js";
export type { SignaturePadProps, SignaturePadVariants } from "./components/SignaturePad/index.js";

export { ColorPicker } from "./components/ColorPicker/index.js";
export type { ColorPickerProps, ColorPickerVariants } from "./components/ColorPicker/index.js";

export {
  FloatingPanel, FloatingPanelTrigger, FloatingPanelContent, FloatingPanelHeader,
  FloatingPanelTitle, FloatingPanelBody, FloatingPanelClose,
} from "./components/FloatingPanel/index.js";
export type {
  FloatingPanelProps, FloatingPanelContentProps,
  FloatingPanelSize, FloatingPanelPosition, FloatingPanelVariants,
} from "./components/FloatingPanel/index.js";

export { Tour } from "./components/Tour/index.js";
export type { TourProps, TourStep, TourStepAction, TourVariants } from "./components/Tour/index.js";
export { VideoEmbed } from "./components/VideoEmbed/index.js";
export type { VideoEmbedProps } from "./components/VideoEmbed/index.js";
export { Attachment } from "./components/Attachment/index.js";
export type { AttachmentProps } from "./components/Attachment/index.js";
export { Kbd } from "./components/Kbd/index.js";
export type { KbdProps } from "./components/Kbd/index.js";
export { CommandMenu } from "./components/CommandMenu/index.js";
export type { CommandMenuProps, CommandMenuItem } from "./components/CommandMenu/index.js";
export { PageHeader, SectionHeader, SectionFooter } from "./components/PageHeader/index.js";
export type { PageHeaderProps, SectionHeaderProps, SectionFooterProps } from "./components/PageHeader/index.js";
export { DescriptionList, DescriptionListItem } from "./components/DescriptionList/index.js";
export type {
  DescriptionListProps,
  DescriptionListItemProps,
  DescriptionListEntry,
} from "./components/DescriptionList/index.js";
export { Stat } from "./components/Stat/index.js";
export type { StatProps } from "./components/Stat/index.js";
export { Item, ItemGroup } from "./components/Item/index.js";
export type { ItemProps, ItemGroupProps } from "./components/Item/index.js";
export { Message, MessageGroup, Bubble } from "./components/Message/index.js";
export type { MessageProps, MessageGroupProps, BubbleProps } from "./components/Message/index.js";
export { Marker } from "./components/Marker/index.js";
export type { MarkerProps } from "./components/Marker/index.js";
export { MessageScroller } from "./components/MessageScroller/index.js";
export type { MessageScrollerProps } from "./components/MessageScroller/index.js";
export { PromptInput } from "./components/PromptInput/index.js";
export type { PromptInputProps } from "./components/PromptInput/index.js";
export { Trace, TraceStep } from "./components/Trace/index.js";
export type { TraceStepProps } from "./components/Trace/index.js";
export { CodeBlock } from "./components/CodeBlock/index.js";
export type { CodeBlockProps } from "./components/CodeBlock/index.js";
export {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DrawerTitle,
  DrawerDescription,
  DrawerClose,
  DrawerFooter,
} from "./components/Drawer/index.js";
export type { DrawerProps, DrawerContentProps } from "./components/Drawer/index.js";
export {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
} from "./components/NavigationMenu/index.js";
export type {
  NavigationMenuProps,
  NavigationMenuItemProps,
  NavigationMenuLinkProps,
} from "./components/NavigationMenu/index.js";
export { AppShell, AppHeader } from "./components/AppShell/index.js";
export type { AppShellProps, AppHeaderProps } from "./components/AppShell/index.js";

/**
 * Tabler icon adapter.
 *
 * Maps each of the components' own glyphs (`SystemGlyph` in @ui-organized/core)
 * to its `@tabler/icons-svelte`
 * component, outline and filled. Named imports keep tree-shaking intact.
 *
 * ── Why the two sets are asserted rather than annotated ─────────────────────
 *
 * The package ships `.svelte` source, so the component a consumer actually gets
 * is whatever their Svelte 5 compiler produces — a function component. But its
 * published `.d.ts` files were generated under Svelte 4 and still declare each
 * icon as `class Check extends SvelteComponentTyped`, which has no call
 * signature and so satisfies no `Component<…>`. Annotating the map would fail
 * `svelte-check` against types that do not describe the shipped runtime value.
 *
 * `satisfies Record<SystemGlyph, unknown>` keeps everything that is real:
 * a missing or renamed upstream export still fails at the import, and a missing
 * or misspelled canonical key still fails here. Only the component *shape* goes
 * unchecked, and `scripts/smoke-icons.mjs` evaluates the built adapter to cover
 * exactly that.
 */

import {
  IconAlertCircle,
  IconAlertTriangle,
  IconArrowBackUp,
  IconCalendar,
  IconCheck,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconCircleCheck,
  IconColorPicker,
  IconGripVertical,
  IconCopy,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconFile,
  IconFilter,
  IconFolder,
  IconHome,
  IconInfoCircle,
  IconLayoutGrid,
  IconList,
  IconMenu2,
  IconMinus,
  IconPencil,
  IconPlayerPause,
  IconArrowUp,
  IconPlayerStop,
  IconPlayerPlay,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconSettings,
  IconSortAscending,
  IconSortDescending,
  IconStar,
  IconTag,
  IconTrash,
  IconUpload,
  IconUser,
  IconX,
  IconAlertTriangleFilled,
  IconCalendarFilled,
  IconCircleCheckFilled,
  IconCopyFilled,
  IconEyeFilled,
  IconFileFilled,
  IconFilterFilled,
  IconFolderFilled,
  IconHomeFilled,
  IconInfoCircleFilled,
  IconPencilFilled,
  IconPlayerPauseFilled,
  IconPlayerStopFilled,
  IconPlayerPlayFilled,
  IconPlusFilled,
  IconSearchFilled,
  IconSettingsFilled,
  IconStarFilled,
  IconTagFilled,
  IconTrashFilled,
  IconUserFilled,
  IconArrowsSort,
  IconRotate,
  IconAlertCircleFilled,
} from "@tabler/icons-svelte";
import type { SystemGlyph } from "@ui-organized/core";
import type { IconComponent } from "./registry.js";

const outline = {
  "chevron-down":   IconChevronDown,
  "chevron-up":     IconChevronUp,
  "chevron-left":   IconChevronLeft,
  "chevron-right":  IconChevronRight,
  "close":          IconX,
  "check":          IconCheck,
  "plus":           IconPlus,
  "minus":          IconMinus,
  "copy":           IconCopy,
  "edit":           IconPencil,
  "trash":          IconTrash,
  "download":       IconDownload,
  "upload":         IconUpload,
  "refresh":        IconRefresh,
  "undo":           IconArrowBackUp,
  "sort-asc":       IconSortAscending,
  "sort-desc":      IconSortDescending,
  "filter":         IconFilter,
  "sort":           IconArrowsSort,
  "check-circle":   IconCircleCheck,
  "alert-circle":   IconAlertCircle,
  "alert-triangle": IconAlertTriangle,
  "info":           IconInfoCircle,
  "search":         IconSearch,
  "eye":            IconEye,
  "eye-off":        IconEyeOff,
  "star":           IconStar,
  "tag":            IconTag,
  "menu":           IconMenu2,
  "grid":           IconLayoutGrid,
  "list":           IconList,
  "file":           IconFile,
  "folder":         IconFolder,
  "play":           IconPlayerPlay,
  "pause":          IconPlayerPause,
  "arrow-up":       IconArrowUp,
  "stop":           IconPlayerStop,
  "user":           IconUser,
  "settings":       IconSettings,
  "home":           IconHome,
  "calendar":       IconCalendar,
  "pipette":        IconColorPicker,
  "grip":           IconGripVertical,
  "rotate-ccw":     IconRotate,
} satisfies Record<SystemGlyph, unknown>;

/**
 * Tabler's filled cut, which covers about half of the glyphs. The rest have
 * no official filled variant; `resolveSystemGlyph` falls back to the outline
 * one rather than leaving a hole.
 */
const solid = {
  "alert-circle":   IconAlertCircleFilled,
  "alert-triangle": IconAlertTriangleFilled,
  "calendar":       IconCalendarFilled,
  "check-circle":   IconCircleCheckFilled,
  "copy":           IconCopyFilled,
  "edit":           IconPencilFilled,
  "eye":            IconEyeFilled,
  "file":           IconFileFilled,
  "filter":         IconFilterFilled,
  "folder":         IconFolderFilled,
  "home":           IconHomeFilled,
  "info":           IconInfoCircleFilled,
  "play":           IconPlayerPlayFilled,
  "pause":          IconPlayerPauseFilled,
  "stop":           IconPlayerStopFilled,
  "plus":           IconPlusFilled,
  "search":         IconSearchFilled,
  "settings":       IconSettingsFilled,
  "star":           IconStarFilled,
  "tag":            IconTagFilled,
  "trash":          IconTrashFilled,
  "user":           IconUserFilled,
} satisfies Partial<Record<SystemGlyph, unknown>>;

export const tablerIconSet = outline as unknown as Record<SystemGlyph, IconComponent>;
export const tablerSolidSet = solid as unknown as Partial<Record<SystemGlyph, IconComponent>>;

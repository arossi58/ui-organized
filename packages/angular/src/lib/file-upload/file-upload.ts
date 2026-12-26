import { NgTemplateOutlet } from "@angular/common";
import {
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  type Signal,
} from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import {
  CONTROL_ICON_SIZE,
  clampProgress,
  formatFileSize,
  fileUploadStyles,
  type ControlSize,
  type FileUploadVariants,
} from "@ui-organized/core";
import { UioPart, stateFlag } from "../part.js";
import { VISUALLY_HIDDEN_INPUT, nextMachineId } from "../part-ids.js";
import { UioButton } from "../button/button.js";
import { UioIcon } from "../icons/icon.js";
import { UioFieldError } from "../field-error/field-error.js";
import { glyph } from "../icons/glyph.js";
import { formReset } from "../form-reset.js";

/** What `fileStatus` reports for one file. */
export interface FileUploadStatus {
  /** Upload progress, 0 to 100. Below 100 the row shows a progress bar. */
  progress?: number;
  /** What went wrong. The row shows it, and a retry button when `retryable`. */
  error?: string;
}

export type FileUploadSize = ControlSize;
export type FileUploadVariant = NonNullable<FileUploadVariants["variant"]>;

/** Why a file was turned away. Zag's codes, so a caller's copy can match. */
export type FileRejectionReason =
  | "FILE_INVALID_TYPE"
  | "FILE_TOO_LARGE"
  | "FILE_TOO_SMALL"
  | "FILE_EXISTS"
  | "TOO_MANY_FILES";

export interface FileRejection {
  file: File;
  errors: FileRejectionReason[];
}

/** Delete affordance inside a file row — always the small edge, because it sits
 *  inside the row rather than beside it. */
const DELETE_ICON_SIZE = 16;

/**
 * A file size in the shape Zag renders it. Lives in core now, beside
 * Attachment, which prints the same sizes; re-exported here so this module's
 * public name keeps working.
 */
export { formatFileSize };

/**
 * Does a file match an `accept` list? The same test the browser's own file
 * picker applies, so a file dropped past the picker is judged identically.
 */
export function acceptsFile(file: File, accept: string | undefined): boolean {
  if (!accept) return true;
  const types = accept.split(",").filter(Boolean);
  if (!types.length) return true;
  const name = (file.name || "").toLowerCase();
  const mime = (file.type || "").toLowerCase();
  const base = mime.replace(/\/.*$/, "");
  return types.some((entry) => {
    const type = entry.trim().toLowerCase();
    if (type.startsWith(".")) return name.endsWith(type);
    if (type.endsWith("/*")) return base === type.replace(/\/.*$/, "");
    return mime === type;
  });
}

/**
 * A dropzone, a file picker and the list of what has been chosen.
 *
 * ```html
 * <div uioFileUpload label="Attachments" accept="image/*" [maxFiles]="3"></div>
 * ```
 *
 * ── The list is state, not a prop ───────────────────────────────────────────
 *
 * Rows are rendered from the component's own accepted list, so the uncontrolled
 * case works without the caller holding anything — which matters more here than
 * elsewhere, because a `File` cannot be constructed from markup and a list bound
 * from outside would be empty on first paint in every real app.
 *
 * ── Validation happens twice, on purpose ────────────────────────────────────
 *
 * `accept` is put on the hidden input so the operating system's picker filters,
 * *and* checked again on every file that arrives. The picker's filter is
 * advisory — a drop bypasses it entirely, and on some platforms so does "All
 * files" — so a component that trusted it would accept a `.exe` dropped onto a
 * dropzone declaring `image/*`.
 *
 * ── One preview element per filter ──────────────────────────────────────────
 *
 * An image row renders a thumbnail preview *and* the fallback preview; anything
 * else renders only the fallback. That is Ark's arrangement — two `ItemPreview`
 * parts with different filters, of which only the matching ones render — and the
 * stylesheet is written against both being present for an image.
 *
 * ── Two ways into a form ────────────────────────────────────────────────────
 *
 * A plain HTML form posts the hidden `<input type="file">`, so the accepted
 * files are written back onto it whenever the list changes, as zag does: the
 * picker's own selection is cleared on each click so that choosing the same
 * file again still fires `change`, and a removed row has to leave the input
 * too. Before, the input was emptied after every pick and the form sent an
 * empty field (#319).
 *
 * Angular's own forms get a `ControlValueAccessor` whose value is the
 * `File[]`, so `[formControl]` and `[(ngModel)]` work as on every other control.
 */
@Component({
  selector: "div[uioFileUpload]",
  standalone: true,
  exportAs: "uioFileUpload",
  imports: [NgTemplateOutlet, UioButton, UioIcon, UioFieldError],
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UioFileUpload), multi: true },
  ],
  template: `
    @if (label(); as text) {
      <!-- data-invalid as zag (1.43 on) stamps it on the label in the other three. -->
      <label
        class="field__label"
        data-scope="file-upload"
        data-part="label"
        [id]="partId('label')"
        [attr.for]="partId('input')"
        [attr.data-disabled]="flag(isDisabled())"
        [attr.data-invalid]="flag(isInvalid())"
        [attr.data-required]="flag(required())"
        >{{ text }}
        @if (required()) {
          <span class="field__required" aria-hidden="true"></span>
        }
      </label>
    }

    @if (variant() === "button") {
      <ng-container [ngTemplateOutlet]="triggerTemplate"></ng-container>
    } @else {
      <!--
        Not a control. Making the dropzone a focusable role="button" puts the
        real "Choose files" button inside another one — two nested controls, so a
        screen reader cannot say which one focus is on, and a keyboard user hits
        an unnamed outer button before the named inner one.

        The drop area keeps working: dropping is a pointer gesture, and the
        button inside is the keyboard and click path. Same decision as the other
        three libraries.
      -->
      <div
        class="file-upload__dropzone"
        data-scope="file-upload"
        data-part="dropzone"
        [id]="partId('dropzone')"
        [attr.aria-disabled]="interactive() ? null : 'true'"
        [attr.data-invalid]="flag(isInvalid())"
        [attr.data-disabled]="flag(isDisabled())"
        [attr.data-dragging]="flag(dragging())"
        (click)="onDropzoneClick($event)"
        (keydown)="onDropzoneKeydown($event)"
        (dragover)="onDragOver($event)"
        (dragleave)="onDragLeave($event)"
        (drop)="onDrop($event)"
      >
        <span uioIcon [name]="glyph('upload')" class="file-upload__dropzone-icon" [size]="iconSize()"></span>
        <span class="file-upload__dropzone-text">{{ dropzoneLabel() }}</span>
        <ng-container [ngTemplateOutlet]="triggerTemplate"></ng-container>
      </div>
    }

    <ng-template #triggerTemplate>
      <button
        uioButton
        intent="secondary"
        data-scope="file-upload"
        data-part="trigger"
        [size]="size()"
        [id]="partId('trigger')"
        [attr.data-disabled]="flag(isDisabled())"
        [attr.data-invalid]="flag(isInvalid())"
        [disabled]="isDisabled()"
        (click)="openPicker($event)"
      >
        {{ triggerLabel() }}
      </button>
    </ng-template>

    <ul
      class="file-upload__items"
      data-scope="file-upload"
      data-part="item-group"
      data-type="accepted"
      [attr.data-disabled]="flag(isDisabled())"
    >
      @for (file of acceptedFiles(); track $index) {
        <li
          class="file-upload__item"
          data-scope="file-upload"
          data-part="item"
          data-type="accepted"
          [id]="partId('item:' + $index)"
          [attr.data-disabled]="flag(isDisabled())"
          [attr.data-status]="statusOf(file).status"
        >
          @if (showPreview() && isImage(file)) {
            <div
              class="file-upload__item-preview"
              data-scope="file-upload"
              data-part="item-preview"
              data-type="accepted"
              [id]="partId('item-preview:' + $index)"
            >
              <img
                class="file-upload__item-image"
                data-scope="file-upload"
                data-part="item-preview-image"
                data-type="accepted"
                [alt]="'preview of ' + file.name"
                [src]="urlFor(file)"
              />
            </div>
          }
          <!--
            Shown for every file, image or not — Ark renders one preview per
            matching filter, and the fallback filter matches everything.
          -->
          <div
            class="file-upload__item-preview"
            data-scope="file-upload"
            data-part="item-preview"
            data-type="accepted"
            [id]="partId('item-preview:' + $index)"
          >
            <span uioIcon [name]="glyph('file')" [size]="iconSize()"></span>
          </div>
          <span class="file-upload__item-meta">
            <div
              class="file-upload__item-name"
              data-scope="file-upload"
              data-part="item-name"
              data-type="accepted"
              [id]="partId('item-name:' + $index)"
            >
              {{ file.name }}
            </div>
            @switch (statusOf(file).status) {
              @case ("uploading") {
                <span class="file-upload__item-status">{{ progressLabel() + " " + statusOf(file).pct + "%" }}</span>
              }
              @case ("error") {
                <span class="file-upload__item-status">{{ statusOf(file).error }}</span>
              }
              @default {
                <div
                  class="file-upload__item-size"
                  data-scope="file-upload"
                  data-part="item-size-text"
                  data-type="accepted"
                  [id]="partId('item-size:' + $index)"
                >
                  {{ sizeOf(file) }}
                </div>
              }
            }
            @if (statusOf(file).status === "uploading") {
              <div
                class="file-upload__item-progress"
                role="progressbar"
                [attr.aria-label]="progressLabel() + ' ' + file.name"
                aria-valuemin="0"
                aria-valuemax="100"
                [attr.aria-valuenow]="statusOf(file).pct"
              >
                <span class="file-upload__item-progress-bar" [style.width.%]="statusOf(file).pct"></span>
              </div>
            }
          </span>
          @if (statusOf(file).status === "error" && retryable()) {
            <button
              type="button"
              class="file-upload__item-retry"
              [attr.aria-label]="'Retry ' + file.name"
              (click)="retry.emit(file)"
            >
              <span uioIcon [name]="glyph('refresh')" [size]="DELETE_ICON_SIZE"></span>
            </button>
          }
          <button
            class="file-upload__item-delete"
            data-scope="file-upload"
            data-part="item-delete-trigger"
            type="button"
            data-type="accepted"
            [id]="partId('item-delete:' + $index)"
            [attr.aria-label]="'Remove ' + file.name"
            [attr.data-disabled]="flag(isDisabled())"
            [disabled]="isDisabled()"
            (click)="removeAt($index)"
          >
            <span uioIcon [name]="glyph('close')" [size]="DELETE_ICON_SIZE"></span>
          </button>
        </li>
      }
    </ul>

    @if (helperVisible()) {
      <span class="field__description">{{ helperText() }}</span>
    }
    <span uioFieldError [message]="errorMessage()"></span>
    <!--
      The real control. Hidden from assistive tech, because the dropzone and the
      trigger are the accessible interface and a second announced file input is
      noise.
    -->
    <input
      type="file"
      tabindex="-1"
      aria-hidden="true"
      [id]="partId('input')"
      [attr.style]="HIDDEN"
      [attr.name]="name()"
      [attr.required]="required() ? '' : null"
      [attr.accept]="acceptAttr()"
      [attr.webkitdirectory]="directory() ? '' : null"
      [attr.multiple]="multiple() ? '' : null"
      [disabled]="isDisabled()"
      (click)="onInputClick($event)"
      (change)="onPicked($event)"
    />
  `,
  host: {
    "[class]": "hostClass()",
    "[id]": "rootId",
    /**
     * Not on `UioPart`. `data-dragging` is what the dropzone's highlight is
     * styled off, and Ark puts it on the root as well as the dropzone.
     */
    "[attr.data-dragging]": "flag(dragging())",
    "(focusout)": "onFocusOut($event)",
  },
})
export class UioFileUpload extends UioPart implements ControlValueAccessor {
  protected readonly glyph = glyph;
  readonly scope = "file-upload";
  readonly part = "root";

  /** The chosen files. Two-way, so a caller can clear the list. */
  readonly acceptedFiles = model<File[]>([]);
  readonly fileChange = output<{ acceptedFiles: File[]; rejectedFiles: FileRejection[] }>();
  readonly fileReject = output<FileRejection[]>();

  readonly label = input<string | undefined>(undefined);
  readonly helperText = input<string | undefined>(undefined);
  /** A string shows a message; `true` marks the field invalid without one. */
  readonly error = input<string | boolean | undefined>(undefined);
  /** MIME types or extensions — `"image/*"`, `["image/png", ".pdf"]`. */
  readonly accept = input<string | string[] | undefined>(undefined);
  readonly maxFiles = input(1);
  readonly maxFileSize = input<number | undefined>(undefined);
  readonly minFileSize = input<number | undefined>(undefined);
  readonly allowDrop = input(true, { transform: booleanAttribute });
  readonly directory = input(false, { transform: booleanAttribute });
  readonly dropzoneLabel = input("Drag files here, or");
  readonly triggerLabel = input("Choose files");
  readonly variant = input<FileUploadVariant>("dropzone");
  readonly size = input<FileUploadSize>("md");
  readonly showPreview = input(true, { transform: booleanAttribute });
  readonly required = input(false, { transform: booleanAttribute });
  readonly name = input<string | undefined>(undefined);
  /**
   * The upload state of each listed file, which the component cannot know:
   * the caller does the uploading. Return a `progress` while it runs and an
   * `error` if it fails; return nothing for a file that is done. Signals read
   * inside it are tracked, so the rows follow the caller's state.
   */
  readonly fileStatus = input<((file: File) => FileUploadStatus | undefined) | undefined>(undefined);
  /** Shows a retry button on a failed file; it emits `retry`. */
  readonly retryable = input(false, { transform: booleanAttribute });
  /** The word before the percentage while uploading. */
  readonly progressLabel = input("Uploading");
  /** A failed file's retry button was pressed. */
  readonly retry = output<File>();

  readonly disabledInput = input(false, {
    alias: "disabled",
    transform: booleanAttribute,
  });
  private readonly formDisabled = signal(false);
  readonly isDisabled = computed(() => this.disabledInput() || this.formDisabled());
  override readonly disabled: Signal<boolean> = this.isDisabled;

  /**
   * Reported by the dropzone and the trigger, not by the root.
   *
   * Ark's file-upload root carries no `data-invalid` — only the two things a
   * user aims at do — so the base's binding is left at its default rather than
   * overridden.
   */
  protected readonly isInvalid = computed(() => !!this.error());
  protected readonly errorMessage = computed(() =>
    typeof this.error() === "string" ? (this.error() as string) : undefined,
  );
  protected readonly helperVisible = computed(() => !!this.helperText() && !this.isInvalid());

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly hostClass = computed(() =>
    fileUploadStyles({ size: this.size(), variant: this.variant() }),
  );
  protected readonly iconSize = computed(() => CONTROL_ICON_SIZE[this.size()]);
  protected readonly dragging = signal(false);
  protected readonly interactive = computed(() => !this.isDisabled());
  /** More than one file allowed is what `multiple` means to the picker. */
  protected readonly multiple = computed(() => this.maxFiles() > 1);
  protected readonly acceptAttr = computed(() => {
    const accept = this.accept();
    if (accept == null) return null;
    return Array.isArray(accept) ? accept.join(",") : accept;
  });

  protected readonly DELETE_ICON_SIZE = DELETE_ICON_SIZE;
  protected readonly HIDDEN = VISUALLY_HIDDEN_INPUT;
  protected readonly flag = stateFlag;

  private readonly machine = nextMachineId();
  /** Ark's ids are `file:<machine>`, not `file-upload:` — the scope and the id
   *  prefix differ for this one machine. */
  protected get rootId(): string {
    return `file:${this.machine}`;
  }
  protected partId(part: string): string {
    return `file:${this.machine}:${part}`;
  }

  // ── Rows ──────────────────────────────────────────────────────────────────

  protected isImage(file: File): boolean {
    return file.type.startsWith("image/");
  }

  /** The caller's reported state for one file, resolved to what the row draws. */
  protected statusOf(file: File): { status: "uploading" | "error" | null; pct: number | null; error: string | undefined } {
    const reported = this.fileStatus()?.(file);
    const pct = clampProgress(reported?.progress);
    const status = reported?.error ? "error" : pct != null && pct < 100 ? "uploading" : null;
    return { status, pct, error: reported?.error };
  }

  protected sizeOf(file: File): string {
    return formatFileSize(file.size);
  }

  /**
   * Object URLs are cached per file and revoked when the row goes, because a
   * URL created during change detection would be a new one on every pass and
   * the browser would hold every image ever previewed.
   */
  private readonly urls = new Map<File, string>();
  protected urlFor(file: File): string {
    let url = this.urls.get(file);
    if (url == null) {
      // jsdom has no object URLs, and a spec asserting on a file row should not
      // have to stub one in. An empty src renders no image and breaks nothing.
      url = typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : "";
      this.urls.set(file, url);
    }
    return url;
  }

  protected removeAt(index: number): void {
    if (!this.interactive()) return;
    const next = [...this.acceptedFiles()];
    const [removed] = next.splice(index, 1);
    if (removed) this.release(removed);
    this.setFiles(next, []);
  }

  private release(file: File): void {
    const url = this.urls.get(file);
    if (url == null) return;
    if (url && typeof URL.revokeObjectURL === "function") URL.revokeObjectURL(url);
    this.urls.delete(file);
  }

  // ── Choosing ──────────────────────────────────────────────────────────────

  private inputEl(): HTMLInputElement | null {
    return this.host.nativeElement.querySelector<HTMLInputElement>('input[type="file"]');
  }

  protected openPicker(event: Event): void {
    if (!this.interactive()) return;
    // Inside the dropzone the trigger's click would open the picker twice.
    event.stopPropagation();
    this.inputEl()?.click();
  }

  protected onDropzoneClick(event: MouseEvent): void {
    if (!this.interactive()) return;
    const target = event.target as HTMLElement;
    // Anything focusable inside the dropzone owns its own click.
    if (target.closest("button, a[href], input:not([type='file'])")) return;
    this.inputEl()?.click();
  }

  protected onDropzoneKeydown(event: KeyboardEvent): void {
    if (!this.interactive()) return;
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    this.inputEl()?.click();
  }

  /**
   * Cleared as the picker opens, not after it closes, so re-picking the same
   * file fires `change` again while the input still holds the accepted files
   * in between. zag clears it at the same moment.
   */
  protected onInputClick(event: MouseEvent): void {
    event.stopPropagation();
    (event.target as HTMLInputElement).value = "";
  }

  protected onPicked(event: Event): void {
    // The `change` this component dispatches after writing the files back.
    if (this.syncing) return;
    const element = event.target as HTMLInputElement;
    this.add(Array.from(element.files ?? []));
  }

  /**
   * The accepted files, written back onto the hidden input: zag's
   * `syncInputElement`. A microtask later, as there, so the input is in the
   * DOM, and followed by a bubbling `change` for anything listening on it.
   * Skipped when the input already holds exactly these files, which is every
   * render that changed nothing, the first one included.
   */
  private syncing = false;
  protected readonly syncInput = effect(() => {
    const files = this.acceptedFiles();
    queueMicrotask(() => {
      const element = this.inputEl();
      if (!element || sameFiles(element.files, files)) return;
      writeInputFiles(element, files);
      this.syncing = true;
      try {
        element.dispatchEvent(new Event("change", { bubbles: true }));
      } finally {
        this.syncing = false;
      }
    });
  });

  // ── Dropping ──────────────────────────────────────────────────────────────

  protected onDragOver(event: DragEvent): void {
    if (!this.interactive() || !this.allowDrop()) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
    this.dragging.set(true);
  }

  protected onDragLeave(event: DragEvent): void {
    if (!this.interactive() || !this.allowDrop()) return;
    // Moving onto a child fires `dragleave` on the dropzone; only a pointer
    // that has actually left it ends the drag.
    const next = event.relatedTarget as Node | null;
    if (next && (event.currentTarget as HTMLElement).contains(next)) return;
    this.dragging.set(false);
  }

  protected onDrop(event: DragEvent): void {
    if (!this.interactive()) return;
    if (this.allowDrop()) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.dragging.set(false);
    if (!this.allowDrop()) return;
    this.add(Array.from(event.dataTransfer?.files ?? []));
  }

  // ── Validation ────────────────────────────────────────────────────────────

  /**
   * Every arriving file is judged here, whichever way it arrived.
   *
   * The picker's own `accept` filter is advisory and a drop skips it entirely,
   * so this is the only place the rules are actually enforced.
   */
  private add(incoming: File[]): void {
    if (!this.interactive() || !incoming.length) return;
    const current = this.acceptedFiles();
    const accepted: File[] = [];
    const rejected: FileRejection[] = [];

    for (const file of incoming) {
      const errors: FileRejectionReason[] = [];
      if (!acceptsFile(file, this.acceptAttr() ?? undefined)) errors.push("FILE_INVALID_TYPE");
      const max = this.maxFileSize();
      const min = this.minFileSize();
      if (max != null && file.size > max) errors.push("FILE_TOO_LARGE");
      if (min != null && file.size < min) errors.push("FILE_TOO_SMALL");
      const duplicate = [...current, ...accepted].some(
        (existing) => existing.name === file.name && existing.size === file.size,
      );
      if (duplicate) errors.push("FILE_EXISTS");
      if (errors.length) rejected.push({ file, errors });
      else accepted.push(file);
    }

    // All or nothing past the cap, exactly as Zag does: a partial accept would
    // leave the user guessing which of their files got in.
    if (!this.withinRange(accepted.length, current.length)) {
      for (const file of accepted) rejected.push({ file, errors: ["TOO_MANY_FILES"] });
      accepted.length = 0;
    }

    // Single-file mode replaces rather than appends, so the one row a caller
    // asked for stays one row.
    const next = this.multiple()
      ? [...current, ...accepted]
      : accepted.length
        ? [accepted[0]!]
        : current;
    this.setFiles(next, rejected);
  }

  /**
   * Zag's range test, including the rule that looks like an off-by-one.
   *
   * A single-file control with one file already chosen accepts a second — that
   * is what makes choosing again *replace* rather than silently do nothing. The
   * cap only rejects when the total would exceed `maxFiles` and the control is
   * not in that replacement case.
   */
  private withinRange(incoming: number, current: number): boolean {
    if (!this.multiple() && incoming > 1) return false;
    if (!this.multiple() && incoming + current === 2) return true;
    return incoming + current <= this.maxFiles();
  }

  private setFiles(accepted: File[], rejected: FileRejection[]): void {
    this.acceptedFiles.set(accepted);
    this.fileChange.emit({ acceptedFiles: accepted, rejectedFiles: rejected });
    if (rejected.length) this.fileReject.emit(rejected);
    this.onChange(accepted);
  }

  /** A form reset drops the files, as it empties a native file input. */
  protected readonly formResetTracker = formReset(
    () => null,
    () => {
      if (this.acceptedFiles().length > 0) this.setFiles([], []);
    },
  );

  // ── Forms ─────────────────────────────────────────────────────────────────

  /** Touched once focus leaves the whole control, not each of its buttons. */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && this.host.nativeElement.contains(next)) return;
    this.onTouched();
  }

  private onTouched: () => void = () => {};
  private onChange: (files: File[]) => void = () => {};

  /** The files, as `File[]`; `null` (a form's `reset()`) empties the list. */
  writeValue(files: File[] | null): void {
    this.acceptedFiles.set(files ?? []);
  }
  registerOnChange(fn: (files: File[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}

function sameFiles(current: FileList | null, files: readonly File[]): boolean {
  const list = current ? Array.from(current) : [];
  return list.length === files.length && list.every((file, index) => file === files[index]);
}

/**
 * zag's `setInputFiles`: a `FileList` can only be built through a
 * `DataTransfer`. Where there is none (jsdom), the input is left as it is.
 */
function writeInputFiles(element: HTMLInputElement, files: readonly File[]): void {
  if (typeof DataTransfer === "undefined") return;
  try {
    const transfer = new DataTransfer();
    for (const file of files) transfer.items.add(file);
    element.files = transfer.files;
  } catch {
    // A browser that refuses the assignment keeps the picker's own selection.
  }

}

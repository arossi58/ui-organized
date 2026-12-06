<script lang="ts">
  import { FileUpload as ArkFileUpload } from "@ark-ui/svelte";
  import { clsx } from "clsx";
  import {
    CONTROL_ICON_SIZE,
    clampProgress,
    fileUploadStyles,
    formatFileSize,
    type ControlSize,
    OMIT_ARIA,
  } from "@ui-organized/core";
  import Button from "../Button/Button.svelte";
  import Icon from "../Icon/Icon.svelte";
  import FieldError from "../FieldError/FieldError.svelte";
  import type { FileUploadProps } from "./FileUpload.types.js";
  // The shared field chrome, ahead of this component's own sheet, which may override it.
  import "@ui-organized/core/components/Field/Field.css";
  import "@ui-organized/core/components/FileUpload/FileUpload.css";
  import { glyph } from "../../icons/glyph.js";

  /** Delete affordance inside a file row — always the small edge, because it sits
   *  inside the row rather than beside it. */
  const DELETE_ICON_SIZE = 16;

  let {
    label,
    helperText,
    error,
    accept,
    maxFiles,
    maxFileSize,
    minFileSize,
    acceptedFiles = $bindable(),
    defaultAcceptedFiles,
    onFileChange,
    onFileReject,
    allowDrop,
    directory,
    dropzoneLabel = "Drag files here, or",
    triggerLabel = "Choose files",
    variant = "dropzone",
    size = "md",
    showPreview = true,
    required,
    disabled,
    name,
    fileStatus,
    onRetry,
    progressLabel = "Uploading",
    class: className,
  }: FileUploadProps = $props();

  const isInvalid = $derived(!!error);
  const errorMessage = $derived(typeof error === "string" ? error : undefined);
  const iconSize = $derived(CONTROL_ICON_SIZE[size as ControlSize]);

  /**
   * Drops `data-invalid` from the label's projected props.
   *
   * zag 1.43 — the machine `@ark-ui/svelte` bundles — stamps `data-invalid` on
   * the label part; zag 1.41, the one `@ark-ui/react` bundles, does not. Note
   * which way round that is: the wrapper version here is the *older* of the two
   * and the machine the newer, so this is the machine leading rather than this
   * library lagging.
   *
   * It comes off anyway, because one stylesheet styles all three libraries and
   * FileUpload.css already selects on `[data-invalid]`. A label that carries the
   * attribute in one library and not the others is how a rule ends up applying
   * to two of three. Delete this once Ark React ships the newer machine — the
   * parity gate reddens at that point and says so.
   */
  function withoutInvalid<T extends object>(props: T): Omit<T, "data-invalid"> {
    const rest = { ...props };
    delete (rest as Record<string, unknown>)["data-invalid"];
    return rest;
  }
</script>

<!--
  The trigger *is* the library Button, projected through Ark's asChild so the
  browse control inherits every interactive token instead of restating them.
-->
{#snippet trigger()}
  <ArkFileUpload.Trigger>
    {#snippet asChild(props)}
      <Button intent="secondary" {size} type="button" {...props()}>
        {triggerLabel}
      </Button>
    {/snippet}
  </ArkFileUpload.Trigger>
{/snippet}

<ArkFileUpload.Root
  class={clsx(fileUploadStyles({ size, variant }), className)}
  {accept}
  {maxFiles}
  {maxFileSize}
  {minFileSize}
  {acceptedFiles}
  {defaultAcceptedFiles}
  onFileChange={(details) => {
    acceptedFiles = details.acceptedFiles;
    onFileChange?.({
      acceptedFiles: details.acceptedFiles,
      rejectedFiles: details.rejectedFiles,
    });
  }}
  onFileReject={onFileReject && ((details) => onFileReject(details.files))}
  {allowDrop}
  {directory}
  invalid={isInvalid}
  {required}
  {disabled}
  {name}
>
  {#if label}
    <!-- See `withoutInvalid` above for why the props go through it. -->
    <ArkFileUpload.Label>
      {#snippet asChild(props)}
        <label {...withoutInvalid(props({ class: "field__label" }))}>
          {label}
          {#if required}<span class="field__required" aria-hidden="true"></span>{/if}
        </label>
      {/snippet}
    </ArkFileUpload.Label>
  {/if}

  {#if variant === "button"}
    {@render trigger()}
  {:else}
    <!--
      Ark makes the dropzone a focusable `role="button"`, and the real
      "Choose files" button sits inside it — two nested controls, so a screen
      reader cannot say which one focus is on, and a keyboard user hits an
      unnamed outer button before the named inner one.

      The drop area keeps working: dropping is a pointer gesture, and the button
      inside is the keyboard and click path. What goes is only the claim that the
      div is itself a control. Same suppression as the React library.
    -->
    <ArkFileUpload.Dropzone
      class="file-upload__dropzone"
      role={OMIT_ARIA}
      tabindex={OMIT_ARIA}
      aria-label={OMIT_ARIA}
    >
      <Icon name={glyph("upload")} size={iconSize} class="file-upload__dropzone-icon" />
      <span class="file-upload__dropzone-text">{dropzoneLabel}</span>
      {@render trigger()}
    </ArkFileUpload.Dropzone>
  {/if}

  <!--
    The file list is machine state, so it is read back from context rather than
    mapped over the `acceptedFiles` prop — that keeps the uncontrolled case
    working without the caller holding the list.

    The group is pinned to a <ul> with asChild: `@ark-ui/svelte` renders a <div>
    here while `@ark-ui/react` renders a <ul>, and the two carry different UA
    layout against a stylesheet both libraries share. The caller's class goes
    *through* Ark's props function rather than being spread after it, so Ark's
    own attributes survive the merge.
  -->
  <ArkFileUpload.ItemGroup>
    {#snippet asChild(props)}
      <ul {...props({ class: "file-upload__items" })}>
        <ArkFileUpload.Context>
          {#snippet render(api)}
            {#each api().acceptedFiles as file (file.name)}
              {@const reported = fileStatus?.(file)}
              {@const pct = clampProgress(reported?.progress)}
              {@const status = reported?.error ? "error" : pct != null && pct < 100 ? "uploading" : undefined}
              <!-- The caller does the uploading, so the state is theirs to report. -->
              <ArkFileUpload.Item {file} class="file-upload__item" data-status={status}>
                {#if showPreview}
                  <ArkFileUpload.ItemPreview type="image/*" class="file-upload__item-preview">
                    <ArkFileUpload.ItemPreviewImage class="file-upload__item-image" />
                  </ArkFileUpload.ItemPreview>
                {/if}
                <!--
                  Shown for anything that is not an image — `type` is a filter,
                  and Ark renders only the preview whose filter matches.
                -->
                <ArkFileUpload.ItemPreview type=".*" class="file-upload__item-preview">
                  <Icon name={glyph("file")} size={iconSize} />
                </ArkFileUpload.ItemPreview>
                <span class="file-upload__item-meta">
                  <ArkFileUpload.ItemName class="file-upload__item-name" />
                  {#if status === "uploading"}
                    <span class="file-upload__item-status">{`${progressLabel} ${pct}%`}</span>
                  {:else if status === "error"}
                    <span class="file-upload__item-status">{reported?.error}</span>
                  {:else}
                    <!-- Ours rather than zag's, which reads "70 byte"; see formatFileSize. -->
                    <ArkFileUpload.ItemSizeText class="file-upload__item-size"
                      >{formatFileSize(file.size)}</ArkFileUpload.ItemSizeText
                    >
                  {/if}
                  {#if status === "uploading"}
                    <div
                      class="file-upload__item-progress"
                      role="progressbar"
                      aria-label={`${progressLabel} ${file.name}`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct ?? undefined}
                    >
                      <span class="file-upload__item-progress-bar" style:width={`${pct}%`}></span>
                    </div>
                  {/if}
                </span>
                {#if status === "error" && onRetry}
                  <button
                    type="button"
                    class="file-upload__item-retry"
                    aria-label={`Retry ${file.name}`}
                    onclick={() => onRetry(file)}
                  >
                    <Icon name={glyph("refresh")} size={DELETE_ICON_SIZE} />
                  </button>
                {/if}
                <ArkFileUpload.ItemDeleteTrigger
                  class="file-upload__item-delete"
                  aria-label={`Remove ${file.name}`}
                >
                  <Icon name={glyph("close")} size={DELETE_ICON_SIZE} />
                </ArkFileUpload.ItemDeleteTrigger>
              </ArkFileUpload.Item>
            {/each}
          {/snippet}
        </ArkFileUpload.Context>
      </ul>
    {/snippet}
  </ArkFileUpload.ItemGroup>

  {#if helperText && !isInvalid}
    <span class="field__description">{helperText}</span>
  {/if}
  {#if isInvalid && errorMessage}
    <FieldError message={errorMessage} />
  {/if}
  <ArkFileUpload.HiddenInput />
</ArkFileUpload.Root>

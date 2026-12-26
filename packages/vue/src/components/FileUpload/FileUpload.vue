<script setup lang="ts">
import { computed, useAttrs } from "vue";
import { FileUpload as ArkFileUpload, useFileUploadContext } from "@ark-ui/vue";
import { clsx } from "clsx";
import {
  CONTROL_ICON_SIZE,
  clampProgress,
  fileUploadStyles,
  formatFileSize,
  OMIT_ARIA,
} from "@ui-organized/core";
import { definedOnly } from "../../props.js";
import { MachineReset, machineReset } from "../../formReset.js";
import Icon from "../Icon/Icon.vue";
import FieldError from "../FieldError/FieldError.vue";
import FileUploadTrigger from "./FileUploadTrigger.vue";
import type { FileUploadProps } from "./FileUpload.types.js";
// The shared field chrome, ahead of this component's own sheet, which may override it.
import "@ui-organized/core/components/Field/Field.css";
import "@ui-organized/core/components/FileUpload/FileUpload.css";
import { glyph } from "../../icons/glyph.js";

/** Delete affordance inside a file row — always the small edge, because it sits
 *  inside the row rather than beside it. */
const DELETE_ICON_SIZE = 16;

defineOptions({ inheritAttrs: false });
// Every boolean forwarded to Ark below must default to `undefined`. Vue casts
// an absent Boolean prop to `false`, and `definedOnly` then forwards that as a
// deliberate choice — `allowDrop` defaults to *true* in the machine, so a cast
// would silently refuse every drop. See ../../props.ts. `showPreview` is not
// forwarded but defaults to true, which Vue's cast would also get wrong.
const props = withDefaults(defineProps<FileUploadProps>(), {
  dropzoneLabel: "Drag files here, or",
  triggerLabel: "Choose files",
  variant: "dropzone",
  size: "md",
  showPreview: true,
  progressLabel: "Uploading",
  allowDrop: undefined,
  directory: undefined,
  required: undefined,
  disabled: undefined,
});
const emit = defineEmits<{
  "update:acceptedFiles": [files: File[]];
  fileChange: [details: { acceptedFiles: File[]; rejectedFiles: unknown[] }];
  fileReject: [files: unknown[]];
}>();

const attrs = useAttrs();

// The caller does the uploading, so the state is theirs to report.
function statusOf(file: File) {
  const reported = props.fileStatus?.(file);
  const pct = clampProgress(reported?.progress);
  const status = reported?.error ? "error" : pct != null && pct < 100 ? "uploading" : undefined;
  return { reported, pct, status };
}

const isInvalid = computed(() => !!props.error);
const errorMessage = computed(() => (typeof props.error === "string" ? props.error : undefined));
const iconSize = computed(() => CONTROL_ICON_SIZE[props.size]);
const rootClass = computed(() =>
  clsx(fileUploadStyles({ size: props.size, variant: props.variant }), attrs.class as string),
);

const rootProps = computed(() =>
  definedOnly({
    accept: props.accept,
    maxFiles: props.maxFiles,
    maxFileSize: props.maxFileSize,
    minFileSize: props.minFileSize,
    acceptedFiles: props.acceptedFiles,
    defaultAcceptedFiles: props.defaultAcceptedFiles,
    allowDrop: props.allowDrop,
    directory: props.directory,
    required: props.required,
    disabled: props.disabled,
    name: props.name,
  }),
);

// Written here rather than inline: a Vue template expression cannot carry an
// object type annotation, and the handlers' details argument needs one.
function onFileChange(details: { acceptedFiles: File[]; rejectedFiles: unknown[] }) {
  emit("update:acceptedFiles", details.acceptedFiles);
  emit("fileChange", {
    acceptedFiles: details.acceptedFiles,
    rejectedFiles: details.rejectedFiles,
  });
}
function onFileReject(details: { files: unknown[] }) {
  emit("fileReject", details.files);
}
// A form reset drops the files, as it empties a native file input.
const reset = machineReset(useFileUploadContext, (api) => {
  if (api.acceptedFiles.length > 0) api.clearFiles();
  if (api.rejectedFiles.length > 0) api.clearRejectedFiles();
});
</script>

<template>
  <ArkFileUpload.Root
    :class="rootClass"
    :invalid="isInvalid"
    v-bind="rootProps"
    @file-change="onFileChange"
    @file-reject="onFileReject"
  >
    <ArkFileUpload.Label v-if="label" class="field__label">
      {{ label }}
      <span v-if="required" class="field__required" aria-hidden="true" />
    </ArkFileUpload.Label>

    <!-- `button` drops the dropzone entirely and leaves the trigger alone. -->
    <FileUploadTrigger v-if="variant === 'button'" :label="triggerLabel" :size="size" />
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
      v-else
      class="file-upload__dropzone"
      :role="OMIT_ARIA"
      :tabindex="OMIT_ARIA"
      :aria-label="OMIT_ARIA"
    >
      <Icon :name="glyph('upload')" :size="iconSize" class="file-upload__dropzone-icon" />
      <span class="file-upload__dropzone-text">{{ dropzoneLabel }}</span>
      <FileUploadTrigger :label="triggerLabel" :size="size" />
    </ArkFileUpload.Dropzone>

    <!--
      The file list is machine state, so it is read back from context rather
      than mapped over the `acceptedFiles` prop — that keeps the uncontrolled
      case working without the caller holding the list.
    -->
    <ArkFileUpload.ItemGroup class="file-upload__items">
      <ArkFileUpload.Context v-slot="api">
        <ArkFileUpload.Item
          v-for="file in api.acceptedFiles"
          :key="file.name"
          :file="file"
          class="file-upload__item"
          :data-status="statusOf(file).status"
        >
          <ArkFileUpload.ItemPreview
            v-if="showPreview"
            type="image/*"
            class="file-upload__item-preview"
          >
            <ArkFileUpload.ItemPreviewImage class="file-upload__item-image" />
          </ArkFileUpload.ItemPreview>
          <!--
            Shown for anything that is not an image — `type` is a filter, and
            Ark renders only the preview whose filter matches.
          -->
          <ArkFileUpload.ItemPreview type=".*" class="file-upload__item-preview">
            <Icon :name="glyph('file')" :size="iconSize" />
          </ArkFileUpload.ItemPreview>
          <span class="file-upload__item-meta">
            <ArkFileUpload.ItemName class="file-upload__item-name" />
            <span v-if="statusOf(file).status === 'uploading'" class="file-upload__item-status">{{
              `${progressLabel} ${statusOf(file).pct}%`
            }}</span>
            <span v-else-if="statusOf(file).status === 'error'" class="file-upload__item-status">{{
              statusOf(file).reported?.error
            }}</span>
            <!-- Ours rather than zag's, which reads "70 byte"; see formatFileSize. -->
            <ArkFileUpload.ItemSizeText v-else class="file-upload__item-size">{{
              formatFileSize(file.size)
            }}</ArkFileUpload.ItemSizeText>
            <div
              v-if="statusOf(file).status === 'uploading'"
              class="file-upload__item-progress"
              role="progressbar"
              :aria-label="`${progressLabel} ${file.name}`"
              :aria-valuemin="0"
              :aria-valuemax="100"
              :aria-valuenow="statusOf(file).pct ?? undefined"
            >
              <span class="file-upload__item-progress-bar" :style="{ width: `${statusOf(file).pct}%` }" />
            </div>
          </span>
          <button
            v-if="statusOf(file).status === 'error' && onRetry"
            type="button"
            class="file-upload__item-retry"
            :aria-label="`Retry ${file.name}`"
            @click="onRetry(file)"
          >
            <Icon :name="glyph('refresh')" :size="DELETE_ICON_SIZE" />
          </button>
          <ArkFileUpload.ItemDeleteTrigger
            class="file-upload__item-delete"
            :aria-label="`Remove ${file.name}`"
          >
            <Icon :name="glyph('close')" :size="DELETE_ICON_SIZE" />
          </ArkFileUpload.ItemDeleteTrigger>
        </ArkFileUpload.Item>
      </ArkFileUpload.Context>
    </ArkFileUpload.ItemGroup>

    <span v-if="helperText && !isInvalid" class="field__description">{{ helperText }}</span>
    <FieldError v-if="isInvalid && errorMessage" :message="errorMessage" />
    <ArkFileUpload.HiddenInput />
    <MachineReset v-bind="reset" />
  </ArkFileUpload.Root>
</template>

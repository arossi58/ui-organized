<!--
  Reports the area (#311) from below the Ark root, the only place its context
  hook reaches. Renders nothing. When it reports is core's
  `trackImageCropperArea`; rendered inside the keyed root, so each picture gets
  its own. The machine's state is current as soon as it is set, so the default
  wait, a new task, is enough.
-->
<script lang="ts">
  import { untrack } from "svelte";
  import { useImageCropperContext } from "@ark-ui/svelte";
  import {
    readImageCropperArea,
    roundZoom,
    trackImageCropperArea,
    type ImageCropperAreaTracker,
  } from "@ui-organized/core/image-cropper";
  import type { GetCroppedImage, ImageCropperProps } from "./ImageCropper.types.js";

  let {
    root,
    zoom,
    echo,
    cropMoved,
    onAreaChange,
  }: {
    /** The cropper's root element. */
    root: () => HTMLElement | null;
    /** The zoom the machine is given. */
    zoom: () => number | undefined;
    /** The zoom last reported to the page, which a controlled `zoom` hands back unchanged. */
    echo: { current: number | undefined };
    /** Filled in with the tracker's `cropMoved`, which the root's `onCropChange` calls. */
    cropMoved: { current: () => void };
    onAreaChange: ImageCropperProps["onAreaChange"];
  } = $props();

  const api = useImageCropperContext();
  const getCroppedImage: GetCroppedImage = (options) => api().getCroppedImage(options);

  let tracker: ImageCropperAreaTracker | undefined;
  $effect(() => {
    const el = root();
    if (!el) return;
    const tracking = trackImageCropperArea(el, {
      read: () => readImageCropperArea(api()),
      report: (area) => onAreaChange?.(area, getCroppedImage),
    });
    tracker = tracking;
    cropMoved.current = tracking.cropMoved;
    return () => {
      tracking.stop();
      tracker = undefined;
      cropMoved.current = () => {};
    };
  });

  // A zoom the page set. Not one it only handed back: that zoom was the
  // machine's own, already reported with whatever moved it.
  let seen = false;
  $effect(() => {
    const value = zoom();
    untrack(() => {
      if (!seen) {
        seen = true;
        return;
      }
      if (value === undefined) return;
      if (roundZoom(value) === echo.current) {
        echo.current = undefined;
        return;
      }
      tracker?.changed();
    });
  });
</script>

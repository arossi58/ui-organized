import { useEffect, useRef, useState } from "react";
import { ImageCropper, type GetCroppedImage, type ImageCropperArea } from "@ui-organized/react";
import type { UsageExampleSet } from "./types";

/* An inline SVG rather than a network image, so both halves render instantly
   and identically. */
const SAMPLE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420">
       <defs>
         <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
           <stop offset="0%" stop-color="#2563eb"/>
           <stop offset="50%" stop-color="#7c3aed"/>
           <stop offset="100%" stop-color="#dc2626"/>
         </linearGradient>
       </defs>
       <rect width="640" height="420" fill="url(#g)"/>
       <circle cx="320" cy="190" r="90" fill="#ffffff" fill-opacity="0.35"/>
     </svg>`,
  );

const frame = { width: "100%" };

/** The cropper and what it will save: the area, and the image drawn from it. */
function CropperWithResult() {
  const [area, setArea] = useState<ImageCropperArea | null>(null);
  const [result, setResult] = useState<string | null>(null);
  // Only the latest drawing lands, however quickly the reader changes the crop.
  const latest = useRef(0);
  const onAreaChange = (next: ImageCropperArea, getCroppedImage: GetCroppedImage) => {
    setArea(next);
    const id = ++latest.current;
    void getCroppedImage({ output: "dataUrl" }).then((url) => {
      if (id === latest.current) setResult(typeof url === "string" ? url : null);
    });
  };
  useEffect(() => () => void ++latest.current, []);
  return (
    <div style={{ ...frame, display: "grid", gap: 12 }}>
      <ImageCropper
        src={SAMPLE}
        alt="Abstract gradient"
        label="Cover image"
        size="sm"
        aspectRatio={16 / 9}
        onAreaChange={onAreaChange}
      />
      <div style={{ display: "flex", alignItems: "center", gap: 12, minHeight: 54 }}>
        {result && <img src={result} alt="The cropped cover" style={{ width: 96, height: 54 }} />}
        {area && (
          <span
            style={{
              color: "var(--color-content-secondary)",
              fontSize: "var(--type-size-body-small)",
            }}
          >
            {area.width} by {area.height} pixels, from {area.x}, {area.y}
          </span>
        )}
      </div>
    </div>
  );
}

export const imageCropperExamples: UsageExampleSet = {
  "match-shape": {
    layout: "padded",
    Do: () => (
      <div style={frame}>
        <ImageCropper
          src={SAMPLE}
          alt="Abstract gradient"
          label="Profile picture"
          size="sm"
          cropShape="circle"
          aspectRatio={1}
        />
      </div>
    ),
    // A free rectangle for a round avatar: the corners the reader framed get cut off later.
    Dont: () => (
      <div style={frame}>
        <ImageCropper src={SAMPLE} alt="Abstract gradient" label="Profile picture" size="sm" />
      </div>
    ),
  },

  "lock-ratio": {
    layout: "padded",
    Do: () => (
      <div style={frame}>
        <ImageCropper
          src={SAMPLE}
          alt="Abstract gradient"
          label="Cover image"
          size="sm"
          aspectRatio={16 / 9}
        />
      </div>
    ),
    // The box can take any shape, so the wide banner will squash or re-crop the result.
    Dont: () => (
      <div style={frame}>
        <ImageCropper src={SAMPLE} alt="Abstract gradient" label="Cover image" size="sm" />
      </div>
    ),
  },

  "show-result": {
    layout: "padded",
    Do: () => <CropperWithResult />,
    // The reader frames the image but never sees what the saved crop will be.
    Dont: () => (
      <div style={frame}>
        <ImageCropper
          src={SAMPLE}
          alt="Abstract gradient"
          label="Cover image"
          size="sm"
          aspectRatio={16 / 9}
        />
      </div>
    ),
  },
};

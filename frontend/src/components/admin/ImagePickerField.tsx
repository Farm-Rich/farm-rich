"use client";

import { useRef, useState } from "react";
import { ImagePlus, Star, X } from "lucide-react";

interface ImagePickerFieldProps {
  id: string;
  label: string;
  images: string[];
  maxImages?: number;
  onChange: (nextImages: string[]) => void;
}

/**
 * Compresses a selected image file via offscreen canvas so multi-photo previews
 * render crisply and persist cleanly without exceeding browser storage limits.
 */
function readAndCompressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const rawDataUrl = String(reader.result || "");
      const img = new window.Image();
      img.onerror = () => resolve(rawDataUrl);
      img.onload = () => {
        const maxWidth = 900;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        try {
          resolve(canvas.toDataURL("image/jpeg", 0.8));
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export function ImagePickerField({
  id,
  label,
  images,
  maxImages = 4,
  onChange,
}: ImagePickerFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [pickerError, setPickerError] = useState<string | null>(null);

  const remainingSlots = Math.max(0, maxImages - images.length);

  async function processFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setPickerError(null);

    const validFiles = Array.from(fileList).filter((f) =>
      f.type.startsWith("image/")
    );
    if (validFiles.length === 0) {
      setPickerError("Select valid image files (JPG, PNG, or WebP).");
      return;
    }

    const slice = validFiles.slice(0, remainingSlots);
    if (slice.length === 0) {
      setPickerError(
        `Maximum of ${maxImages} images reached. Remove one to add another.`
      );
      return;
    }

    setIsProcessing(true);
    try {
      const encoded = await Promise.all(slice.map(readAndCompressImage));
      onChange([...images, ...encoded]);
      if (validFiles.length > slice.length) {
        setPickerError(
          `Added ${slice.length} image${slice.length === 1 ? "" : "s"} (limit is ${maxImages}).`
        );
      }
    } catch {
      setPickerError("Could not process one of the selected images.");
    } finally {
      setIsProcessing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function handleSetCover(index: number) {
    if (index === 0 || index >= images.length) return;
    const chosen = images[index];
    const rest = images.filter((_, idx) => idx !== index);
    onChange([chosen, ...rest]);
  }

  function handleRemove(index: number) {
    onChange(images.filter((_, idx) => idx !== index));
    setPickerError(null);
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="block text-xs font-bold text-farm-forest">
          {label}
        </label>
        <span className="text-[11px] text-farm-slate tabular-nums">
          {images.length} / {maxImages} photo{images.length === 1 ? "" : "s"}
        </span>
      </div>

      {/* Choose Image(s) Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (remainingSlots > 0) setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (remainingSlots > 0) {
            void processFiles(e.dataTransfer.files);
          }
        }}
        className={`rounded-2xl border-2 border-dashed p-4 text-center transition-colors ${
          isDragging
            ? "border-farm-emerald bg-farm-mist/70"
            : "border-farm-border bg-farm-cream/60"
        }`}
      >
        <input
          ref={inputRef}
          id={id}
          type="file"
          accept="image/*"
          multiple
          disabled={remainingSlots === 0 || isProcessing}
          onChange={(e) => void processFiles(e.target.files)}
          className="sr-only"
        />

        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-left">
            <span className="w-10 h-10 rounded-xl bg-white border border-farm-border text-farm-emerald flex items-center justify-center shrink-0">
              <ImagePlus className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold text-farm-forest">
                {isProcessing
                  ? "Preparing selected photos..."
                  : remainingSlots === 0
                    ? `All ${maxImages} photo slots filled`
                    : "Choose image or multiple images"}
              </p>
              <p className="text-[11px] text-farm-slate">
                JPG, PNG, or WebP from your computer or phone. First image is
                the cover.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={remainingSlots === 0 || isProcessing}
            onClick={() => inputRef.current?.click()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-farm-border hover:border-farm-emerald text-xs font-bold text-farm-forest disabled:opacity-50 shrink-0 transition-colors"
          >
            {images.length > 0 ? "Add more images" : "Choose image(s)"}
          </button>
        </div>
      </div>

      {pickerError && (
        <p role="alert" className="text-xs font-semibold text-farm-terracotta">
          {pickerError}
        </p>
      )}

      {/* Selected Image Thumbnails with Cover Picker & Remove */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {images.map((src, idx) => (
            <div
              key={`${idx}-${src.slice(0, 28)}`}
              className={`relative rounded-xl overflow-hidden border bg-farm-mist aspect-[4/3] group ${
                idx === 0
                  ? "border-2 border-farm-emerald"
                  : "border-farm-border"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={`Product photo ${idx + 1}`}
                className="w-full h-full object-cover"
              />

              {idx === 0 ? (
                <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full bg-farm-forest text-white text-[10px] font-bold inline-flex items-center gap-1">
                  <Star
                    className="w-2.5 h-2.5 text-farm-turmeric fill-farm-turmeric"
                    aria-hidden="true"
                  />
                  <span>Cover</span>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSetCover(idx)}
                  className="absolute bottom-1.5 left-1.5 px-2 py-1 rounded-lg bg-farm-deep/80 text-white text-[10px] font-semibold hover:bg-farm-forest transition-colors"
                >
                  Set cover
                </button>
              )}

              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove photo ${idx + 1}`}
                className="absolute top-1 right-1 w-7 h-7 rounded-lg bg-farm-deep/80 text-white hover:bg-farm-terracotta flex items-center justify-center transition-colors"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

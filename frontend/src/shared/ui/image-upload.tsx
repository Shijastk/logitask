import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, Trash2, UploadCloud } from "lucide-react";
import { assetUrl } from "@/shared/lib/asset";
import { cn } from "@/shared/lib/utils";
import { Button } from "./button";

const DEFAULT_ACCEPT = ["image/png", "image/jpeg", "image/webp"];
const DEFAULT_MAX_MB = 5;

export interface ImageUploadProps {
  /** A freshly picked file pending upload, if any. */
  file: File | null;
  /** Persisted image URL from the server, shown until a new file is picked. */
  existingUrl?: string | null;
  onSelect: (file: File) => void;
  onClear: () => void;
  accept?: string[];
  maxSizeMb?: number;
  disabled?: boolean;
}

/**
 * Drag-and-drop image picker with live preview and client-side type/size
 * validation (the same constraints the upload endpoint enforces, surfaced early
 * so the user isn't bounced after a round-trip). Controlled: the parent owns the
 * selected file and decides when to upload it.
 */
export function ImageUpload({
  file,
  existingUrl,
  onSelect,
  onClear,
  accept = DEFAULT_ACCEPT,
  maxSizeMb = DEFAULT_MAX_MB,
  disabled = false,
}: ImageUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);

  // Build (and tidy up) an object URL for the locally-selected file so the
  // preview never leaks blob URLs across selections.
  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const preview = objectUrl ?? assetUrl(existingUrl);

  function validateAndSelect(candidate: File) {
    if (!accept.includes(candidate.type)) {
      setError(`Unsupported file type. Use ${accept.map(labelFor).join(", ")}.`);
      return;
    }
    if (candidate.size > maxSizeMb * 1024 * 1024) {
      setError(`Image must be ${maxSizeMb} MB or smaller.`);
      return;
    }
    setError(null);
    onSelect(candidate);
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) validateAndSelect(dropped);
  }

  function handleClear() {
    setError(null);
    onClear();
    if (inputRef.current) inputRef.current.value = "";
  }

  return (
    <div className="space-y-2">
      {preview ? (
        <div className="group relative overflow-hidden rounded-lg border border-border">
          <img
            src={preview}
            alt="Product preview"
            className="aspect-video w-full bg-muted object-contain"
          />
          <div className="absolute right-2 top-2 flex gap-1.5 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
            >
              <ImagePlus className="size-4" />
              Replace
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={handleClear}
              disabled={disabled}
            >
              <Trash2 className="size-4" />
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          onClick={() => !disabled && inputRef.current?.click()}
          onKeyDown={(event) => {
            if (disabled) return;
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={cn(
            "flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-input bg-muted/40 px-4 text-center transition-colors",
            "hover:border-primary/50 hover:bg-muted/60",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
            dragging && "border-primary bg-primary/5",
            disabled && "cursor-not-allowed opacity-60"
          )}
        >
          <span className="flex size-10 items-center justify-center rounded-full bg-background text-muted-foreground">
            <UploadCloud className="size-5" aria-hidden="true" />
          </span>
          <p className="text-sm font-medium text-foreground">
            Drag an image here, or click to browse
          </p>
          <p className="text-xs text-muted-foreground">
            {accept.map(labelFor).join(", ")} · up to {maxSizeMb} MB
          </p>
        </div>
      )}

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={accept.join(",")}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          const picked = event.target.files?.[0];
          if (picked) validateAndSelect(picked);
        }}
      />

      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function labelFor(mime: string): string {
  return mime.replace("image/", "").toUpperCase();
}

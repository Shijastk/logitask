import { useEffect, useId, useMemo, useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Star, UploadCloud, X } from "lucide-react";
import { assetUrl } from "@/shared/lib/asset";
import { cn } from "@/shared/lib/utils";

const DEFAULT_ACCEPT = ["image/png", "image/jpeg", "image/webp"];
const DEFAULT_MAX_MB = 5;
const DEFAULT_MAX_FILES = 8;

/**
 * A gallery entry is either an image already persisted on the server (has an
 * `id` and a server `url`) or a freshly-picked local file awaiting upload. The
 * array order *is* the display order — the parent persists it on save.
 */
export type GalleryEntry =
  | { key: string; kind: "existing"; id: number; url: string }
  | { key: string; kind: "new"; file: File };

export interface MultiImageUploadProps {
  entries: GalleryEntry[];
  onChange: (entries: GalleryEntry[]) => void;
  accept?: string[];
  maxSizeMb?: number;
  maxFiles?: number;
  disabled?: boolean;
}

let entryCounter = 0;

/** Mint a stable, collision-free key for a newly-added local file. */
export function newEntryKey(): string {
  entryCounter += 1;
  return `new-${entryCounter}`;
}

/**
 * Multi-image picker with drag-and-drop reordering (dnd-kit). The first image is
 * the product's primary/thumbnail image, so reordering is meaningful, not just
 * cosmetic. Controlled: the parent owns the ordered entry list and decides when
 * to upload/delete/reorder against the server.
 */
export function MultiImageUpload({
  entries,
  onChange,
  accept = DEFAULT_ACCEPT,
  maxSizeMb = DEFAULT_MAX_MB,
  maxFiles = DEFAULT_MAX_FILES,
  disabled = false,
}: MultiImageUploadProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sensors = useSensors(
    // A small activation distance lets clicks on the remove button through
    // without accidentally starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const ids = useMemo(() => entries.map((entry) => entry.key), [entries]);
  const remaining = maxFiles - entries.length;

  function addFiles(fileList: FileList | File[]) {
    const picked = Array.from(fileList);
    if (picked.length === 0) return;

    const accepted: GalleryEntry[] = [];
    let rejected: string | null = null;

    for (const file of picked) {
      if (accepted.length >= remaining) {
        rejected = `You can upload up to ${maxFiles} images.`;
        break;
      }
      if (!accept.includes(file.type)) {
        rejected = `Unsupported file type. Use ${accept
          .map(labelFor)
          .join(", ")}.`;
        continue;
      }
      if (file.size > maxSizeMb * 1024 * 1024) {
        rejected = `Each image must be ${maxSizeMb} MB or smaller.`;
        continue;
      }
      accepted.push({ key: newEntryKey(), kind: "new", file });
    }

    setError(rejected);
    if (accepted.length > 0) onChange([...entries, ...accepted]);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    onChange(arrayMove(entries, from, to));
  }

  function removeEntry(key: string) {
    setError(null);
    onChange(entries.filter((entry) => entry.key !== key));
  }

  function handleDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (disabled) return;
    if (event.dataTransfer.files?.length) addFiles(event.dataTransfer.files);
  }

  return (
    <div className="space-y-2">
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext items={ids} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {entries.map((entry, index) => (
              <SortableImageCard
                key={entry.key}
                entry={entry}
                isPrimary={index === 0}
                disabled={disabled}
                onRemove={() => removeEntry(entry.key)}
              />
            ))}

            {remaining > 0 ? (
              <div
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-disabled={disabled}
                aria-label="Add images"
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
                  "flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-input bg-muted/40 px-3 text-center transition-colors",
                  "hover:border-primary/50 hover:bg-muted/60",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background",
                  dragging && "border-primary bg-primary/5",
                  disabled && "cursor-not-allowed opacity-60"
                )}
              >
                <span className="flex size-9 items-center justify-center rounded-full bg-background text-muted-foreground">
                  <UploadCloud className="size-4" aria-hidden="true" />
                </span>
                <p className="text-xs font-medium text-foreground">
                  Add image
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {remaining} left
                </p>
              </div>
            ) : null}
          </div>
        </SortableContext>
      </DndContext>

      <input
        id={inputId}
        ref={inputRef}
        type="file"
        multiple
        accept={accept.join(",")}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => {
          if (event.target.files?.length) addFiles(event.target.files);
        }}
      />

      {entries.length > 0 ? (
        <p className="text-xs text-muted-foreground">
          Drag to reorder · the first image is used as the thumbnail.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {accept.map(labelFor).join(", ")} · up to {maxSizeMb} MB each ·{" "}
          {maxFiles} max
        </p>
      )}

      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function SortableImageCard({
  entry,
  isPrimary,
  disabled,
  onRemove,
}: {
  entry: GalleryEntry;
  isPrimary: boolean;
  disabled: boolean;
  onRemove: () => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: entry.key, disabled });

  const preview = usePreview(entry);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted",
        isDragging && "z-10 opacity-80 shadow-lg ring-2 ring-primary"
      )}
    >
      {preview ? (
        <img
          src={preview}
          alt=""
          className="size-full object-cover"
          draggable={false}
        />
      ) : null}

      {isPrimary ? (
        <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-background/90 px-1.5 py-0.5 text-[11px] font-medium text-foreground shadow-sm">
          <Star className="size-3 fill-current text-warning" aria-hidden="true" />
          Primary
        </span>
      ) : null}

      {/* Drag handle — covers the card so the whole tile is draggable. */}
      <button
        type="button"
        aria-label="Drag to reorder"
        className={cn(
          "absolute inset-0 flex cursor-grab items-end justify-start p-1.5 outline-none active:cursor-grabbing",
          disabled && "cursor-not-allowed"
        )}
        {...attributes}
        {...listeners}
      >
        <span className="rounded bg-background/80 p-0.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
          <GripVertical className="size-4" aria-hidden="true" />
        </span>
      </button>

      <button
        type="button"
        aria-label="Remove image"
        disabled={disabled}
        // Stop the pointer event from reaching the drag handle beneath it.
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation();
          onRemove();
        }}
        className={cn(
          "absolute right-1.5 top-1.5 z-10 flex size-6 items-center justify-center rounded-md bg-background/90 text-foreground shadow-sm transition-opacity hover:bg-danger hover:text-danger-foreground",
          "opacity-0 group-hover:opacity-100 focus-visible:opacity-100",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          disabled && "cursor-not-allowed opacity-40"
        )}
      >
        <X className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Resolve the preview src: a live object URL for local files, the asset URL
 * for persisted images. Object URLs are revoked when the file changes. */
function usePreview(entry: GalleryEntry): string | undefined {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const file = entry.kind === "new" ? entry.file : null;

  useEffect(() => {
    if (!file) {
      setObjectUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (entry.kind === "existing") return assetUrl(entry.url);
  return objectUrl ?? undefined;
}

function labelFor(mime: string): string {
  return mime.replace("image/", "").toUpperCase();
}

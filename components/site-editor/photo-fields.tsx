"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  IconArrowDown,
  IconArrowUp,
  IconLoader2,
  IconPhotoPlus,
  IconRefresh,
  IconTrash,
  IconUpload,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { uploadSiteImage } from "@/lib/site-images";
import { photoUrl, type SitePhoto } from "@/lib/types/site-settings";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";

// Hidden file input plus a button that opens it.
function UploadButton({
  label,
  multiple = false,
  busy,
  onFiles,
  variant = "outline",
}: {
  label: string;
  multiple?: boolean;
  busy: boolean;
  onFiles: (files: File[]) => void;
  variant?: "outline" | "default";
}) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        accept={ACCEPT}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = ""; // allow picking the same file again
          if (files.length) onFiles(files);
        }}
      />
      <Button
        type="button"
        size="sm"
        variant={variant}
        disabled={busy}
        onClick={() => ref.current?.click()}
      >
        {busy ? (
          <IconLoader2 className="h-4 w-4 mr-2 animate-spin" />
        ) : multiple ? (
          <IconPhotoPlus className="h-4 w-4 mr-2" />
        ) : (
          <IconUpload className="h-4 w-4 mr-2" />
        )}
        {busy ? "Uploading..." : label}
      </Button>
    </>
  );
}

/** One picture (logo, share image): preview, upload a new one, or go back to the default. */
export function SingleImageField({
  label,
  help,
  value,
  defaultValue,
  onChange,
  previewClassName = "h-20",
}: {
  label: string;
  help?: string;
  value: string;
  defaultValue: string;
  onChange: (url: string) => void;
  previewClassName?: string;
}) {
  const [busy, setBusy] = useState(false);
  const upload = async ([file]: File[]) => {
    setBusy(true);
    try {
      const { url } = await uploadSiteImage(file);
      onChange(url);
      toast.success("Picture uploaded. Click Save Changes to publish it.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap items-center gap-4">
        <div className="rounded-md border bg-neutral-900 p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={photoUrl(value || defaultValue)}
            alt={label}
            className={`${previewClassName} w-auto object-contain`}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <UploadButton label="Upload new" busy={busy} onFiles={upload} />
          {value && value !== defaultValue && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => onChange(defaultValue)}
            >
              <IconRefresh className="h-4 w-4 mr-2" />
              Use original
            </Button>
          )}
        </div>
      </div>
      {help && <p className="text-xs text-muted-foreground">{help}</p>}
    </div>
  );
}

/**
 * A list of website photos: replace, caption, describe, reorder, remove, add.
 * With fixedCount, photos can only be replaced and captioned (the website
 * layout has exactly that many places).
 */
export function PhotoListEditor({
  photos,
  onChange,
  fixedCount = false,
  slotNames,
}: {
  photos: SitePhoto[];
  onChange: (photos: SitePhoto[]) => void;
  fixedCount?: boolean;
  /** Label per position, e.g. "Wide photo (left)". */
  slotNames?: string[];
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  const update = (id: string, patch: Partial<SitePhoto>) =>
    onChange(photos.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  const move = (index: number, by: number) => {
    const next = [...photos];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item);
    onChange(next);
  };

  const replace = async (photo: SitePhoto, [file]: File[]) => {
    setBusyId(photo.id);
    try {
      const { url, width, height } = await uploadSiteImage(file);
      update(photo.id, { src: url, width, height });
      toast.success("Photo replaced. Click Save Changes to publish it.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setBusyId(null);
    }
  };

  const add = async (files: File[]) => {
    setBusyId("__add");
    const added: SitePhoto[] = [];
    for (const file of files) {
      try {
        const { url, width, height } = await uploadSiteImage(file);
        added.push({
          id: crypto.randomUUID(),
          src: url,
          width,
          height,
          alt: "",
          caption: "",
        });
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Upload failed");
      }
    }
    setBusyId(null);
    if (added.length) {
      onChange([...photos, ...added]);
      toast.success(
        `${added.length} photo${added.length > 1 ? "s" : ""} added. Add captions, then click Save Changes.`
      );
    }
  };

  return (
    <div className="space-y-3">
      {photos.map((photo, i) => (
        <div
          key={photo.id}
          className="flex flex-col sm:flex-row gap-4 rounded-lg border p-3"
        >
          <div className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={photoUrl(photo.src)}
              alt={photo.alt}
              className="h-32 w-24 rounded-md object-cover bg-muted"
            />
          </div>
          <div className="flex-1 space-y-2 min-w-0">
            {slotNames?.[i] && (
              <p className="text-sm font-medium">{slotNames[i]}</p>
            )}
            <div>
              <Label className="text-xs">Caption (shown on the photo)</Label>
              <Input
                value={photo.caption}
                onChange={(e) => update(photo.id, { caption: e.target.value })}
                placeholder="e.g. Pharmacy Class of 2026"
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-xs">
                Description (for screen readers and Google)
              </Label>
              <Input
                value={photo.alt}
                onChange={(e) => update(photo.id, { alt: e.target.value })}
                placeholder="e.g. Graduate wearing a black and gold sash"
                className="mt-1"
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <UploadButton
                label="Replace photo"
                busy={busyId === photo.id}
                onFiles={(files) => replace(photo, files)}
              />
              {!fixedCount && (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                    aria-label="Move up"
                  >
                    <IconArrowUp className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={i === photos.length - 1}
                    onClick={() => move(i, 1)}
                    aria-label="Move down"
                  >
                    <IconArrowDown className="h-4 w-4" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:text-red-700"
                    disabled={photos.length <= 1}
                    title={
                      photos.length <= 1
                        ? "This section needs at least one photo"
                        : undefined
                    }
                    onClick={() =>
                      onChange(photos.filter((p) => p.id !== photo.id))
                    }
                  >
                    <IconTrash className="h-4 w-4 mr-1" />
                    Remove
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      ))}
      {!fixedCount && (
        <UploadButton
          label="Add photos"
          multiple
          variant="default"
          busy={busyId === "__add"}
          onFiles={add}
        />
      )}
    </div>
  );
}

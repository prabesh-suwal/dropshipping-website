"use client";

import { useCallback, useRef, useState } from "react";
import Image from "next/image";
import { Film, ImagePlus, Loader2, TriangleAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";
import type { DraftAttachment } from "@/lib/draft";
import { ACCEPT_ATTRIBUTE, formatBytes } from "@/lib/uploads/sniff";
import { MAX_ATTACHMENTS_PER_ITEM } from "@/lib/validation/request";

interface AttachmentPickerProps {
  attachments: DraftAttachment[];
  onChange: (attachments: DraftAttachment[]) => void;
}

interface Uploading {
  id: string;
  name: string;
  error?: string;
}

export function AttachmentPicker({ attachments, onChange }: AttachmentPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<Uploading[]>([]);
  const [dragging, setDragging] = useState(false);

  const remaining = MAX_ATTACHMENTS_PER_ITEM - attachments.length;

  const upload = useCallback(
    async (file: File) => {
      const id = crypto.randomUUID();
      setUploading((current) => [...current, { id, name: file.name }]);

      try {
        const body = new FormData();
        body.append("file", file);
        const response = await fetch("/api/uploads", { method: "POST", body });
        const payload = await response.json();
        if (!response.ok) throw new Error(payload?.error ?? "That upload did not go through.");

        onChange([...attachments, payload as DraftAttachment]);
        setUploading((current) => current.filter((u) => u.id !== id));
      } catch (error) {
        setUploading((current) =>
          current.map((u) =>
            u.id === id
              ? { ...u, error: error instanceof Error ? error.message : "Upload failed." }
              : u,
          ),
        );
      }
    },
    [attachments, onChange],
  );

  function addFiles(list: FileList | null) {
    if (!list) return;
    // Sequential: each upload needs the attachments array the previous one
    // produced, and parallel calls would each close over a stale copy.
    void Array.from(list)
      .slice(0, Math.max(0, remaining))
      .reduce<Promise<void>>((chain, file) => chain.then(() => upload(file)), Promise.resolve());
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink">Photos and video</span>
        <span className="text-xs text-ink-faint">
          {attachments.length} of {MAX_ATTACHMENTS_PER_ITEM}
        </span>
      </div>

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          addFiles(event.dataTransfer.files);
        }}
        className={cn(
          "mt-1.5 rounded-sm border border-dashed p-3 transition-colors",
          dragging ? "border-ink bg-surface-sunk" : "border-hairline-strong bg-surface",
        )}
      >
        {(attachments.length > 0 || uploading.length > 0) && (
          <ul className="mb-3 flex flex-wrap gap-2">
            {attachments.map((attachment) => (
              <li key={attachment.storageKey} className="group relative">
                <div className="size-16 overflow-hidden rounded-sm border border-hairline bg-surface-sunk">
                  {attachment.kind === "PHOTO" ? (
                    <Image
                      src={`/api/uploads/${attachment.storageKey}`}
                      alt={attachment.originalName}
                      width={64}
                      height={64}
                      unoptimized
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="grid size-full place-items-center">
                      <Film className="size-5 text-ink-muted" aria-hidden />
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onChange(attachments.filter((a) => a.storageKey !== attachment.storageKey))
                  }
                  aria-label={`Remove ${attachment.originalName}`}
                  className="absolute -right-1.5 -top-1.5 grid size-5 place-items-center after:absolute after:-inset-3 after:content-[''] rounded-full border border-hairline bg-surface text-ink-muted shadow-card transition-colors hover:border-flag hover:text-flag"
                >
                  <X className="size-3" />
                </button>

                <span className="mt-1 block w-16 truncate font-mono text-xs text-ink-faint">
                  {formatBytes(attachment.sizeBytes)}
                </span>
              </li>
            ))}

            {uploading.map((item) => (
              <li key={item.id} className="w-16">
                <div
                  className={cn(
                    "grid size-16 place-items-center rounded-sm border border-dashed",
                    item.error ? "border-flag bg-flag-wash" : "border-hairline-strong bg-surface-sunk",
                  )}
                >
                  {item.error ? (
                    <TriangleAlert className="size-4 text-flag" aria-hidden />
                  ) : (
                    <Loader2 className="size-4 animate-spin text-ink-faint" aria-hidden />
                  )}
                </div>
                <span className="mt-1 block truncate font-mono text-xs text-ink-faint">
                  {item.error ? "Failed" : "Uploading"}
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <button
            type="button"
            disabled={remaining <= 0}
            onClick={() => inputRef.current?.click()}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-hairline-strong bg-surface px-3.5 text-sm font-medium text-ink transition-colors hover:border-ink-faint disabled:opacity-45"
          >
            <ImagePlus className="size-3.5" aria-hidden />
            Add files
          </button>
          <span className="text-xs text-ink-muted">
            {remaining > 0 ? "or drop them here" : "Limit reached"}
          </span>
        </div>

        {uploading.some((u) => u.error) && (
          <p className="mt-2 text-sm text-flag">
            {uploading.find((u) => u.error)?.error}
          </p>
        )}

        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT_ATTRIBUTE}
          aria-label="Add photos or videos"
          className="sr-only"
          onChange={(event) => {
            addFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </div>
    </div>
  );
}

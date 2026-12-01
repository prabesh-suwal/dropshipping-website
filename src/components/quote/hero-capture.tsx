"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Film, ImagePlus, Link2, Loader2, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { emptyDraft, newItem, saveDraft, type DraftAttachment } from "@/lib/draft";
import { looksLikeUrl, parseProductLink } from "@/lib/sourcing/parse-link";
import { ACCEPT_ATTRIBUTE, formatBytes } from "@/lib/uploads/sniff";
import { Manifest } from "./manifest";

interface PendingFile {
  id: string;
  name: string;
  sizeBytes: number;
  status: "uploading" | "done" | "error";
  error?: string;
  attachment?: DraftAttachment;
}

export function HeroCapture() {
  const router = useRouter();
  const inputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [link, setLink] = useState("");
  const [files, setFiles] = useState<PendingFile[]>([]);
  const [dragging, setDragging] = useState(false);
  const [starting, setStarting] = useState(false);

  const parsed = useMemo(() => (link.trim() ? parseProductLink(link) : null), [link]);
  const linkIsMeaningful = Boolean(parsed?.valid);
  const linkLooksWrong = Boolean(link.trim()) && !parsed?.valid && !looksLikeUrl(link);

  const uploaded = files.filter((f) => f.status === "done" && f.attachment);
  const busy = files.some((f) => f.status === "uploading");
  const canContinue = (linkIsMeaningful || uploaded.length > 0) && !busy;

  const upload = useCallback(async (file: File) => {
    const id = crypto.randomUUID();

    setFiles((current) => [
      ...current,
      { id, name: file.name, sizeBytes: file.size, status: "uploading" },
    ]);

    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/uploads", { method: "POST", body });
      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.error ?? "That upload did not go through.");
      }

      setFiles((current) =>
        current.map((f) =>
          f.id === id ? { ...f, status: "done", attachment: payload as DraftAttachment } : f,
        ),
      );
    } catch (error) {
      setFiles((current) =>
        current.map((f) =>
          f.id === id
            ? {
                ...f,
                status: "error",
                error: error instanceof Error ? error.message : "That upload did not go through.",
              }
            : f,
        ),
      );
    }
  }, []);

  const addFiles = useCallback(
    (list: FileList | null) => {
      if (!list) return;
      for (const file of Array.from(list).slice(0, 8)) void upload(file);
    },
    [upload],
  );

  function removeFile(id: string) {
    setFiles((current) => current.filter((f) => f.id !== id));
  }

  function start() {
    if (!canContinue) return;
    setStarting(true);

    const draft = emptyDraft();
    draft.items = [
      newItem({
        sourceUrl: parsed?.valid ? (parsed.url ?? "") : "",
        sourceMarketplace: parsed?.valid ? parsed.marketplace : undefined,
        sourceItemId: parsed?.itemId ?? undefined,
        attachments: uploaded.map((f) => f.attachment as DraftAttachment),
      }),
    ];
    saveDraft(draft);
    router.push("/quote");
  }

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-14">
      {/* ---- Thesis + capture ------------------------------------ */}
      <div>
        <p className="eyebrow">Sourcing · Inspection · Freight</p>

        <h1 className="display mt-5 text-[2.25rem] sm:text-[3.25rem] lg:text-[4rem]">
          Send us the link.
          <br />
          <span className="text-ink-muted">We&rsquo;ll handle China.</span>
        </h1>

        <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-ink-muted">
          Paste a product from 1688, Taobao or Alibaba — or just drop a photo or a video of what you
          want. We find the supplier, negotiate, inspect the goods and ship them to your door under
          one itemised quote.
        </p>

        {/* Link field */}
        <div className="mt-9">
          <label htmlFor={inputId} className="eyebrow">
            Product link
          </label>

          <div
            className={cn(
              "mt-2.5 flex items-center gap-3 rounded-[10px] border bg-surface px-4 shadow-card transition-colors",
              linkIsMeaningful ? "border-cleared/40" : "border-hairline-strong",
              "focus-within:border-cargo",
            )}
          >
            <Link2
              className={cn(
                "size-[18px] shrink-0 transition-colors",
                linkIsMeaningful ? "text-cleared" : "text-ink-faint",
              )}
              aria-hidden
            />
            <input
              id={inputId}
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="detail.1688.com/offer/681234567890.html"
              className="h-14 w-full min-w-0 bg-transparent font-mono text-sm text-ink outline-none placeholder:text-ink-faint/70"
            />
            {link && (
              <button
                type="button"
                onClick={() => setLink("")}
                className="shrink-0 rounded p-1 text-ink-faint transition-colors hover:text-ink"
                aria-label="Clear link"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {linkLooksWrong && (
            <p className="mt-2 flex items-center gap-1.5 text-[0.8125rem] text-flag">
              <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
              That doesn&rsquo;t look like a link. Describe the product in the next step instead, or
              add a photo below.
            </p>
          )}
        </div>

        {/* Drop zone */}
        <div className="mt-6">
          <p className="eyebrow">Or show us</p>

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
              "mt-2.5 rounded-[10px] border border-dashed bg-surface/60 px-5 py-6 transition-colors",
              dragging ? "border-cargo bg-cargo-wash" : "border-hairline-strong",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex -space-x-1.5" aria-hidden>
                  <span className="grid size-9 place-items-center rounded-full border border-hairline bg-surface">
                    <ImagePlus className="size-4 text-ink-muted" />
                  </span>
                  <span className="grid size-9 place-items-center rounded-full border border-hairline bg-surface">
                    <Film className="size-4 text-ink-muted" />
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-ink">Drop a photo or video</p>
                  <p className="text-[0.8125rem] text-ink-muted">
                    JPG, PNG, WebP up to 10 MB · MP4, WebM, MOV up to 100 MB
                  </p>
                </div>
              </div>

              <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
                Choose files
              </Button>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPT_ATTRIBUTE}
              className="sr-only"
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />

            {files.length > 0 && (
              <ul className="mt-5 space-y-1.5 border-t border-hairline pt-4">
                {files.map((file) => (
                  <li
                    key={file.id}
                    className="flex items-center gap-3 font-mono text-[0.75rem] text-ink-muted"
                  >
                    {file.status === "uploading" ? (
                      <Loader2 className="size-3.5 shrink-0 animate-spin text-ink-faint" aria-hidden />
                    ) : file.status === "error" ? (
                      <TriangleAlert className="size-3.5 shrink-0 text-flag" aria-hidden />
                    ) : (
                      <span
                        className="size-1.5 shrink-0 rounded-full bg-cleared"
                        aria-hidden
                      />
                    )}

                    <span className="min-w-0 flex-1 truncate text-ink">{file.name}</span>

                    <span className="shrink-0 tabular-nums text-ink-faint">
                      {file.status === "error" ? file.error : formatBytes(file.sizeBytes)}
                    </span>

                    <button
                      type="button"
                      onClick={() => removeFile(file.id)}
                      className="shrink-0 rounded p-0.5 text-ink-faint transition-colors hover:text-flag"
                      aria-label={`Remove ${file.name}`}
                    >
                      <X className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Button size="lg" onClick={start} disabled={!canContinue || starting}>
            {starting ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <ArrowRight className="size-4" aria-hidden />
            )}
            Start this request
          </Button>

          <p className="text-[0.8125rem] text-ink-muted">
            No account needed. You&rsquo;ll get an itemised quote, not a number.
          </p>
        </div>
      </div>

      {/* ---- The manifest ---------------------------------------- */}
      <Manifest
        parsed={parsed}
        photos={uploaded.filter((f) => f.attachment?.kind === "PHOTO").length}
        videos={uploaded.filter((f) => f.attachment?.kind === "VIDEO").length}
        uploading={busy}
      />
    </div>
  );
}

"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, ImagePlus, Link2, Loader2, TriangleAlert, X } from "lucide-react";
import { Magnetic } from "@/components/motion/magnetic";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { emptyDraft, newItem, saveDraft, type DraftAttachment } from "@/lib/draft";
import { looksLikeUrl, parseProductLink } from "@/lib/sourcing/parse-link";
import { ACCEPT_ATTRIBUTE, formatBytes } from "@/lib/uploads/sniff";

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
      if (!response.ok) throw new Error(payload?.error ?? "That upload did not go through.");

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
    <div>
        <p className="eyebrow">Sourcing · Inspection · Freight</p>

        <h1 className="display mt-6 text-4xl text-onband sm:text-5xl lg:text-6xl">
          Send us the link.
          <br />
          <span className="text-onband-muted">We&rsquo;ll handle China.</span>
        </h1>

        <p className="mt-6 max-w-xl text-base leading-relaxed text-onband-muted">
          Paste a product from 1688, Taobao or Alibaba — or just drop a photo or a video of what you
          want. We find the supplier, negotiate, inspect the goods and ship them to your door under
          one itemised quote.
        </p>

        {/* The capture card: white and lifted, so the one thing we want
            touched is the brightest object on a dark screen. */}
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
          }}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            addFiles(event.dataTransfer.files);
          }}
          className={cn(
            "mt-9 max-w-xl rounded-lg border bg-surface p-5 shadow-lift transition-shadow sm:p-6",
            dragging ? "border-ink ring-2 ring-ink/40" : "border-onband/10",
          )}
        >
          <label htmlFor={inputId} className="eyebrow">
            Product link
          </label>

          <div
            className={cn(
              "mt-2.5 flex items-center gap-3 rounded-md border bg-paper px-4 transition-colors",
              linkIsMeaningful ? "border-cleared/50" : "border-hairline-strong",
              "focus-within:border-teal",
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
              className="h-13 w-full min-w-0 bg-transparent py-3.5 font-mono text-base text-ink outline-none placeholder:text-ink-faint/70 sm:text-sm"
            />
            {link && (
              <button
                type="button"
                onClick={() => setLink("")}
                className="-mr-3 grid size-11 shrink-0 place-items-center rounded-sm text-ink-faint transition-colors hover:text-ink"
                aria-label="Clear link"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {linkLooksWrong && (
            <p className="mt-2 flex items-center gap-1.5 text-sm text-flag">
              <TriangleAlert className="size-3.5 shrink-0" aria-hidden />
              That doesn&rsquo;t look like a link. Describe it in the next step, or add a photo.
            </p>
          )}

          {/* The link parser made visible: proof, before anyone signs up, that
              we read what they pasted. */}
          <div aria-live="polite">
            {parsed?.valid && (
              <p
                key={`${parsed.marketplace}-${parsed.itemId ?? ""}`}
                className="rise-in mt-2 flex items-center gap-1.5 text-sm font-medium text-cleared"
              >
                <Check className="size-4 shrink-0" aria-hidden />
                {parsed.marketplace !== "other" ? (
                  <span>
                    Source recognised · {parsed.marketplaceLabel}
                    {parsed.itemId && (
                      <>
                        {" "}
                        · item <span className="font-mono">{parsed.itemId}</span>
                      </>
                    )}
                  </span>
                ) : (
                  <span>Link accepted</span>
                )}
              </p>
            )}
          </div>

          {/* The link is the one thing asked for. A photo or video is the
              alternative, so it is a quiet text action rather than a second
              bordered control — and dropping a file anywhere on the card
              still works. */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-ink-soft underline-offset-4 transition-colors hover:text-ink hover:underline"
          >
            <ImagePlus className="size-4" aria-hidden />
            No link? Add a photo or video instead
          </button>

            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPT_ATTRIBUTE}
              aria-label="Add a photo or video of the product"
              className="sr-only"
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />

          {files.length > 0 && (
            <ul className="mt-2">
              {files.map((file) => (
                <li
                  key={file.id}
                  className="flex min-h-11 items-center gap-2.5 font-mono text-xs text-ink-muted"
                >
                  {file.status === "uploading" ? (
                    <Loader2 className="size-3.5 shrink-0 animate-spin text-ink-faint" aria-hidden />
                  ) : file.status === "error" ? (
                    <TriangleAlert className="size-3.5 shrink-0 text-flag" aria-hidden />
                  ) : (
                    <span className="size-1.5 shrink-0 rounded-full bg-cleared" aria-hidden />
                  )}
                  <span className="min-w-0 flex-1 truncate text-ink">{file.name}</span>
                  <span className="shrink-0 tabular-nums text-ink-faint">
                    {file.status === "error" ? file.error : formatBytes(file.sizeBytes)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setFiles((c) => c.filter((f) => f.id !== file.id))}
                    className="-mr-3 grid size-11 shrink-0 place-items-center rounded-sm text-ink-faint transition-colors hover:text-flag"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Magnetic>
              <Button size="lg" onClick={start} disabled={!canContinue || starting}>
                {starting ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                )}
                Start this request
              </Button>
            </Magnetic>
            <p className="text-sm text-ink-muted">No account needed.</p>
          </div>
        </div>

        {/* The second equal path. The card above is the sourcing path (and the
            only orange button); this is the visit path: same width, same
            weight of copy, a quiet button. */}
        <Link
          href="/china-visits"
          className="group mt-3 flex min-h-14 max-w-xl flex-col items-start justify-between gap-2 rounded-lg border border-onband/20 bg-onband/5 px-5 py-3 text-onband backdrop-blur-sm sm:flex-row sm:items-center sm:gap-4 transition-colors hover:border-onband/35 hover:bg-onband/10"
        >
          <span>
            <span className="block text-sm font-semibold">Visiting China for business?</span>
            <span className="block text-sm text-onband-muted">
              We host you and manage everything on the ground.
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold">
            Plan a China visit
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </span>
        </Link>
    </div>
  );
}

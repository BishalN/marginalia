"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { FileUpIcon, Loader2Icon } from "lucide-react";
import { toast } from "sonner";

import { plural } from "@/lib/format";
import { useLibrary } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function ImportDrop({ compact = false }: { compact?: boolean }) {
  const { importFile } = useLibrary();
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [busy, setBusy] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);

  const run = React.useCallback(
    async (file: File) => {
      setBusy(true);
      try {
        const summary = await importFile(file);
        toast.success(
          `Imported ${plural(summary.entries, "clipping")} from ${plural(summary.books, "book")}`,
          { description: `Parsed in ${summary.milliseconds} ms. Saved in this browser only.` },
        );
        router.push("/");
      } catch (cause) {
        toast.error(cause instanceof Error ? cause.message : "That file could not be read.");
      } finally {
        setBusy(false);
      }
    },
    [importFile, router],
  );

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file) void run(file);
      }}
      className={cn(
        "relative rounded-xl border border-dashed border-border bg-card/60 text-center transition-colors duration-200",
        dragging && "border-foreground/40 bg-accent/40",
        compact ? "px-5 py-6" : "px-6 py-12",
      )}
      data-testid="import-drop"
    >
      <input
        ref={inputRef}
        type="file"
        accept=".txt,text/plain"
        className="sr-only"
        data-testid="import-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void run(file);
        }}
      />
      <FileUpIcon className="mx-auto size-5 text-muted-foreground" aria-hidden />
      <p className="mt-3 text-sm">
        Drop <span className="font-medium">My Clippings.txt</span> here
      </p>
      <p className="mt-1 text-xs text-muted-foreground">
        On Kindle: connect by USB and copy it from the documents folder.
      </p>
      <Button
        variant="outline"
        size="sm"
        className="mt-4"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        data-testid="import-choose"
      >
        {busy ? <Loader2Icon className="size-3.5 animate-spin" /> : null}
        {busy ? "Reading…" : "Choose file"}
      </Button>
    </div>
  );
}

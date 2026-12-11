"use client";

import * as React from "react";
import { DownloadIcon, Trash2Icon } from "lucide-react";
import { toast } from "sonner";

import { formatDate, plural } from "@/lib/format";
import { useLibrary } from "@/lib/store";
import { ImportDrop } from "@/components/import-drop";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";

export function ImportScreen() {
  const { library, stars, positions, reset } = useLibrary();
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const exportBackup = () => {
    if (!library) return;
    const payload = JSON.stringify({ library, stars, positions }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `marginalia-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Backup downloaded");
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 pb-16 pt-10 sm:px-6 sm:pt-14">
      <h1 className="font-serif text-3xl tracking-tight">Your clippings</h1>
      <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
        Marginalia reads the <span className="text-foreground">My Clippings.txt</span> file your Kindle
        writes, in the browser. The file is never uploaded, and there is no account: your notes live in
        this browser&apos;s storage until you clear it.
      </p>

      <div className="mt-8">
        <ImportDrop compact={Boolean(library)} />
      </div>

      {library ? (
        <>
          <div className="mt-8 rounded-xl border border-border/70 bg-card/50 px-4 py-4 text-sm">
            <p className="font-medium">
              {plural(library.books.length, "book")} · {plural(library.entries.length, "clipping")}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              From {library.sourceName}, imported {formatDate(library.importedAt)}. Importing again
              replaces this library and keeps your stars and where you were in each book.
            </p>
          </div>

          <Separator className="my-8" />

          <h2 className="text-sm font-medium">Move or remove</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            A backup is a JSON file with your library and your review history. Importing it on another
            device puts you back where you left off.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportBackup}>
              <DownloadIcon className="size-3.5" />
              Download backup
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setConfirmOpen(true)}
            >
              <Trash2Icon className="size-3.5" />
              Clear everything
            </Button>
          </div>
        </>
      ) : null}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Clear this library?</DialogTitle>
            <DialogDescription>
              Your clippings and review history are removed from this browser. The file on your Kindle
              is untouched, so you can import it again.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(false)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={async () => {
                await reset();
                setConfirmOpen(false);
                toast.success("Library cleared");
              }}
            >
              Clear
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

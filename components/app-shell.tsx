"use client";

import * as React from "react";
import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { CommandPalette } from "@/components/command-palette";

export function AppShell({ children }: { children: React.ReactNode }) {
  const [searchOpen, setSearchOpen] = React.useState(false);

  return (
    <>
      <AppHeader onSearch={() => setSearchOpen(true)} />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-1 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Marginalia keeps your clippings in this browser. Nothing is uploaded.</p>
          <Link href="/import" className="transition-colors hover:text-foreground">
            Import or export
          </Link>
        </div>
      </footer>
      <CommandPalette open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}

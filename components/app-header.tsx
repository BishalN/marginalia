"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MoonIcon, SearchIcon, SunIcon, UploadIcon } from "lucide-react";
import { useTheme } from "next-themes";

import { useLibrary } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/", label: "Review" },
  { href: "/library", label: "Library" },
  { href: "/kept", label: "Kept" },
];

function NavLinks({ kept, className }: { kept: number; className?: string }) {
  const pathname = usePathname();
  return (
    <nav className={cn("flex items-center gap-1", className)}>
      {NAV.map((item) => {
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "relative rounded-md px-2 py-1.5 text-[0.82rem] text-muted-foreground transition-colors duration-150 hover:text-foreground sm:px-2.5 sm:text-sm",
              active && "text-foreground",
            )}
          >
            {item.label}
            {item.href === "/kept" && kept > 0 ? (
              <span className="ml-1 text-[0.7rem] tabular-nums text-muted-foreground">{kept}</span>
            ) : null}
            {active ? (
              <span className="absolute inset-x-2 -bottom-px h-px bg-foreground/70" aria-hidden />
            ) : null}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppHeader({ onSearch }: { onSearch: () => void }) {
  const { library, progress } = useLibrary();
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const kept = React.useMemo(
    () => Object.values(progress).filter((state) => state.status === "kept").length,
    [progress],
  );

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto w-full max-w-5xl px-3 sm:px-6">
        <div className="flex h-14 items-center gap-2">
          <Link href="/" className="flex items-baseline gap-2">
            <span className="font-serif text-[1.22rem] leading-none tracking-tight sm:text-[1.35rem]">
              Marginalia
            </span>
            <span className="hidden text-[0.7rem] uppercase tracking-[0.14em] text-muted-foreground sm:inline">
              {library ? `${library.books.length} books` : "reading notes"}
            </span>
          </Link>

          <NavLinks kept={kept} className="ml-auto hidden sm:flex" />

          <div className="ml-auto flex items-center gap-0.5 sm:ml-2">
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={onSearch}
              aria-label="Search notes"
              className="text-muted-foreground hover:text-foreground"
            >
              <SearchIcon className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Import My Clippings.txt"
              className="hidden text-muted-foreground hover:text-foreground sm:inline-flex"
              render={<Link href="/import" />}
            >
              <UploadIcon className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Switch theme"
              className="text-muted-foreground hover:text-foreground"
              onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            >
              {mounted && resolvedTheme === "dark" ? (
                <SunIcon className="size-4" />
              ) : (
                <MoonIcon className="size-4" />
              )}
            </Button>
          </div>
        </div>

        <NavLinks kept={kept} className="-mx-2 flex pb-1.5 sm:hidden" />
      </div>
    </header>
  );
}

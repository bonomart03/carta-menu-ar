"use client";

import { cn } from "@/lib/utils";

export function Filters({
  categorias,
  activa,
  onChange,
}: {
  categorias: string[];
  activa: string;
  onChange: (c: string) => void;
}) {
  return (
    <nav
      aria-label="Categorías"
      className="no-scrollbar sticky top-0 z-30 flex justify-start gap-7 overflow-x-auto border-y border-border bg-background/85 px-6 py-3.5 backdrop-blur-xl sm:justify-center"
    >
      {categorias.map((cat) => {
        const active = cat === activa;
        return (
          <button
            key={cat}
            onClick={() => onChange(cat)}
            aria-pressed={active}
            className={cn(
              "relative shrink-0 py-1 text-[12.5px] uppercase tracking-[0.16em] transition-colors duration-200",
              active
                ? "text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {cat}
            <span
              aria-hidden
              className={cn(
                "absolute -bottom-[14px] left-0 right-0 h-[2px] transition-all duration-300",
                active ? "bg-primary" : "bg-transparent",
              )}
            />
          </button>
        );
      })}
    </nav>
  );
}

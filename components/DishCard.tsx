"use client";

import Image from "next/image";
import { Box } from "lucide-react";
import { formatPrecio } from "@/lib/format";
import type { Dish } from "@/data/dishes";

export function DishCard({
  dish,
  onOpen,
  index = 0,
}: {
  dish: Dish;
  onOpen: () => void;
  index?: number;
}) {
  const realista = dish.tags.includes("3D realista");

  return (
    <button
      onClick={onOpen}
      style={{ animationDelay: `${Math.min(index, 10) * 55}ms` }}
      className="rise group relative block aspect-[4/5] w-full overflow-hidden rounded-2xl border border-border bg-card text-left transition-[transform,border-color] duration-300 hover:-translate-y-1 hover:border-primary/50 active:scale-[0.99]"
    >
      <Image
        src={dish.foto}
        alt={dish.nombre}
        fill
        sizes="(max-width: 640px) 50vw, 320px"
        className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
      />
      {/* velo para legibilidad del texto */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-black/5" />

      {/* fila superior: etiqueta realista + glifo AR */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between p-3">
        {realista ? (
          <span className="eyebrow rounded-full bg-black/40 px-2.5 py-1 text-[9.5px] text-gold backdrop-blur-sm">
            3D realista
          </span>
        ) : (
          <span />
        )}
        <span
          aria-hidden
          className="inline-flex size-8 items-center justify-center rounded-full bg-black/40 text-gold backdrop-blur-sm transition-transform duration-300 group-hover:scale-110"
        >
          <Box className="size-4" />
        </span>
      </div>

      {/* pie: nombre + precio */}
      <div className="absolute inset-x-0 bottom-0 p-3.5">
        <h3 className="text-balance font-heading text-[17px] font-semibold leading-tight text-white">
          {dish.nombre}
        </h3>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="tabular whitespace-nowrap rounded-md bg-primary px-2 py-1 text-[13px] font-bold text-primary-foreground shadow-[0_2px_10px_rgba(229,67,46,0.5)]">
            {formatPrecio(dish.precio)}
          </span>
          <span className="whitespace-nowrap text-[11px] uppercase tracking-[0.12em] text-white/65">
            Ver en 3D
          </span>
        </div>
      </div>
    </button>
  );
}

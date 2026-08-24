"use client";

import { useEffect, useMemo, useState } from "react";
import { DISHES, RESTAURANTE, type Dish } from "@/data/dishes";
import { Hero } from "./Hero";
import { Filters } from "./Filters";
import { DishCard } from "./DishCard";
import { DishSheet } from "./DishSheet";

export function Menu() {
  const [dishes, setDishes] = useState<Dish[]>(DISHES);
  const [rest, setRest] = useState(RESTAURANTE);
  const [cat, setCat] = useState("Todo");
  const [selected, setSelected] = useState<Dish | null>(null);

  // Personalización, de menos a más prioritaria:
  //   1. lo guardado en el panel /admin (localStorage, sólo en ESTE dispositivo)
  //   2. los parámetros de la URL (?r=Nombre&c=Claim), que sí viajan con el enlace
  //      y son los que se usan para mandarle a cada restaurante su propia demo.
  useEffect(() => {
    try {
      const raw = localStorage.getItem("carta_data");
      if (raw) {
        const d = JSON.parse(raw);
        if (Array.isArray(d?.dishes)) setDishes(d.dishes);
        if (d?.restaurante) setRest(d.restaurante);
      }
    } catch {
      /* ignora datos corruptos */
    }

    const q = new URLSearchParams(window.location.search);
    const nombre = q.get("r")?.trim();
    const claim = q.get("c")?.trim();
    if (nombre || claim) {
      setRest((r) => ({
        nombre: nombre?.slice(0, 60) || r.nombre,
        claim: claim?.slice(0, 120) || r.claim,
      }));
    }
  }, []);

  const visibles = useMemo(() => dishes.filter((d) => !d.oculto), [dishes]);
  const categorias = useMemo(
    () => ["Todo", ...Array.from(new Set(visibles.map((d) => d.categoria)))],
    [visibles],
  );
  const lista = useMemo(
    () => (cat === "Todo" ? visibles : visibles.filter((d) => d.categoria === cat)),
    [cat, visibles],
  );

  return (
    <>
      <Hero nombre={rest.nombre} claim={rest.claim} />
      <Filters categorias={categorias} activa={cat} onChange={setCat} />

      <main className="mx-auto max-w-5xl px-5 pb-16 pt-6">
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {lista.map((d, i) => (
            <DishCard
              key={d.id}
              dish={d}
              index={i}
              onOpen={() => setSelected(d)}
            />
          ))}
        </div>

        <footer className="mx-auto mt-14 max-w-md text-center text-[13px] leading-relaxed text-muted-foreground">
          Tocá cualquier plato para verlo en 3D y colocarlo en tu mesa con la
          cámara, a tamaño real.
          <div className="mt-3">
            <a
              href="/admin"
              className="text-[12px] text-muted-foreground/50 transition-colors hover:text-muted-foreground"
            >
              · Editar carta ·
            </a>
          </div>
        </footer>
      </main>

      <DishSheet dish={selected} onClose={() => setSelected(null)} />
    </>
  );
}

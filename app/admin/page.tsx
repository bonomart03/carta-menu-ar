"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Save,
  Download,
  RotateCcw,
  Trash2,
  ArrowUp,
  Eye,
  EyeOff,
} from "lucide-react";
import { DISHES, RESTAURANTE, type Dish } from "@/data/dishes";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const input =
  "w-full rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground outline-none transition-colors focus:border-primary";
const labelCls = "mb-1 block text-[11px] font-medium text-muted-foreground";

type Rest = { nombre: string; claim: string };

function fresh(): { restaurante: Rest; dishes: Dish[] } {
  return {
    restaurante: { ...RESTAURANTE },
    dishes: JSON.parse(JSON.stringify(DISHES)) as Dish[],
  };
}

export default function AdminPage() {
  const [rest, setRest] = useState<Rest>(RESTAURANTE);
  const [dishes, setDishes] = useState<Dish[]>([]);

  // Modelos disponibles (los que ya vienen en el proyecto)
  const modelos = useMemo(
    () => Array.from(new Set(DISHES.map((d) => d.model))),
    [],
  );

  useEffect(() => {
    try {
      const raw = localStorage.getItem("carta_data");
      if (raw) {
        const d = JSON.parse(raw);
        setRest(d.restaurante ?? { ...RESTAURANTE });
        setDishes(d.dishes ?? fresh().dishes);
        return;
      }
    } catch {
      /* ignore */
    }
    const f = fresh();
    setRest(f.restaurante);
    setDishes(f.dishes);
  }, []);

  function update(i: number, patch: Partial<Dish>) {
    setDishes((ds) => ds.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  }

  function guardar() {
    try {
      localStorage.setItem(
        "carta_data",
        JSON.stringify({ restaurante: rest, dishes }),
      );
      alert("✅ Guardado. Abrí la carta para ver los cambios en este dispositivo.");
    } catch (e) {
      alert(
        "No se pudo guardar (¿imágenes muy grandes?). Usa Exportar.\n\n" +
          (e as Error).message,
      );
    }
  }

  function exportar() {
    const blob = new Blob(
      [JSON.stringify({ restaurante: rest, dishes }, null, 2)],
      { type: "application/json" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "carta_data.json";
    a.click();
  }

  function restaurar() {
    if (!confirm("Esto descarta tus cambios y vuelve a la carta original. ¿Seguir?"))
      return;
    localStorage.removeItem("carta_data");
    const f = fresh();
    setRest(f.restaurante);
    setDishes(f.dishes);
  }

  function anadir() {
    setDishes((ds) => [
      {
        id: "nuevo-" + Date.now(),
        nombre: "Nuevo plato",
        categoria: "Principales",
        precio: 0,
        descripcion: "",
        tags: [],
        kcal: 0,
        foto: "",
        model: modelos[0],
        dims: { ancho: 10, alto: 5, fondo: 10 },
      },
      ...ds,
    ]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function subirFoto(i: number, file?: File) {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => update(i, { foto: r.result as string });
    r.readAsDataURL(file);
  }

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-background/90 px-5 py-4 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
          >
            <ArrowLeft className="size-4" /> Ver carta
          </Link>
          <h1 className="font-heading text-lg font-semibold">Panel de la carta</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={anadir} variant="secondary">
            <Plus className="size-4" /> Añadir plato
          </Button>
          <Button size="sm" onClick={guardar}>
            <Save className="size-4" /> Guardar
          </Button>
          <Button size="sm" variant="secondary" onClick={exportar}>
            <Download className="size-4" /> Exportar
          </Button>
          <Button size="sm" variant="ghost" onClick={restaurar}>
            <RotateCcw className="size-4" /> Restaurar
          </Button>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-6">
        <p className="mb-5 rounded-xl border border-primary/25 bg-primary/10 px-4 py-3 text-[13px] leading-relaxed text-accent-foreground">
          Los cambios se guardan <b>en este dispositivo</b> y se ven al instante
          en la carta. Para que los vea todo el mundo, tocá <b>Exportar</b>,
          reemplazá <code>data/dishes.ts</code> y volvé a desplegar.
        </p>

        {/* Restaurante */}
        <div className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Nombre del restaurante</label>
            <input
              className={input}
              value={rest.nombre}
              onChange={(e) => setRest({ ...rest, nombre: e.target.value })}
            />
          </div>
          <div>
            <label className={labelCls}>Lema / claim</label>
            <input
              className={input}
              value={rest.claim}
              onChange={(e) => setRest({ ...rest, claim: e.target.value })}
            />
          </div>
        </div>

        <h2 className="mb-3 text-sm font-medium text-muted-foreground">
          Platos ({dishes.length})
        </h2>

        <div className="space-y-4">
          {dishes.map((d, i) => (
            <div
              key={d.id}
              className={
                "rounded-2xl border border-border bg-card p-4 " +
                (d.oculto ? "opacity-60" : "")
              }
            >
              <div className="mb-3 flex items-center gap-3">
                {/* thumbnail: <img> normal para admitir dataURL/URLs */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={d.foto || "/fotos/burger.jpg"}
                  alt=""
                  className="size-14 shrink-0 rounded-lg object-cover"
                />
                <strong className="font-heading text-base">{d.nombre}</strong>
                <button
                  onClick={() => update(i, { oculto: !d.oculto })}
                  className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-[12px] hover:border-primary"
                >
                  {d.oculto ? (
                    <>
                      <EyeOff className="size-3.5" /> Oculto
                    </>
                  ) : (
                    <>
                      <Eye className="size-3.5" /> Visible
                    </>
                  )}
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Nombre</label>
                  <input
                    className={input}
                    value={d.nombre}
                    onChange={(e) => update(i, { nombre: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Categoría</label>
                  <input
                    className={input}
                    value={d.categoria}
                    onChange={(e) => update(i, { categoria: e.target.value })}
                  />
                </div>
                <div>
                  <label className={labelCls}>Precio (AR$)</label>
                  <input
                    type="number"
                    step="100"
                    className={input}
                    value={d.precio}
                    onChange={(e) =>
                      update(i, { precio: parseFloat(e.target.value) || 0 })
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>kcal</label>
                  <input
                    type="number"
                    className={input}
                    value={d.kcal}
                    onChange={(e) =>
                      update(i, { kcal: parseInt(e.target.value) || 0 })
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Descripción</label>
                  <textarea
                    className={input + " min-h-16 resize-y"}
                    value={d.descripcion}
                    onChange={(e) => update(i, { descripcion: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Etiquetas (separadas por coma)</label>
                  <input
                    className={input}
                    value={d.tags.join(", ")}
                    onChange={(e) =>
                      update(i, {
                        tags: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                  />
                </div>

                {/* Dimensiones */}
                <div className="sm:col-span-2">
                  <label className={labelCls}>
                    Dimensiones reales (cm): ancho · alto · fondo
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["ancho", "alto", "fondo"] as const).map((k) => (
                      <input
                        key={k}
                        type="number"
                        className={input}
                        value={d.dims[k]}
                        onChange={(e) =>
                          update(i, {
                            dims: {
                              ...d.dims,
                              [k]: parseFloat(e.target.value) || 0,
                            },
                          })
                        }
                      />
                    ))}
                  </div>
                </div>

                {/* Foto */}
                <div className="sm:col-span-2">
                  <label className={labelCls}>Foto (URL o subir imagen)</label>
                  <input
                    className={input}
                    value={d.foto.startsWith("data:") ? "(imagen subida)" : d.foto}
                    placeholder="/fotos/... o https://..."
                    onChange={(e) => update(i, { foto: e.target.value })}
                  />
                  <input
                    type="file"
                    accept="image/*"
                    className="mt-2 text-xs text-muted-foreground"
                    onChange={(e) => subirFoto(i, e.target.files?.[0])}
                  />
                </div>

                {/* Modelo 3D */}
                <div className="sm:col-span-2">
                  <label className={labelCls}>Modelo 3D (.glb)</label>
                  <select
                    className={input}
                    value={d.model}
                    onChange={(e) => update(i, { model: e.target.value })}
                  >
                    {modelos.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                    {!modelos.includes(d.model) && (
                      <option value={d.model}>{d.model} (actual)</option>
                    )}
                  </select>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between">
                <button
                  onClick={() =>
                    i > 0 &&
                    setDishes((ds) => {
                      const c = [...ds];
                      [c[i - 1], c[i]] = [c[i], c[i - 1]];
                      return c;
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-[12px] text-muted-foreground hover:text-foreground"
                >
                  <ArrowUp className="size-3.5" /> Subir
                </button>
                <button
                  onClick={() => {
                    if (confirm("¿Eliminar “" + d.nombre + "”?"))
                      setDishes((ds) => ds.filter((_, j) => j !== i));
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-destructive/40 px-3 py-1.5 text-[12px] text-red-300 hover:bg-destructive/10"
                >
                  <Trash2 className="size-3.5" /> Eliminar
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

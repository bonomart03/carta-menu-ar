"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera, Box, Ruler, X } from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ensureModelViewer } from "@/lib/model-viewer";
import { formatPrecio } from "@/lib/format";
import type { Dish } from "@/data/dishes";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MV = any;

/**
 * El .usdz gemelo de cada .glb, que es lo único que abre la cámara en iPhone.
 * Se deduce del nombre en vez de guardarse en los datos para que /admin no tenga
 * que conocerlo: los genera scripts/build-usdz.mjs a partir de los mismos .glb.
 */
function rutaUsdz(model: string): string {
  return model.replace("/modelos/", "/modelos-usdz/").replace(/.glb$/, ".usdz");
}

/**
 * AR Quick Look, el único AR que existe en iOS: Safari no tiene WebXR.
 *
 * Se abre con un enlace `rel="ar"`, no por JavaScript. Dos rarezas de Apple que
 * hay que respetar o el enlace se comporta como una descarga normal:
 *   · el <a> TIENE que contener una <img>, aunque no se vea;
 *   · los parámetros van detrás de una almohadilla, no de un "?".
 *
 * `allowsContentScaling=0` es el que importa acá: bloquea el pellizco para
 * escalar, así que el plato se ve al tamaño que de verdad le llega al cliente y
 * nadie lo puede agrandar. Es lo más cerca que se puede estar en iPhone de la
 * colocación fija que hacemos en Android; el resto (dónde se apoya) lo decide
 * Quick Look y no se puede desactivar.
 */
function abrirQuickLook(usdz: string, nombre: string): void {
  const a = document.createElement("a");
  a.setAttribute("rel", "ar");
  a.href = `${usdz}#allowsContentScaling=0&checkoutTitle=${encodeURIComponent(nombre)}`;
  const img = document.createElement("img");
  img.alt = "";
  img.style.display = "none";
  a.appendChild(img);
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function DishSheet({
  dish,
  onClose,
}: {
  dish: Dish | null;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"foto" | "3d">("foto");
  const [mvReady, setMvReady] = useState(false);
  const [arNote, setArNote] = useState<string | null>(null);
  const [xrOk, setXrOk] = useState<boolean | null>(null);
  const [fallback, setFallback] = useState(false);
  const mvRef = useRef<MV>(null);
  const arMod = useRef<typeof import("@/lib/ar-fija") | null>(null);

  const open = !!dish;
  // model-viewer sólo hace falta para la pestaña «Ver en 3D» (y para el
  // quick-look de iOS). La AR de verdad ya no pasa por él.
  const needsModel = tab === "3d";

  // Detección de plataforma (solo cliente)
  const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
  const isAndroid = /android/i.test(ua);
  const isIOS = /iphone|ipad|ipod/i.test(ua);

  // ¿Este teléfono puede hacer AR dentro del navegador (WebXR)?
  // Es el camino bueno: deja apuntar y colocar el plato donde uno quiera.
  useEffect(() => {
    let vivo = true;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const xr = (navigator as any).xr;
    const consulta: Promise<boolean> = xr?.isSessionSupported
      ? xr.isSessionSupported("immersive-ar")
      : Promise.resolve(false);

    consulta
      .then((ok) => vivo && setXrOk(!!ok))
      .catch(() => vivo && setXrOk(false));

    return () => {
      vivo = false;
    };
  }, []);

  // Reset al cambiar de plato
  useEffect(() => {
    setTab("foto");
    setArNote(null);
    setFallback(false);
  }, [dish?.id]);

  // Al abrir la ficha: cargamos el módulo de AR y descomprimimos el modelo en
  // segundo plano. Cuando toquen «Ver en mi mesa» ya está todo en memoria y la
  // cámara arranca en el acto — que es justo lo que queremos.
  useEffect(() => {
    if (!open || !xrOk || !dish) return;
    let vivo = true;
    import("@/lib/ar-fija")
      .then((mod) => {
        if (!vivo) return;
        arMod.current = mod;
        return mod.precargarModelo(dish.model);
      })
      .catch(() => undefined);
    return () => {
      vivo = false;
    };
  }, [open, xrOk, dish]);

  // Cargar el web component solo cuando se necesita (3D o AR)
  useEffect(() => {
    if (needsModel && !mvReady) ensureModelViewer().then(() => setMvReady(true));
  }, [needsModel, mvReady]);

  // Lanza Google Scene Viewer directamente (Android). Es lo más fiable: si falta
  // ARCore, Scene Viewer ofrece instalarlo; no depende de canActivateAR.
  function lanzarSceneViewer() {
    if (!dish) return;
    const modelUrl = `${window.location.origin}${dish.model}`;
    const fallback = window.location.href;
    const intent =
      `intent://arvr.google.com/scene-viewer/1.0?file=${encodeURIComponent(modelUrl)}` +
      `&mode=ar_preferred&title=${encodeURIComponent(dish.nombre)}` +
      `#Intent;scheme=https;package=com.google.android.googlequicksearchbox;` +
      `action=android.intent.action.VIEW;` +
      `S.browser_fallback_url=${encodeURIComponent(fallback)};end;`;
    window.location.href = intent;
  }

  function verEnMesa() {
    setArNote(null);
    setFallback(false);

    // 1) Nuestra AR: el plato aparece al instante donde apuntás, a tamaño real
    //    y quieto. Sin esperar planos y sin que nadie pueda moverlo.
    if (xrOk && arMod.current && dish) {
      arMod.current
        .abrirARFija({
          modelo: dish.model,
          nombre: dish.nombre,
          medidas: `${dish.dims.ancho} × ${dish.dims.alto} × ${dish.dims.fondo} cm`,
        })
        // Al volver de la AR cerramos la ficha. Además de ser el sitio natural
        // donde caer, obliga a Base UI a correr la limpieza de su diálogo modal
        // —quitar el `inert` de todo lo que hay fuera y soltar el bloqueo de
        // scroll—, que es la otra mitad de por qué la página se quedaba sin
        // responder a ningún toque al salir.
        .then(() => onClose())
        .catch(() => setFallback(true));
      return;
    }

    // 2) Android sin WebXR → Scene Viewer, que se baja el .glb por su cuenta.
    if (isAndroid) {
      lanzarSceneViewer();
      return;
    }

    // 3) iPhone → AR Quick Look con el .usdz.
    //    Va por enlace directo y no por model-viewer a propósito: activateAR()
    //    exige tener el visor 3D montado y el .glb ya cargado, y hasta que eso
    //    pasaba el botón no hacía absolutamente nada. El enlace abre la cámara
    //    en el acto, sin cargar nada antes.
    if (isIOS && dish) {
      abrirQuickLook(rutaUsdz(dish.model), dish.nombre);
      return;
    }

    // 4) Cualquier otra cosa (un escritorio, un navegador raro): no hay cámara
    //    posible, así que al menos lo enseñamos girable y lo decimos.
    if (tab !== "3d") setTab("3d");
    if (!mvReady) ensureModelViewer().then(() => setMvReady(true));
    setArNote(
      "Este navegador no puede abrir la cámara. Te dejo el plato en 3D para que lo gires; para verlo sobre la mesa hace falta un móvil.",
    );
  }

  return (
    <Sheet open={open} onOpenChange={(o: boolean) => !o && onClose()}>
      {dish && (
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="mx-auto max-h-[92dvh] max-w-xl gap-0 overflow-y-auto rounded-t-3xl border-border p-0"
        >
          {/* ===== Media: foto (por defecto) + visor 3D (diferido) ===== */}
          <div className="relative aspect-square w-full overflow-hidden bg-secondary sm:aspect-[4/3]">
            <div
              className={cn(
                "absolute inset-0 transition-opacity duration-200",
                tab === "foto" ? "opacity-100" : "pointer-events-none opacity-0",
              )}
            >
              <Image
                src={dish.foto}
                alt={dish.nombre}
                fill
                sizes="600px"
                className="object-cover"
                priority
              />
            </div>

            {needsModel && mvReady && (
              <model-viewer
                ref={mvRef}
                key={dish.id}
                src={dish.model}
                ios-src={rutaUsdz(dish.model)}
                alt={`Modelo 3D de ${dish.nombre}`}
                camera-controls=""
                touch-action="pan-y"
                auto-rotate=""
                auto-rotate-delay="600"
                rotation-per-second="24deg"
                interaction-prompt="none"
                shadow-intensity="1.1"
                shadow-softness="0.9"
                exposure="1"
                tone-mapping="commerce"
                ar=""
                ar-modes="webxr scene-viewer quick-look"
                ar-placement="floor"
                ar-scale="fixed"
                className={cn(
                  "absolute inset-0 h-full w-full transition-opacity duration-200",
                  // Se monta siempre (para precargar el .glb), pero sólo se ve
                  // en la pestaña 3D. Si no, taparía la foto.
                  tab === "3d"
                    ? "opacity-100"
                    : "pointer-events-none opacity-0",
                )}
                style={{
                  background:
                    "radial-gradient(circle at 50% 35%, #241d16, #120e0a)",
                }}
              >
                {/* Reemplaza el aviso por defecto de model-viewer durante la AR */}
                <div
                  slot="ar-prompt"
                  className="rounded-full bg-black/70 px-4 py-2 text-[13px] font-medium text-white backdrop-blur"
                >
                  Movés el teléfono despacio apuntando a la mesa
                </div>
              </model-viewer>
            )}

            {/* Pestañas */}
            <div className="absolute left-1/2 top-3.5 z-10 flex -translate-x-1/2 gap-1 rounded-full border border-border bg-black/55 p-1 backdrop-blur">
              <TabBtn
                active={tab === "foto"}
                onClick={() => setTab("foto")}
                icon={<Camera className="size-4" />}
                label="Foto"
              />
              <TabBtn
                active={tab === "3d"}
                onClick={() => setTab("3d")}
                icon={<Box className="size-4" />}
                label="Ver en 3D"
              />
            </div>

            {/* Cerrar (sobre la foto) */}
            <button
              onClick={onClose}
              aria-label="Cerrar"
              className="absolute right-3 top-3 z-10 inline-flex size-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur transition-colors hover:bg-black/65"
            >
              <X className="size-[18px]" />
            </button>

            {/* AR CTA */}
            <Button
              onClick={verEnMesa}
              className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2 gap-2 rounded-full px-5 font-semibold shadow-[0_6px_20px_rgba(214,40,40,0.45)]"
            >
              <Camera className="size-4" /> Ver en mi mesa
            </Button>
          </div>

          {/* ===== Info ===== */}
          <div className="p-5">
            <div className="flex items-start justify-between gap-3">
              <SheetTitle className="font-heading text-2xl font-semibold leading-tight">
                {dish.nombre}
              </SheetTitle>
              <span className="tabular whitespace-nowrap text-xl font-bold text-primary">
                {formatPrecio(dish.precio)}
              </span>
            </div>

            <div className="mt-2 flex flex-wrap gap-1.5">
              {dish.tags.map((t) => (
                <Badge key={t} variant="secondary" className="rounded-full">
                  {t}
                </Badge>
              ))}
            </div>

            <SheetDescription className="mt-3 leading-relaxed">
              {dish.descripcion}
            </SheetDescription>

            <div className="mt-4 grid grid-cols-4 gap-2">
              <Spec value={dish.dims.ancho} unit="cm" label="Ancho" />
              <Spec value={dish.dims.alto} unit="cm" label="Alto" />
              <Spec value={dish.dims.fondo} unit="cm" label="Fondo" />
              <Spec value={dish.kcal} unit="" label="kcal" />
            </div>

            <p className="mt-4 rounded-xl border border-primary/25 bg-primary/10 px-3.5 py-3 text-[13px] leading-relaxed text-accent-foreground">
              <Ruler className="mr-1 inline size-3.5 align-[-2px]" />
              {xrOk ? (
                <>
                  Apuntá el teléfono a tu mesa y tocá{" "}
                  <b>“Ver en mi mesa”</b>: el plato aparece al instante, a
                  tamaño real y quieto. Si querés cambiarlo de sitio, apuntá a
                  otro lado y tocá <b>“Poner acá”</b>.
                </>
              ) : isIOS ? (
                <>
                  Tocá <b>“Ver en mi mesa”</b> y movés el teléfono despacio
                  apuntando a la mesa hasta que aparezca el plato, a tamaño
                  real. En iPhone lo coloca el visor de Apple, así que puede
                  tardar un par de segundos en enganchar la superficie.
                </>
              ) : (
                <>
                  Tocá <b>“Ver en mi mesa”</b> para abrir la cámara y ver el
                  plato a tamaño real. Si aparece en el piso, arrastralo hasta
                  la mesa con el dedo.
                </>
              )}
            </p>

            {fallback && (
              <div className="mt-2.5 rounded-xl border border-border bg-card px-3.5 py-3 text-[13px] leading-relaxed">
                <p className="text-muted-foreground">
                  ¿No se abrió la cámara? Probá con el visor de Google. Ahí el
                  plato aparece colocado solo, casi siempre en el piso: podés
                  arrastrarlo hasta la mesa con el dedo.
                </p>
                <button
                  onClick={lanzarSceneViewer}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[13px] font-semibold text-primary-foreground"
                >
                  <Camera className="size-3.5" /> Abrir el visor de Google
                </button>
              </div>
            )}

            {arNote && (
              <p className="mt-2.5 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-3 text-[13px] font-medium leading-relaxed text-destructive">
                {arNote}
              </p>
            )}
          </div>
        </SheetContent>
      )}
    </Sheet>
  );
}

function TabBtn({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] transition-colors",
        active
          ? "bg-primary font-semibold text-primary-foreground"
          : "text-white/70 hover:text-white",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function Spec({
  value,
  unit,
  label,
}: {
  value: number;
  unit: string;
  label: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card p-2.5 text-center">
      <div className="tabular text-lg font-bold leading-none">
        {value}
        {unit && <span className="ml-0.5 text-xs font-medium">{unit}</span>}
      </div>
      <div className="mt-1 text-[11px] text-muted-foreground">{label}</div>
    </div>
  );
}

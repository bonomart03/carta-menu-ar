"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ensureModelViewer } from "@/lib/model-viewer";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type MV = any;

const MODEL = "/modelos/burger.glb";
const LAUNCH_KEY = "diag_ar_launch";
/** Volver antes de esto = la app de AR ni se abrió. */
const REBOTE_MS = 2500;

type Info = {
  ua: string;
  android: string | null;
  chrome: string | null;
  navegador: string;
  esNavegadorInterno: boolean;
  esEscritorio: boolean;
  seguro: boolean;
  xrApi: boolean;
  xrAr: boolean | null; // null = aún comprobando
};

type Rebote = { metodo: string; ms: number };

export default function DiagPage() {
  const [info, setInfo] = useState<Info | null>(null);
  const [rebote, setRebote] = useState<Rebote | null>(null);
  const [mvReady, setMvReady] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [copiado, setCopiado] = useState(false);
  // Qué quedó pegado en el documento la última vez que se cerró la AR. Lo
  // escribe lib/ar-fija.ts al terminar la sesión; si acá sale algo distinto de
  // "limpio", es que la limpieza al salir no está alcanzando y la carta se puede
  // haber quedado sin responder a los toques.
  const [cierreAR, setCierreAR] = useState<string | null>(null);
  const mvRef = useRef<MV>(null);

  const anota = useCallback((linea: string) => {
    const hora = new Date().toLocaleTimeString("es-ES");
    setLog((prev) => [`${hora} · ${linea}`, ...prev].slice(0, 12));
  }, []);

  // ---- Detección de entorno (solo cliente, tras montar) ----
  useEffect(() => {
    const ua = navigator.userAgent;
    const android = ua.match(/Android (\d+(?:\.\d+)?)/)?.[1] ?? null;
    const chrome = ua.match(/Chrome\/(\d+)/)?.[1] ?? null;

    // Navegadores embebidos: WhatsApp/Instagram/Facebook usan WebView ("; wv")
    const interno =
      /; wv\)/.test(ua) ||
      /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|BytedanceWebview|musical_ly/i.test(
        ua,
      );

    let navegador = "Desconocido";
    if (interno) navegador = "Navegador interno de una app (WebView)";
    else if (/SamsungBrowser/i.test(ua)) navegador = "Samsung Internet";
    else if (/EdgA|Edg\//i.test(ua)) navegador = "Edge";
    else if (/OPR\/|Opera/i.test(ua)) navegador = "Opera";
    else if (/Firefox/i.test(ua)) navegador = "Firefox";
    else if (/CriOS/i.test(ua)) navegador = "Chrome (iOS)";
    else if (chrome) navegador = "Chrome";
    else if (/Safari/i.test(ua)) navegador = "Safari";

    const base: Info = {
      ua,
      android,
      chrome,
      navegador,
      esNavegadorInterno: interno,
      // Windows / macOS / Linux de escritorio: acá no hay nada que diagnosticar.
      esEscritorio: /Windows NT|Macintosh|X11|CrOS/i.test(ua) && !/Mobile/i.test(ua),
      seguro: window.isSecureContext,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      xrApi: "xr" in navigator && !!(navigator as any).xr,
      xrAr: null,
    };
    setInfo(base);

    if (base.xrApi) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (navigator as any).xr
        .isSessionSupported("immersive-ar")
        .then((ok: boolean) => setInfo((i) => (i ? { ...i, xrAr: ok } : i)))
        .catch(() => setInfo((i) => (i ? { ...i, xrAr: false } : i)));
    } else {
      setInfo((i) => (i ? { ...i, xrAr: false } : i));
    }
  }, []);

  // ---- ¿Volvimos de un intento? Si tardó nada, la app no llegó a abrirse ----
  useEffect(() => {
    const crudo = sessionStorage.getItem(LAUNCH_KEY);
    if (!crudo) return;
    sessionStorage.removeItem(LAUNCH_KEY);
    try {
      const { metodo, t } = JSON.parse(crudo);
      setRebote({ metodo, ms: Date.now() - t });
    } catch {
      /* ignorar */
    }
  }, []);

  useEffect(() => {
    try {
      const crudo = sessionStorage.getItem("ar-ultimo-cierre");
      if (!crudo) return;
      const c = JSON.parse(crudo) as Record<string, boolean>;
      const pegado = [
        c.fullscreenPendiente && "fullscreen sin cerrar",
        c.estiloHtmlPegado && "estilos pegados en <html>",
        c.estiloBodyPegado && "estilos pegados en <body>",
      ].filter(Boolean);
      setCierreAR(pegado.length ? `SE LIMPIÓ ${pegado.join(", ")}` : "limpio");
    } catch {
      // sessionStorage bloqueado: no pasa nada, es sólo diagnóstico.
    }
  }, []);

  function marcarSalida(metodo: string) {
    sessionStorage.setItem(
      LAUNCH_KEY,
      JSON.stringify({ metodo, t: Date.now() }),
    );
  }

  // ---- Los cuatro caminos a AR ----
  function urlModelo() {
    return `${window.location.origin}${MODEL}`;
  }

  function sceneViewerIntent(modo: "ar_preferred" | "ar_only") {
    const etiqueta = `Scene Viewer intent (${modo})`;
    marcarSalida(etiqueta);
    anota(`Lanzando ${etiqueta}…`);
    const fallback = window.location.href;
    window.location.href =
      `intent://arvr.google.com/scene-viewer/1.0?file=${encodeURIComponent(urlModelo())}` +
      `&mode=${modo}&title=${encodeURIComponent("Prueba AR")}` +
      `#Intent;scheme=https;package=com.google.android.googlequicksearchbox;` +
      `action=android.intent.action.VIEW;` +
      `S.browser_fallback_url=${encodeURIComponent(fallback)};end;`;
  }

  function sceneViewerHttps() {
    const etiqueta = "Scene Viewer https (sin intent)";
    marcarSalida(etiqueta);
    anota(`Lanzando ${etiqueta}…`);
    window.location.href =
      `https://arvr.google.com/scene-viewer/1.0?file=${encodeURIComponent(urlModelo())}` +
      `&mode=ar_only&title=${encodeURIComponent("Prueba AR")}`;
  }

  async function webxr() {
    anota("Probando WebXR vía model-viewer…");
    if (!mvReady) {
      await ensureModelViewer();
      setMvReady(true);
      anota("model-viewer cargado. Esperá a que aparezca el modelo y repetí.");
      return;
    }
    const mv = mvRef.current;
    if (!mv) return anota("ERROR: el visor no está montado.");
    if (!mv.loaded) return anota("El modelo aún no terminó de cargar. Repetí.");

    // model-viewer decide el modo de AR de forma ASÍNCRONA: recién nada más
    // cargar, canActivateAR todavía puede ser false aunque el móvil sí pueda.
    // Le damos hasta 3 segundos antes de darlo por perdido.
    let intentos = 0;
    while (!mv.canActivateAR && intentos < 30) {
      await new Promise((r) => setTimeout(r, 100));
      intentos++;
    }
    anota(`canActivateAR = ${mv.canActivateAR} (tras ${intentos * 100} ms)`);
    if (!mv.canActivateAR)
      return anota("ERROR: model-viewer dice que no puede activar AR aquí.");
    try {
      await mv.activateAR();
      anota("activateAR() aceptado (debería abrirse la cámara).");
    } catch (e) {
      anota(`ERROR en activateAR(): ${(e as Error).message}`);
    }
  }

  // ---- Informe copiable ----
  function informe() {
    if (!info) return "";
    return [
      "=== DIAGNÓSTICO AR — Carta AR ===",
      `Fecha: ${new Date().toISOString()}`,
      `Navegador: ${info.navegador}`,
      `Android: ${info.android ?? "no es Android"}`,
      `Chrome: ${info.chrome ?? "—"}`,
      `Navegador interno de app: ${info.esNavegadorInterno ? "SÍ (bloquea AR)" : "no"}`,
      `Dispositivo: ${info.esEscritorio ? "COMPUTADORA (este informe no sirve, repetir en el móvil)" : "móvil"}`,
      `HTTPS seguro: ${info.seguro ? "sí" : "NO"}`,
      `API WebXR presente: ${info.xrApi ? "sí" : "NO"}`,
      `immersive-ar soportado: ${info.xrAr === null ? "comprobando" : info.xrAr ? "SÍ" : "NO"}`,
      rebote
        ? `Último intento: ${rebote.metodo} → volvió en ${rebote.ms} ms ${rebote.ms < REBOTE_MS ? "(REBOTÓ, no se abrió)" : "(parece que sí se abrió)"}`
        : "Último intento: ninguno",
      `Al salir de la AR: ${cierreAR ?? "todavía no se salió de ninguna sesión"}`,
      "--- registro ---",
      ...log,
      "--- user agent ---",
      info.ua,
    ].join("\n");
  }

  async function copiar() {
    const texto = informe();
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = texto;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  // ---- Veredicto ----
  const veredicto = (() => {
    if (!info) return null;
    if (info.esNavegadorInterno)
      return {
        tono: "mal" as const,
        texto:
          "Estás en el navegador interno de una app (WhatsApp, Instagram…). Ahí la AR NUNCA funciona. Tocá los tres puntos → «Abrir en Chrome».",
      };
    if (!info.seguro)
      return {
        tono: "mal" as const,
        texto: "La página no está en HTTPS seguro. La AR exige HTTPS.",
      };
    if (!info.android)
      return {
        tono: "mal" as const,
        texto: info.esEscritorio
          ? "Estás en una computadora. Acá NO se puede diagnosticar nada: no hay cámara AR, no hay ARCore y los botones de abajo no van a funcionar. Escaneá el QR y repetí todo en el teléfono."
          : "No estás en Android. La cámara AR hoy sólo abre en Android (falta el .usdz para iPhone). El 3D sí se ve.",
      };
    if (info.xrAr === null)
      return { tono: "aviso" as const, texto: "Comprobando soporte de AR…" };
    if (!info.xrAr)
      return {
        tono: "mal" as const,
        texto:
          "Tu móvil dice que NO soporta AR inmersiva. Casi siempre es que falta «Servicios de Google Play para RA» (ARCore) o que el modelo no está en la lista de compatibles. Probá el botón 5.",
      };
    return {
      tono: "bien" as const,
      texto:
        "Tu móvil soporta AR. Si aun así no se abre la cámara, probá los botones de abajo en orden y mirá el resultado.",
    };
  })();

  return (
    <main className="mx-auto min-h-dvh max-w-xl px-4 py-8">
      <header className="mb-6">
        <p className="eyebrow text-primary">Herramienta interna</p>
        <h1 className="font-heading text-3xl font-semibold">Diagnóstico AR</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Abrí esta página <b>en el móvil</b> con el que querés enseñar la
          demo, tocá los botones de prueba y copiame el informe.
        </p>
      </header>

      {veredicto && (
        <div
          className={[
            "rounded-2xl border p-4 text-sm leading-relaxed",
            veredicto.tono === "bien"
              ? "border-gold/40 bg-gold/10 text-foreground"
              : veredicto.tono === "aviso"
                ? "border-border bg-card"
                : "border-destructive/40 bg-destructive/10 text-destructive",
          ].join(" ")}
        >
          <b>Veredicto:</b> {veredicto.texto}
        </div>
      )}

      {info?.esEscritorio && (
        <div className="mt-3 flex items-center gap-4 rounded-2xl border border-gold/40 bg-gold/10 p-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/qr-diag.png"
            alt="QR de esta misma página"
            width={112}
            height={112}
            className="size-28 shrink-0 rounded-xl bg-white p-1.5"
          />
          <div className="text-sm leading-relaxed">
            <p className="font-heading text-lg font-semibold">
              Escaneá esto con el teléfono
            </p>
            <p className="mt-1 text-muted-foreground">
              Es esta misma página. Abrila con la cámara de tu Android,{" "}
              <b className="text-foreground">en Chrome</b>, y hacé ahí las
              pruebas. Desde la computadora no se puede saber nada.
            </p>
          </div>
        </div>
      )}

      {rebote && (
        <div className="mt-3 rounded-2xl border border-border bg-card p-4 text-sm leading-relaxed">
          <b>Último intento:</b> {rebote.metodo} — volviste en{" "}
          <b className="tabular">{rebote.ms} ms</b>.{" "}
          {rebote.ms < REBOTE_MS ? (
            <span className="text-destructive">
              Eso es un rebote: la app de AR no llegó a abrirse.
            </span>
          ) : (
            <span className="text-gold">
              Tardaste lo suficiente: algo se abrió. ¿Viste la cámara?
            </span>
          )}
        </div>
      )}

      {/* ---- Qué detecta ---- */}
      <section className="mt-6">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Qué detecta tu móvil
        </h2>
        <div className="overflow-hidden rounded-2xl border border-border bg-card">
          <Fila k="Navegador" v={info?.navegador} />
          <Fila k="Versión de Android" v={info?.android ?? "no es Android"} />
          <Fila k="Versión de Chrome" v={info?.chrome ?? "—"} />
          <Fila
            k="Navegador interno de app"
            v={info ? (info.esNavegadorInterno ? "Sí" : "No") : undefined}
            mal={info?.esNavegadorInterno}
          />
          <Fila
            k="HTTPS seguro"
            v={info ? (info.seguro ? "Sí" : "No") : undefined}
            mal={info ? !info.seguro : false}
          />
          <Fila
            k="API WebXR"
            v={info ? (info.xrApi ? "Presente" : "Ausente") : undefined}
            mal={info ? !info.xrApi : false}
          />
          <Fila
            k="AR inmersiva (immersive-ar)"
            v={
              info
                ? info.xrAr === null
                  ? "comprobando…"
                  : info.xrAr
                    ? "Soportada"
                    : "NO soportada"
                : undefined
            }
            mal={info ? info.xrAr === false : false}
            ultima
          />
        </div>
      </section>

      {/* ---- Pruebas ---- */}
      <section className="mt-6">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Pruebas · tocá una por una
        </h2>
        <div className="grid gap-2">
          <Prueba
            n={1}
            titulo="Scene Viewer (ar_preferred)"
            desc="Es exactamente lo que hace hoy «Ver en mi mesa». Si no soporta AR, abre un visor 3D."
            onClick={() => sceneViewerIntent("ar_preferred")}
          />
          <Prueba
            n={2}
            titulo="Scene Viewer (ar_only)"
            desc="Fuerza la cámara. Si vuelve solo a esta página, es que la AR está descartada por el sistema."
            onClick={() => sceneViewerIntent("ar_only")}
          />
          <Prueba
            n={3}
            titulo="Scene Viewer por enlace https"
            desc="Sin intent://. Útil si tu navegador bloquea los intents."
            onClick={sceneViewerHttps}
          />
          <Prueba
            n={4}
            titulo="WebXR dentro del navegador"
            desc="Camino alternativo: la cámara se abre dentro de Chrome, no en otra app."
            onClick={webxr}
          />
          <a
            href="market://details?id=com.google.ar.core"
            className="block rounded-2xl border border-border bg-card p-4 transition-colors active:bg-muted"
          >
            <div className="flex items-baseline gap-2">
              <span className="tabular text-sm font-bold text-primary">5</span>
              <span className="font-semibold">
                Instalar / abrir ARCore en Play Store
              </span>
            </div>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              «Servicios de Google Play para RA». Si la ficha no existe, tu
              móvil no está en la lista de compatibles.
            </p>
          </a>
        </div>
      </section>

      {/* Visor sólo para la prueba 4 */}
      {mvReady && (
        <div className="mt-4 overflow-hidden rounded-2xl border border-border">
          <model-viewer
            ref={mvRef}
            src={MODEL}
            alt="Modelo de prueba"
            camera-controls=""
            touch-action="pan-y"
            ar=""
            ar-modes="webxr scene-viewer quick-look"
            ar-placement="floor"
            ar-scale="fixed"
            style={{
              width: "100%",
              height: "240px",
              background: "radial-gradient(circle at 50% 35%, #241d16, #120e0a)",
            }}
            onLoad={() => anota("Modelo 3D cargado correctamente.")}
          />
        </div>
      )}

      {/* ---- Registro ---- */}
      {log.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Registro
          </h2>
          <ul className="space-y-1 rounded-2xl border border-border bg-card p-4 font-mono text-[12px] leading-relaxed">
            {log.map((l, i) => (
              <li key={i} className="text-muted-foreground">
                {l}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ---- Informe ---- */}
      <section className="mt-6">
        <button
          onClick={copiar}
          className="w-full rounded-2xl bg-primary px-4 py-3.5 font-semibold text-primary-foreground transition-colors active:bg-primary/80"
        >
          {copiado ? "✓ Copiado — pegámelo en el chat" : "Copiar informe"}
        </button>
        <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-words rounded-2xl border border-border bg-card p-4 font-mono text-[11px] leading-relaxed text-muted-foreground">
          {info ? informe() : "Cargando…"}
        </pre>
      </section>

      <p className="mt-8 text-center text-sm">
        <Link href="/" className="text-primary underline-offset-4 hover:underline">
          ← Volver a la carta
        </Link>
      </p>
    </main>
  );
}

function Fila({
  k,
  v,
  mal,
  ultima,
}: {
  k: string;
  v?: string | null;
  mal?: boolean;
  ultima?: boolean;
}) {
  return (
    <div
      className={[
        "flex items-center justify-between gap-3 px-4 py-3 text-sm",
        ultima ? "" : "border-b border-border",
      ].join(" ")}
    >
      <span className="text-muted-foreground">{k}</span>
      <span
        className={[
          "text-right font-medium",
          mal ? "text-destructive" : "text-foreground",
        ].join(" ")}
      >
        {v ?? "…"}
      </span>
    </div>
  );
}

function Prueba({
  n,
  titulo,
  desc,
  onClick,
}: {
  n: number;
  titulo: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full rounded-2xl border border-border bg-card p-4 text-left transition-colors active:bg-muted"
    >
      <div className="flex items-baseline gap-2">
        <span className="tabular text-sm font-bold text-primary">{n}</span>
        <span className="font-semibold">{titulo}</span>
      </div>
      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
        {desc}
      </p>
    </button>
  );
}

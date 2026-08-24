// ============================================================================
// AR de colocación FIJA e INSTANTÁNEA.
//
// Por qué existe este archivo en vez de usar model-viewer:
// model-viewer (y Scene Viewer) esperan a que ARCore detecte un plano antes de
// enseñar nada, y después dejan girar, mover y escalar el objeto. Sobre una mesa
// eso falla constantemente: el detector se queda buscando y, cuando engancha,
// suele quedarse con el piso.
//
// Acá hacemos lo contrario: en cuanto arranca la sesión colocamos el plato a una
// distancia fija sobre el rayo de la cámara (o sea, justo donde estás apuntando),
// lo anclamos al mundo y lo dejamos quieto. Sin detección de planos, sin espera y
// sin gestos. Tamaño real siempre: los .glb ya vienen escalados en metros.
// ============================================================================

import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";

/** A qué distancia de la cámara aparece el plato, en metros. */
const DISTANCIA = 0.45;

/**
 * Entorno de iluminación baratísimo: un degradado cielo→suelo de 16×8 px.
 * Da reflejos creíbles a los materiales PBR sin el coste de RoomEnvironment,
 * que renderiza una escena entera con convoluciones justo al abrir la cámara
 * — un tirón de cientos de milisegundos en un móvil modesto.
 */
function entornoBarato(renderer: THREE.WebGLRenderer): THREE.Texture {
  const an = 16;
  const al = 8;
  const px = new Uint8Array(an * al * 4);
  for (let y = 0; y < al; y++) {
    const t = y / (al - 1); // 0 arriba (cielo), 1 abajo (suelo)
    const c = [
      Math.round(255 - 90 * t),
      Math.round(250 - 95 * t),
      Math.round(245 - 95 * t),
    ];
    for (let x = 0; x < an; x++) {
      const i = (y * an + x) * 4;
      px[i] = c[0];
      px[i + 1] = c[1];
      px[i + 2] = c[2];
      px[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(px, an, al, THREE.RGBAFormat);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.needsUpdate = true;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const objetivo = pmrem.fromEquirectangular(tex);
  pmrem.dispose();
  tex.dispose();
  return objetivo.texture;
}

export type OpcionesAR = {
  modelo: string;
  nombre: string;
  medidas?: string;
};

// ---------------------------------------------------------------------------
// Carga de modelos (con caché, para que la AR arranque instantánea)
// ---------------------------------------------------------------------------

let cargador: GLTFLoader | null = null;
const cache = new Map<string, Promise<THREE.Group>>();

function obtenerCargador(): GLTFLoader {
  if (!cargador) {
    const draco = new DRACOLoader();
    // Los .glb están comprimidos con Draco; el decodificador vive en /public.
    draco.setDecoderPath("/draco/");
    cargador = new GLTFLoader().setDRACOLoader(draco);
  }
  return cargador;
}

/** Descarga y descomprime el modelo. Llamalo al abrir la ficha del plato. */
export function precargarModelo(url: string): Promise<THREE.Group> {
  let p = cache.get(url);
  if (!p) {
    p = obtenerCargador()
      .loadAsync(url)
      .then((gltf) => gltf.scene);
    cache.set(url, p);
  }
  return p;
}

export async function soportaARFija(): Promise<boolean> {
  const xr = (navigator as unknown as { xr?: XRSystem }).xr;
  if (!xr?.isSessionSupported) return false;
  try {
    return await xr.isSessionSupported("immersive-ar");
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Interfaz que se ve por encima de la cámara (dom-overlay)
// ---------------------------------------------------------------------------

function crearOverlay(op: OpcionesAR) {
  const raiz = document.createElement("div");
  raiz.style.cssText =
    "position:fixed;inset:0;font-family:system-ui,sans-serif;color:#fff;" +
    "pointer-events:none;z-index:2147483647";

  raiz.innerHTML = `
    <div style="position:absolute;top:0;left:0;right:0;padding:16px;
                background:linear-gradient(#000000aa,transparent);
                display:flex;justify-content:space-between;align-items:flex-start;gap:12px">
      <div>
        <div data-ar="nombre" style="font-size:17px;font-weight:700;text-shadow:0 1px 3px #000"></div>
        ${op.medidas ? `<div data-ar="medidas" style="font-size:13px;opacity:.85;margin-top:2px;text-shadow:0 1px 3px #000"></div>` : ""}
      </div>
      <button data-ar="salir" style="pointer-events:auto;border:0;border-radius:999px;
              background:#00000099;color:#fff;font-size:14px;font-weight:600;
              padding:9px 16px;backdrop-filter:blur(6px)">Salir</button>
    </div>

    <div data-ar="aviso" style="position:absolute;left:50%;bottom:104px;transform:translateX(-50%);
            background:#000000aa;border-radius:999px;padding:9px 18px;font-size:13.5px;
            white-space:nowrap;backdrop-filter:blur(6px)">Colocando el plato…</div>

    <div style="position:absolute;bottom:0;left:0;right:0;padding:20px;display:flex;justify-content:center">
      <button data-ar="recolocar" style="pointer-events:auto;border:0;border-radius:999px;
              background:#e5432e;color:#fff;font-size:15px;font-weight:700;
              padding:14px 28px;box-shadow:0 6px 20px #e5432e66">Poner acá</button>
    </div>
  `;
  // El nombre del plato es editable desde /admin, así que entra por textContent
  // y no interpolado en el innerHTML de arriba.
  const elNombre = raiz.querySelector<HTMLElement>('[data-ar="nombre"]');
  if (elNombre) elNombre.textContent = op.nombre;
  const elMedidas = raiz.querySelector<HTMLElement>('[data-ar="medidas"]');
  if (elMedidas && op.medidas) elMedidas.textContent = op.medidas;

  document.body.appendChild(raiz);
  return raiz;
}

// ---------------------------------------------------------------------------
// Salir de la AR sin dejar la página muerta
//
// Al cerrar la sesión, tres cosas distintas pueden dejar el documento sin
// reaccionar a ningún toque. Las tres se dan en Android y hay que deshacerlas a
// mano; ninguna se arregla sola:
//
//  1. FULLSCREEN. Chrome implementa `dom-overlay` metiendo el overlay en
//     pantalla completa. Si lo borramos del DOM mientras todavía es
//     `document.fullscreenElement`, la salida de fullscreen queda a medias y el
//     documento se queda con una capa superior fantasma que se traga los toques.
//     Hay que pedir `exitFullscreen()` y ESPERARLO antes de borrar nada.
//
//  2. INERT / SCROLL-LOCK. La ficha del plato es un diálogo modal de Base UI,
//     que marca `inert` todo lo que queda fuera y bloquea el scroll escribiendo
//     estilos en <html> y <body>. Pasar por fullscreen deja ese estado pegado,
//     así que fotografiamos ambos atributos antes de abrir y los restauramos.
//
//  3. CONTEXTOS WEBGL. Android limita cuántos contextos vivos hay a la vez.
//     Cada sesión de AR crea uno; `renderer.dispose()` no siempre lo suelta, y
//     cuando se llega al tope el navegador mata el más viejo — que suele ser el
//     de model-viewer, o sea la propia carta. `forceContextLoss()` sí lo suelta.
// ---------------------------------------------------------------------------

/** Qué había pegado al salir. Se guarda para poder mirarlo desde /diag. */
export type InformeCierre = {
  fullscreenPendiente: boolean;
  estiloHtmlPegado: boolean;
  estiloBodyPegado: boolean;
};

export const CLAVE_INFORME = "ar-ultimo-cierre";

/** Fotografía los estilos en línea de <html> y <body> y devuelve cómo reponerlos. */
function fotografiarDocumento() {
  const nodos: [HTMLElement, string | null][] = [
    [document.documentElement, document.documentElement.getAttribute("style")],
    [document.body, document.body.getAttribute("style")],
  ];
  return {
    /** true si alguno quedó distinto de como estaba antes de la AR. */
    cambiado: () => nodos.map(([el, v]) => el.getAttribute("style") !== v),
    reponer: () => {
      for (const [el, v] of nodos) {
        if (v === null) el.removeAttribute("style");
        else el.setAttribute("style", v);
      }
    },
  };
}

async function salirDeFullscreen(overlay: HTMLElement): Promise<boolean> {
  const actual = document.fullscreenElement;
  if (!actual) return false;
  // Puede ser el overlay, un hijo suyo o un ancestro: en los tres casos el
  // fullscreen es nuestro y hay que cerrarlo antes de borrar el overlay.
  const esNuestro =
    actual === overlay || overlay.contains(actual) || actual.contains(overlay);
  if (!esNuestro) return false;
  try {
    await document.exitFullscreen();
  } catch {
    // Chrome ya estaba saliendo por su cuenta: no es un error.
  }
  return true;
}

// ---------------------------------------------------------------------------
// La sesión
// ---------------------------------------------------------------------------

export async function abrirARFija(op: OpcionesAR): Promise<void> {
  const xr = (navigator as unknown as { xr?: XRSystem }).xr;
  if (!xr) throw new Error("Este navegador no tiene WebXR.");

  // Se fotografía antes de tocar nada: es el estado al que hay que volver.
  const documento = fotografiarDocumento();
  const overlay = crearOverlay(op);

  let sesion: XRSession;
  try {
    // Se pide PRIMERO, sin esperar a nada más: WebXR exige que la llamada salga
    // del toque del usuario y ese permiso caduca en segundos.
    sesion = await xr.requestSession("immersive-ar", {
      requiredFeatures: ["local"],
      optionalFeatures: ["dom-overlay"],
      domOverlay: { root: overlay },
    });
  } catch (e) {
    overlay.remove();
    throw e;
  }

  const lienzo = document.createElement("canvas");
  lienzo.style.cssText = "position:fixed;inset:0;width:100%;height:100%";
  document.body.appendChild(lienzo);

  const renderer = new THREE.WebGLRenderer({
    canvas: lienzo,
    alpha: true,
    // Sin antialias: en AR la GPU ya está con la imagen de la cámara encima,
    // y el MSAA sobre el framebuffer de WebXR es de lo más caro que hay.
    antialias: false,
    powerPreference: "high-performance",
  });
  // En XR manda el framebuffer de la sesión, no el devicePixelRatio. Bajarlo
  // un pelo quita mucha carga de relleno y casi no se nota en un móvil.
  renderer.xr.setFramebufferScaleFactor(0.85);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local");
  await renderer.xr.setSession(sesion);

  const escena = new THREE.Scene();
  const camara = new THREE.PerspectiveCamera();

  escena.environment = entornoBarato(renderer);
  const sol = new THREE.DirectionalLight(0xffffff, 1.8);
  sol.position.set(0.5, 2, 0.8);
  escena.add(sol);

  const aviso = overlay.querySelector<HTMLElement>('[data-ar="aviso"]');
  const grupo = new THREE.Group();
  escena.add(grupo);

  let modelo: THREE.Group | null = null;
  let colocar = true; // se coloca en el primer fotograma útil
  let terminado = false;

  precargarModelo(op.modelo)
    .then((original) => {
      // El .glb puede llegar después de que hayan salido de la AR.
      if (terminado) return;
      modelo = original.clone(true);
      grupo.add(modelo);
    })
    .catch(() => {
      if (aviso) aviso.textContent = "No se pudo cargar el plato";
    });

  // --- Botones ---
  overlay
    .querySelector('[data-ar="salir"]')
    ?.addEventListener("click", () => void sesion.end());
  overlay.querySelector('[data-ar="recolocar"]')?.addEventListener("click", () => {
    colocar = true;
    if (aviso) {
      aviso.textContent = "Colocando el plato…";
      aviso.style.display = "";
    }
  });

  // --- Bucle ---
  const espacio = renderer.xr.getReferenceSpace();
  renderer.setAnimationLoop((_t, frame) => {
    if (colocar && modelo && frame && espacio) {
      const pose = frame.getViewerPose(espacio);
      if (pose) {
        const { position: pos, orientation: rot } = pose.transform;
        const origen = new THREE.Vector3(pos.x, pos.y, pos.z);
        const giro = new THREE.Quaternion(rot.x, rot.y, rot.z, rot.w);

        // Justo donde apunta el teléfono, a DISTANCIA metros.
        const destino = origen
          .clone()
          .add(new THREE.Vector3(0, 0, -1).applyQuaternion(giro).multiplyScalar(DISTANCIA));

        grupo.position.copy(destino);
        // De pie y mirando a quien lo está viendo (giro sólo sobre el eje Y).
        grupo.rotation.set(
          0,
          Math.atan2(origen.x - destino.x, origen.z - destino.z),
          0,
        );

        colocar = false;
        if (aviso) aviso.style.display = "none";
      }
    }
    renderer.render(escena, camara);
  });

  // --- Limpieza ---
  // Ver el bloque de comentarios de más arriba: el orden importa. Primero se
  // para el bucle y se suelta la GPU, después se sale de fullscreen ESPERÁNDOLO,
  // y sólo entonces se borran los nodos y se reponen los estilos.
  await new Promise<void>((resolver) => {
    sesion.addEventListener("end", () => {
      if (terminado) return; // "Salir" y el botón atrás pueden llegar los dos
      terminado = true;

      renderer.setAnimationLoop(null);
      grupo.clear(); // el modelo es un clon: la geometría original sigue en caché
      escena.environment?.dispose();
      renderer.dispose();
      // dispose() no siempre libera el contexto en Android, y cada sesión abre
      // uno nuevo. Al llegar al tope el navegador mata el más viejo, que es el
      // de model-viewer: la carta se queda en negro y sin responder.
      renderer.forceContextLoss();

      void salirDeFullscreen(overlay).then((fullscreenPendiente) => {
        lienzo.remove();
        overlay.remove();

        const [estiloHtmlPegado, estiloBodyPegado] = documento.cambiado();
        documento.reponer();

        // Para poder mirar desde /diag qué había quedado pegado.
        try {
          const informe: InformeCierre = {
            fullscreenPendiente,
            estiloHtmlPegado,
            estiloBodyPegado,
          };
          sessionStorage.setItem(CLAVE_INFORME, JSON.stringify(informe));
        } catch {
          // Modo incógnito con almacenamiento bloqueado: da igual.
        }

        resolver();
      });
    });
  });
}

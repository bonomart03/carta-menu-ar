// Carga perezosa del web component <model-viewer> (solo en cliente, una vez).
let promise: Promise<unknown> | null = null;

export function ensureModelViewer(): Promise<unknown> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (!promise) promise = import("@google/model-viewer");
  return promise;
}

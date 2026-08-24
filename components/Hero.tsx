const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

export function Hero({ nombre, claim }: { nombre: string; claim: string }) {
  return (
    <section className="relative overflow-hidden">
      {/* textura de grano sutil */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-soft-light"
        style={{ backgroundImage: GRAIN }}
      />
      <div className="relative mx-auto max-w-3xl px-6 pb-11 pt-14 text-center sm:pt-20">
        <p className="eyebrow text-primary">Carta · Realidad aumentada</p>

        <h1 className="mx-auto mt-5 max-w-[14ch] text-balance font-heading text-[clamp(40px,12vw,76px)] font-semibold leading-[0.95] tracking-[-0.025em]">
          {nombre}
        </h1>

        <p className="mx-auto mt-5 max-w-md font-heading text-lg italic leading-relaxed text-muted-foreground">
          {claim}
        </p>

        <div className="rule-ornament mt-8" aria-hidden>
          <span className="text-[9px]">◆</span>
        </div>
      </div>
    </section>
  );
}

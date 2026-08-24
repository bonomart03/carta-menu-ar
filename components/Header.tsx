export function Header({
  nombre,
  claim,
}: {
  nombre: string;
  claim: string;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center gap-3.5 px-5 py-4">
        <span
          aria-hidden
          className="size-11 shrink-0 rounded-full bg-[radial-gradient(circle_at_30%_30%,#ffcf6b,#e8843a)] shadow-[0_0_24px_rgba(232,132,58,0.45)]"
        />
        <div className="min-w-0">
          <h1 className="font-heading text-[22px] font-semibold leading-tight tracking-tight">
            {nombre}
          </h1>
          <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
            {claim}
          </p>
        </div>
      </div>
    </header>
  );
}

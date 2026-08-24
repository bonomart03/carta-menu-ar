// Formato de precio en pesos argentinos con separador de miles.
// Ej: 15000 -> "$ 15.000"
const ars = new Intl.NumberFormat("es-AR", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatPrecio(valor: number): string {
  return `$ ${ars.format(valor)}`;
}

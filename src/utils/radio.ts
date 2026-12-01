// Cómo se guarda el radio de búsqueda en user_metadata de Supabase.
// OJO: Supabase Auth BORRA las claves de user_metadata cuyo valor es null,
// así que "Todos / Sin límite" no puede guardarse como null: se guarda como 0.
// Sin imports a propósito: scripts/verificar-distancia.mjs lo ejecuta con node.

/** Valor de radio_km en la cuenta que significa "Todos" */
export const RADIO_TODOS_META = 0;

/** radio_km de user_metadata → radio de la app (null = Todos) */
export function radioDesdeMeta(valor: unknown, porDefecto: number): number | null {
  if (valor === null || valor === RADIO_TODOS_META) return null;
  if (typeof valor === 'number' && Number.isFinite(valor) && valor > 0) return valor;
  return porDefecto;
}

/** Radio de la app → valor para guardar en radio_km */
export function radioParaMeta(radioKm: number | null): number {
  return radioKm ?? RADIO_TODOS_META;
}

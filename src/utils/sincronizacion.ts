// Diagnóstico de la copia de nombre/ubicación a los objetos del usuario.
// Sin imports a propósito: scripts/verificar-distancia.mjs lo ejecuta con node.

export type ProblemaSincronizacion = 'politica' | 'columnas' | 'error';

/** Códigos de "columna inexistente" (Postgres y caché de esquema de PostgREST) */
const CODIGOS_COLUMNA = ['42703', 'PGRST204'];
/** Permiso denegado por RLS */
const CODIGO_PERMISO = '42501';

/**
 * Decide si la actualización de los objetos del usuario funcionó.
 * Ojo: si falta la política UPDATE, PostgREST NO devuelve error; simplemente
 * actualiza 0 filas. Por eso se compara con cuántos objetos tiene el usuario.
 * @returns null si todo bien; si no, el motivo para avisarle al usuario
 */
export function diagnosticarSincronizacion(
  codigoError: string | undefined,
  filasActualizadas: number,
  totalObjetos: number,
): ProblemaSincronizacion | null {
  if (codigoError) {
    if (CODIGOS_COLUMNA.includes(codigoError)) return 'columnas';
    if (codigoError === CODIGO_PERMISO) return 'politica';
    return 'error';
  }
  return filasActualizadas < totalObjetos ? 'politica' : null;
}

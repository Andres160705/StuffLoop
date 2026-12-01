export type Coordenadas = { latitud: number; longitud: number };

/** Datos del usuario que usa la UI, derivados de user_metadata de Supabase Auth */
export interface PerfilUsuario {
  nombre: string;
  /** Zona o barrio que se muestra bajo el nombre (ej. "Montebello, Cali") */
  zona: string;
  coordenadas: Coordenadas | null;
  /** Radio de búsqueda en km; null = "Todos" (sin límite) */
  radioKm: number | null;
  avatarUrl: string | null;
  email: string;
}

export const RADIO_POR_DEFECTO = 5;
export const RADIO_MIN = 1;
export const RADIO_MAX = 50;

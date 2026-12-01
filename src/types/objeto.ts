export type TipoPublicacion = 'prestamo' | 'intercambio' | 'ambos';
export type EstadoObjeto = 'disponible' | 'prestado' | 'intercambiado';

export interface Objeto {
  id: string;
  titulo: string;
  descripcion: string;
  categoria: string;
  tipo: TipoPublicacion;
  estado: EstadoObjeto;
  imagenUrl: string;
  condiciones: string;
  usuarioId: string;
  usuarioNombre: string;
  /** Barrio/ciudad del dueño ("Montebello, Cali"); nunca la dirección exacta */
  zona?: string | null;
  /** Copia de la ubicación del dueño redondeada a ~100 m (null en objetos viejos) */
  latitud?: number | null;
  longitud?: number | null;
  distanciaKm?: number;
  diasMaxPrestamo?: number | null;
  creadoEn?: string;
  created_at?: string;
}
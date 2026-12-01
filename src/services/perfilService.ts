import { supabase } from '@/supabase';
import { perfilDesdeUsuario } from '@/hooks/use-usuario';
import { Coordenadas } from '@/types/usuario';
import { radioParaMeta } from '@/utils/radio';
import { redondearCoordenadas } from '@/utils/distancia';
import { diagnosticarSincronizacion, ProblemaSincronizacion } from '@/utils/sincronizacion';

export interface CambiosPerfil {
  nombre: string;
  zona: string;
  coordenadas: Coordenadas | null;
  radioKm: number | null;
}

const mismasCoordenadas = (a: Coordenadas | null, b: Coordenadas | null) =>
  a?.latitud === b?.latitud && a?.longitud === b?.longitud;

export const perfilService = {
  /** Guarda solo el radio de búsqueda (UPDATE en user_metadata). null = Todos */
  async guardarRadio(radioKm: number | null): Promise<void> {
    const { error } = await supabase.auth.updateUser({ data: { radio_km: radioParaMeta(radioKm) } });
    if (error) throw error;
  },

  /**
   * Guarda nombre, zona, ubicación y radio en la cuenta. Si cambiaron el
   * nombre, la zona o las coordenadas, también los copia a los objetos ya publicados
   * del usuario (necesita la política UPDATE de docs/supabase/…sql). Si esa
   * segunda parte falla, el perfil queda guardado igual.
   */
  async guardarPerfil(
    cambios: CambiosPerfil,
  ): Promise<{ objetosActualizados: boolean; problema: ProblemaSincronizacion | null }> {
    const { data: { session } } = await supabase.auth.getSession();
    const antes = perfilDesdeUsuario(session?.user ?? null);

    const { data, error } = await supabase.auth.updateUser({
      data: {
        nombre: cambios.nombre.trim(),
        zona_barrio: cambios.zona.trim(),
        latitud: cambios.coordenadas?.latitud ?? null,
        longitud: cambios.coordenadas?.longitud ?? null,
        radio_km: radioParaMeta(cambios.radioKm),
      },
    });
    if (error) throw error;

    const usuarioId = data.user?.id;
    const nombreNuevo = cambios.nombre.trim();
    // Un nombre vacío nunca se copia a los objetos (quedarían sin dueño visible)
    const cambioNombre = !!nombreNuevo && antes?.nombre !== nombreNuevo;
    const cambioUbicacion = !mismasCoordenadas(antes?.coordenadas ?? null, cambios.coordenadas);
    const zonaNueva = cambios.zona.trim();
    const cambioZona = (antes?.zona ?? '') !== zonaNueva;
    if (!usuarioId || (!cambioNombre && !cambioUbicacion && !cambioZona)) {
      return { objetosActualizados: true, problema: null };
    }

    const columnas: Record<string, string | number | null> = {};
    if (cambioNombre) columnas.nombre = nombreNuevo;
    if (cambioZona) columnas.zona = zonaNueva || null;
    if (cambioUbicacion) {
      // Los objetos son públicos: llevan la ubicación redondeada a ~100 m
      const publica = cambios.coordenadas ? redondearCoordenadas(cambios.coordenadas) : null;
      columnas.latitud = publica?.latitud ?? null;
      columnas.longitud = publica?.longitud ?? null;
    }

    // .select() devuelve las filas que REALMENTE se actualizaron: sin política
    // UPDATE no hay error, solo 0 filas, así que se compara con el total
    const { data: actualizadas, error: errorObjetos } = await supabase
      .from('objetos')
      .update(columnas)
      .eq('id_usuario_propietario', usuarioId)
      .select('id');

    let total = 0;
    if (!errorObjetos) {
      const { count } = await supabase
        .from('objetos')
        .select('id', { count: 'exact', head: true })
        .eq('id_usuario_propietario', usuarioId);
      total = count ?? 0;
    }

    const problema = diagnosticarSincronizacion(errorObjetos?.code, actualizadas?.length ?? 0, total);
    if (problema) {
      console.error('No se pudieron actualizar los objetos del usuario:', problema, errorObjetos);
    }
    return { objetosActualizados: problema === null, problema };
  },
};

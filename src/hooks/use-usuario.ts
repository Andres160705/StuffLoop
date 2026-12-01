import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/supabase';
import { PerfilUsuario, RADIO_POR_DEFECTO } from '@/types/usuario';
import { radioDesdeMeta } from '@/utils/radio';

const esNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Traduce user_metadata (registro con email o Google) a los datos que usa la UI */
export function perfilDesdeUsuario(user: User | null): PerfilUsuario | null {
  if (!user) return null;
  const meta = user.user_metadata ?? {};

  const radioKm = radioDesdeMeta(meta.radio_km, RADIO_POR_DEFECTO);

  return {
    nombre: meta.nombre || meta.full_name || '',
    zona: meta.zona_barrio || '',
    coordenadas:
      esNumero(meta.latitud) && esNumero(meta.longitud)
        ? { latitud: meta.latitud, longitud: meta.longitud }
        : null,
    radioKm,
    avatarUrl: meta.avatar_url ?? null,
    email: user.email ?? '',
  };
}

/**
 * Usuario de la sesión actual y su perfil. Lee la sesión guardada (sin ir a
 * la red) y se actualiza solo con onAuthStateChange — incluido USER_UPDATED,
 * así que al guardar el perfil el header y el catálogo cambian al instante.
 */
export function useUsuario() {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let activo = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!activo) return;
      setUsuario(data.session?.user ?? null);
      setCargando(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_evento, session) => {
      setUsuario(session?.user ?? null);
      setCargando(false);
    });

    return () => {
      activo = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  return { usuario, perfil: perfilDesdeUsuario(usuario), cargando };
}

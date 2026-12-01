// Cálculos de distancia para filtrar el catálogo por radio.
// Sin imports a propósito: scripts/verificar-distancia.mjs lo ejecuta con node.

export interface Punto {
  latitud: number;
  longitud: number;
}

export interface Caja {
  latMin: number;
  latMax: number;
  lngMin: number;
  lngMax: number;
}

const RADIO_TIERRA_KM = 6371;
const KM_POR_GRADO_LAT = 111.32;

const aRadianes = (grados: number) => (grados * Math.PI) / 180;

/** Distancia en línea recta (haversine) entre dos puntos, en km */
export function distanciaKm(a: Punto, b: Punto): number {
  const dLat = aRadianes(b.latitud - a.latitud);
  const dLng = aRadianes(b.longitud - a.longitud);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRadianes(a.latitud)) * Math.cos(aRadianes(b.latitud)) * Math.sin(dLng / 2) ** 2;
  return 2 * RADIO_TIERRA_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/**
 * Rectángulo de latitud/longitud que contiene el círculo de `radioKm`.
 * Sirve para prefiltrar en Supabase (gte/lte) antes de la distancia exacta.
 */
export function cajaAlrededor(centro: Punto, radioKm: number): Caja {
  const dLat = radioKm / KM_POR_GRADO_LAT;
  // Cerca de los polos cos() → 0: se limita para no dividir por casi cero
  const cosLat = Math.max(Math.cos(aRadianes(centro.latitud)), 0.01);
  const dLng = radioKm / (KM_POR_GRADO_LAT * cosLat);
  return {
    latMin: centro.latitud - dLat,
    latMax: centro.latitud + dLat,
    lngMin: centro.longitud - dLng,
    lngMax: centro.longitud + dLng,
  };
}

type ConCoordenadas = { latitud?: number | null; longitud?: number | null };

const tieneCoordenadas = (o: ConCoordenadas): o is { latitud: number; longitud: number } =>
  typeof o.latitud === 'number' && typeof o.longitud === 'number';

/**
 * Agrega `distanciaKm` a cada item respecto a `centro`, descarta los que
 * quedan fuera de `radioKm` (y los sin coordenadas, si hay radio) y ordena
 * del más cercano al más lejano; los sin coordenadas van al final.
 * Sin `centro` devuelve los items tal cual.
 */
export function filtrarPorRadio<T extends ConCoordenadas>(
  items: T[],
  centro: Punto | null,
  radioKm: number | null,
): (T & { distanciaKm?: number })[] {
  if (!centro) return items;

  const conDistancia = items.map((item) =>
    tieneCoordenadas(item) ? { ...item, distanciaKm: distanciaKm(centro, item) } : { ...item },
  ) as (T & { distanciaKm?: number })[];

  const filtrados =
    radioKm == null
      ? conDistancia
      : conDistancia.filter((o) => o.distanciaKm != null && o.distanciaKm <= radioKm);

  return filtrados.sort(
    (a, b) => (a.distanciaKm ?? Number.POSITIVE_INFINITY) - (b.distanciaKm ?? Number.POSITIVE_INFINITY),
  );
}

/**
 * Privacidad: la ubicación que se copia a un objeto (visible para todos) se
 * redondea a 3 decimales (~100 m). Sirve para medir distancia pero no
 * señala la casa exacta del dueño. La precisa solo vive en su cuenta.
 */
export function redondearCoordenadas(p: Punto): Punto {
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return { latitud: r(p.latitud), longitud: r(p.longitud) };
}

/** "a 350 m" (redondeado a 50 m) o "a 1,2 km" */
export function formatearDistancia(km: number): string {
  const metros = Math.round((km * 1000) / 50) * 50;
  if (metros < 1000) return `a ${Math.max(metros, 50)} m`;
  return `a ${km.toFixed(1).replace('.', ',')} km`;
}

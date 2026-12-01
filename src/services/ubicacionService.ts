import * as Location from 'expo-location';
import { Alert, Linking, Platform } from 'react-native';
import { Coordenadas } from '@/types/usuario';

export type ResultadoUbicacion =
  | { ok: true; coordenadas: Coordenadas; zona: string | null }
  | { ok: false; motivo: 'permiso' | 'error'; mensaje: string };

/** "Montebello, Cali" con lo que traiga el geocoder; null si no hay nada útil */
function armarZona(direccion: Location.LocationGeocodedAddress | undefined): string | null {
  if (!direccion) return null;
  const barrio = direccion.district || direccion.subregion || direccion.name || '';
  const ciudad = direccion.city || '';
  if (barrio && ciudad && barrio !== ciudad) return `${barrio}, ${ciudad}`;
  return barrio || ciudad || null;
}

/**
 * Pide el permiso de ubicación (primer plano), toma la posición actual y, en
 * Android/iOS, la traduce a texto de barrio/ciudad. En web no existe
 * reverseGeocodeAsync (SDK 58): la zona vuelve null y se escribe a mano.
 */
export async function obtenerUbicacionActual(): Promise<ResultadoUbicacion> {
  try {
    const permiso = await Location.requestForegroundPermissionsAsync();
    if (!permiso.granted) {
      // Negado "para siempre" (iOS tras el primer No, Android con "no volver a
      // preguntar"): el sistema ya no muestra el diálogo, solo queda Ajustes
      if (!permiso.canAskAgain && Platform.OS !== 'web') {
        Alert.alert(
          'Ubicación desactivada',
          'Para ver objetos cerca de ti, permite el acceso a la ubicación de StuffLoop en los ajustes del teléfono.',
          [
            { text: 'Ahora no', style: 'cancel' },
            { text: 'Abrir ajustes', onPress: () => Linking.openSettings() },
          ],
        );
      }
      return { ok: false, motivo: 'permiso', mensaje: 'Sin permiso de ubicación' };
    }

    const posicion = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const coordenadas: Coordenadas = {
      latitud: posicion.coords.latitude,
      longitud: posicion.coords.longitude,
    };

    let zona: string | null = null;
    if (Platform.OS !== 'web') {
      try {
        const direcciones = await Location.reverseGeocodeAsync({
          latitude: coordenadas.latitud,
          longitude: coordenadas.longitud,
        });
        zona = armarZona(direcciones[0]);
      } catch (error) {
        // Sin texto de zona no se pierde la ubicación: el usuario la escribe
        console.warn('No se pudo traducir la ubicación a barrio/ciudad:', error);
      }
    }

    return { ok: true, coordenadas, zona };
  } catch (error) {
    const mensaje = (error as Error)?.message || 'No se pudo obtener tu ubicación';
    return { ok: false, motivo: 'error', mensaje };
  }
}

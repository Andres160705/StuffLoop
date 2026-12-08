import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors } from '../constants/colors';
import { Presionado, Radio, Sombra } from '../constants/diseno';
import { Fonts } from '../constants/fonts';
import { useUsuario } from '../hooks/use-usuario';
import { objetosService } from '../services/objetosService';
import { Objeto } from '../types/objeto';
import { formatearDistancia } from '../utils/distancia';
import { InsigniaTipo } from './InsigniaTipo';
import { ObjetoImagen } from './ObjetoImagen';
import { Boton } from './ui/Boton';

interface TarjetaObjetoProps {
  objeto: Objeto;
  altoImagen: number;
  onEliminado?: (id: string) => void;
}

export function TarjetaObjeto({ objeto, altoImagen, onEliminado }: TarjetaObjetoProps) {
  const router = useRouter();
  const { usuario } = useUsuario();
  const [eliminando, setEliminando] = useState(false);

  const esMio = Boolean(usuario?.id && usuario.id === objeto.usuarioId);
  const abrirDetalle = () => router.push(`/catalogo/${objeto.id}`);
  const esPrestamo = objeto.tipo !== 'intercambio';
  const inicial = (objeto.usuarioNombre || 'V').charAt(0).toUpperCase();

  const barrio = objeto.zona?.split(',')[0].trim();
  const ubicacion = [
    barrio || null,
    objeto.distanciaKm != null ? formatearDistancia(objeto.distanciaKm) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const manejarEditar = () => {
    router.push(`/catalogo/${objeto.id}?editar=1`);
  };

  const confirmarEliminacion = () => {
    Alert.alert(
      'Eliminar publicación',
      `¿Seguro que deseas eliminar "${objeto.titulo}"? Esta acción no se puede deshacer.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              setEliminando(true);
              await objetosService.eliminarObjeto(objeto.id);
              onEliminado?.(objeto.id);
            } catch {
              Alert.alert('Error', 'No se pudo eliminar la publicación. Intenta de nuevo.');
            } finally {
              setEliminando(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.card}>
      {/* Foto + título: toda la zona superior abre el detalle */}
      <Pressable
        onPress={abrirDetalle}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${objeto.titulo}`}
        style={({ pressed }) => pressed && Presionado}
      >
        <View>
          <ObjetoImagen uri={objeto.imagenUrl} style={[styles.imagen, { height: altoImagen }]} />
          <View style={styles.insignias}>
            <InsigniaTipo tipo={objeto.tipo} />
          </View>
        </View>
        <Text style={styles.categoria}>{objeto.categoria}</Text>
        <Text style={styles.titulo} numberOfLines={2}>
          {objeto.titulo}
        </Text>
      </Pressable>

      <View style={styles.duenoCaja}>
        <View style={styles.avatar}>
          <Text style={styles.avatarTexto}>{inicial}</Text>
        </View>
        <View style={styles.duenoTextos}>
          <Text style={styles.duenoNombre} numberOfLines={1}>
            {objeto.usuarioNombre}
          </Text>
          {!!ubicacion && (
            <View style={styles.ubicacionFila}>
              <Ionicons name="location-outline" size={12} color={Colors.textSoft} />
              <Text style={styles.duenoDetalle} numberOfLines={1}>
                {ubicacion}
              </Text>
            </View>
          )}
        </View>

        {esMio ? (
          <View style={styles.accionesPropias}>
            <Boton
              titulo="Editar"
              icono="create-outline"
              variante="suave"
              tamano="compacto"
              onPress={manejarEditar}
              deshabilitado={eliminando}
            />
            <Boton
              titulo="Eliminar"
              icono="trash-outline"
              variante="peligro"
              tamano="compacto"
              onPress={confirmarEliminacion}
              cargando={eliminando}
            />
          </View>
        ) : (
          <Boton
            titulo={esPrestamo ? 'Solicitar préstamo' : 'Proponer intercambio'}
            icono={esPrestamo ? 'calendar-outline' : 'swap-horizontal-outline'}
            tamano="compacto"
            onPress={abrirDetalle}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radio.lg,
    padding: 12,
    marginBottom: 16,
    ...Sombra.tarjeta,
  },
  imagen: { width: '100%', borderRadius: Radio.md, backgroundColor: Colors.background },
  insignias: { position: 'absolute', top: 10, left: 10 },
  categoria: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.primary,
    marginTop: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  titulo: {
    fontFamily: Fonts.extrabold,
    fontSize: 20,
    lineHeight: 26,
    color: Colors.text,
    marginTop: 2,
    marginBottom: 12,
  },
  duenoCaja: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: Radio.md,
    padding: 10,
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarTexto: { fontFamily: Fonts.bold, fontSize: 16, color: '#FFF' },
  duenoTextos: { flex: 1, minWidth: 0 },
  duenoNombre: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.text },
  ubicacionFila: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 1 },
  duenoDetalle: { flexShrink: 1, fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSoft },
  accionesPropias: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});

import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/colors';
import { Fonts } from '../constants/fonts';
import { useUsuario } from '../hooks/use-usuario';
import { objetosService } from '../services/objetosService';
import { Objeto } from '../types/objeto';
import { formatearDistancia } from '../utils/distancia';
import { ObjetoImagen } from './ObjetoImagen';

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
    barrio ? `📍 ${barrio}` : null,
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
      <Pressable onPress={abrirDetalle}>
        <ObjetoImagen uri={objeto.imagenUrl} style={[styles.imagen, { height: altoImagen }]} />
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
          <Text style={styles.duenoDetalle} numberOfLines={1}>
            {ubicacion || objeto.categoria}
          </Text>
        </View>

        {esMio ? (
          <View style={styles.accionesPropias}>
            <TouchableOpacity
              style={styles.botonEditar}
              onPress={manejarEditar}
              activeOpacity={0.85}
              disabled={eliminando}
            >
              <Ionicons name="create-outline" size={16} color={Colors.primary} />
              <Text style={styles.botonEditarTexto}>Editar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botonEliminar}
              onPress={confirmarEliminacion}
              activeOpacity={0.85}
              disabled={eliminando}
            >
              <Ionicons name="trash-outline" size={16} color={Colors.error} />
              <Text style={styles.botonEliminarTexto}>
                {eliminando ? '...' : 'Eliminar'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity style={styles.boton} onPress={abrirDetalle} activeOpacity={0.85}>
            <Ionicons
              name={esPrestamo ? 'calendar-outline' : 'swap-horizontal-outline'}
              size={18}
              color="#FFF"
            />
            <Text style={styles.botonTexto}>
              {esPrestamo ? 'Solicitar préstamo' : 'Proponer intercambio'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 12,
    marginBottom: 16,
  },
  imagen: { width: '100%', borderRadius: 12, backgroundColor: Colors.background },
  titulo: {
    fontFamily: Fonts.extrabold,
    fontSize: 24,
    lineHeight: 30,
    color: Colors.text,
    marginTop: 14,
    marginBottom: 10,
  },
  duenoCaja: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.inputBg,
    borderRadius: 12,
    padding: 10,
    gap: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarTexto: { fontFamily: Fonts.bold, fontSize: 18, color: '#FFF' },
  duenoTextos: { flex: 1 },
  duenoNombre: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.text },
  duenoDetalle: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSoft, marginTop: 1 },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 40,
  },
  botonTexto: { fontFamily: Fonts.bold, fontSize: 13, color: '#FFF' },
  accionesPropias: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  botonEditar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E6F4F0',
    borderWidth: 1,
    borderColor: Colors.primary,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 40,
  },
  botonEditarTexto: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.primary,
  },
  botonEliminar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FCE8E6',
    borderWidth: 1,
    borderColor: Colors.error,
    borderRadius: 10,
    paddingHorizontal: 10,
    minHeight: 40,
  },
  botonEliminarTexto: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: Colors.error,
  },
});
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/fonts';
import { Presionado, Radio } from '@/constants/diseno';

export type EstadoUbicacion = 'sin' | 'buscando' | 'lista' | 'negada';

interface FilaUbicacionProps {
  estado: EstadoUbicacion;
  onPress: () => void;
  /** Texto cuando aún no hay ubicación (cambia según la pantalla) */
  textoSin?: string;
}

/**
 * Fila tocable para tomar la ubicación del GPS. Se usa en el registro, en
 * el aviso del catálogo y en el formulario de Mi perfil.
 */
export function FilaUbicacion({ estado, onPress, textoSin = 'Usar mi ubicación' }: FilaUbicacionProps) {
  const lista = estado === 'lista';
  const negada = estado === 'negada';

  let titulo = textoSin;
  let detalle: string | null = null;
  if (estado === 'buscando') titulo = 'Buscando tu ubicación…';
  if (lista) {
    titulo = 'Ubicación guardada';
    detalle = 'Toca para actualizarla';
  }
  if (negada) {
    titulo = 'Sin permiso de ubicación';
    detalle = 'Tócalo para intentarlo de nuevo';
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.fila, lista && styles.filaLista, pressed && Presionado]}
      onPress={onPress}
      disabled={estado === 'buscando'}
      accessibilityRole="button"
      accessibilityState={{ busy: estado === 'buscando' }}
    >
      {estado === 'buscando' ? (
        <ActivityIndicator size="small" color={Colors.primary} />
      ) : (
        <Ionicons
          name={lista ? 'checkmark-circle' : negada ? 'alert-circle-outline' : 'navigate-outline'}
          size={20}
          color={negada ? Colors.error : Colors.primary}
        />
      )}
      <View style={styles.textos}>
        <Text style={[styles.titulo, negada && { color: Colors.error }]}>{titulo}</Text>
        {!!detalle && <Text style={styles.detalle}>{detalle}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radio.md,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    borderStyle: 'dashed',
    backgroundColor: Colors.primarySoft,
  },
  filaLista: { borderStyle: 'solid', backgroundColor: Colors.inputBg, borderColor: Colors.inputBg },
  textos: { flex: 1 },
  titulo: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.primary },
  detalle: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSoft, marginTop: 1 },
});

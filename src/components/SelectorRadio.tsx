import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/fonts';

interface SelectorRadioProps {
  /** Radio seleccionado en km; null = Todos */
  valor: number | null;
  opciones: (number | null)[];
  /** Sin ubicación del usuario no se puede filtrar por distancia */
  deshabilitado?: boolean;
  onCambiar: (valor: number | null) => void;
}

/** Botones de radio del catálogo: 1 km · 3 km · 5 km · 10 km · Todos */
export function SelectorRadio({ valor, opciones, deshabilitado = false, onCambiar }: SelectorRadioProps) {
  return (
    <View style={styles.contenedor}>
      <Ionicons name="location-outline" size={18} color={Colors.textSoft} style={styles.icono} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.fila}
      >
        {opciones.map((opcion) => {
          const activa = opcion === valor;
          const inactiva = deshabilitado && opcion !== null;
          return (
            <TouchableOpacity
              key={opcion ?? 'todos'}
              style={[styles.chip, activa && styles.chipActivo, inactiva && styles.chipInactivo]}
              onPress={() => onCambiar(opcion)}
              disabled={inactiva || activa}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityState={{ selected: activa, disabled: inactiva }}
            >
              <Text style={[styles.chipTexto, activa && styles.chipTextoActivo]}>
                {opcion === null ? 'Todos' : `${opcion} km`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginRight: -16 },
  icono: { marginRight: 6 },
  fila: { gap: 6, paddingRight: 16 },
  chip: {
    paddingHorizontal: 12,
    minHeight: 32,
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActivo: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipInactivo: { opacity: 0.4 },
  chipTexto: { fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSoft },
  chipTextoActivo: { fontFamily: Fonts.bold, color: '#FFF' },
});

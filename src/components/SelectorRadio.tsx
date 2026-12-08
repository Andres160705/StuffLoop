import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/fonts';
import { Segmentado } from '@/components/ui/Segmentado';

interface SelectorRadioProps {
  /** Radio seleccionado en km; null = Todos */
  valor: number | null;
  opciones: (number | null)[];
  /** Sin ubicación del usuario no se puede filtrar por distancia */
  deshabilitado?: boolean;
  onCambiar: (valor: number | null) => void;
}

/**
 * Radio de búsqueda del catálogo (1 km · 3 km · 5 km · 10 km · Todos) como
 * control segmentado: se distingue de los chips de categoría de abajo.
 */
export function SelectorRadio({ valor, opciones, deshabilitado = false, onCambiar }: SelectorRadioProps) {
  return (
    <View style={styles.contenedor}>
      <View style={styles.titulo}>
        <Ionicons name="navigate-outline" size={14} color={Colors.textSoft} />
        <Text style={styles.tituloTexto}>Distancia</Text>
      </View>
      <Segmentado
        compacto
        valor={valor}
        onCambiar={onCambiar}
        opciones={opciones.map((opcion) => ({
          valor: opcion,
          texto: opcion === null ? 'Todos' : `${opcion} km`,
          deshabilitada: deshabilitado && opcion !== null,
        }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { marginTop: 14, gap: 6 },
  titulo: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 2 },
  tituloTexto: { fontFamily: Fonts.semibold, fontSize: 12, color: Colors.textSoft },
});

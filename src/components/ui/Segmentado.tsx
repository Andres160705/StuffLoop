import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Colors } from "@/constants/colors";
import { Radio, Sombra } from "@/constants/diseno";
import { Fonts } from "@/constants/fonts";

export interface OpcionSegmento<T> {
  valor: T;
  texto: string;
  icono?: keyof typeof Ionicons.glyphMap;
  deshabilitada?: boolean;
}

interface SegmentadoProps<T> {
  opciones: OpcionSegmento<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
  /** compacto: para filas con muchas opciones (radio de búsqueda) */
  compacto?: boolean;
}

/**
 * Control segmentado: una opción elegida entre varias (Préstamo / Intercambio,
 * 1 km · 3 km · Todos). La opción activa se ve como una pastilla blanca.
 */
export function Segmentado<T extends string | number | null>({
  opciones,
  valor,
  onCambiar,
  compacto = false,
}: SegmentadoProps<T>) {
  return (
    <View style={styles.pista} accessibilityRole="radiogroup">
      {opciones.map((opcion) => {
        const activa = opcion.valor === valor;
        const inactiva = !!opcion.deshabilitada;
        return (
          <Pressable
            key={String(opcion.valor)}
            onPress={() => onCambiar(opcion.valor)}
            disabled={activa || inactiva}
            hitSlop={{ top: 4, bottom: 4 }}
            accessibilityRole="radio"
            accessibilityState={{ selected: activa, disabled: inactiva }}
            style={({ pressed }) => [
              styles.segmento,
              compacto && styles.segmentoCompacto,
              activa && styles.segmentoActivo,
              pressed && styles.presionado,
              inactiva && styles.inactiva,
            ]}
          >
            {opcion.icono && (
              <Ionicons
                name={opcion.icono}
                size={18}
                color={activa ? Colors.primary : Colors.textSoft}
              />
            )}
            <Text
              style={[styles.texto, compacto && styles.textoCompacto, activa && styles.textoActivo]}
              numberOfLines={1}
            >
              {opcion.texto}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pista: {
    flexDirection: "row",
    backgroundColor: Colors.inputBg,
    borderRadius: Radio.md,
    padding: 4,
    gap: 4,
  },
  segmento: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    minHeight: 44,
    paddingHorizontal: 6,
    borderRadius: Radio.md - 3,
  },
  segmentoCompacto: { minHeight: 36 },
  segmentoActivo: { backgroundColor: Colors.card, ...Sombra.tarjeta },
  presionado: { opacity: 0.7 },
  inactiva: { opacity: 0.4 },
  texto: { fontFamily: Fonts.semibold, fontSize: 15, color: Colors.textSoft },
  textoCompacto: { fontSize: 13 },
  textoActivo: { fontFamily: Fonts.bold, color: Colors.primary },
});

import { Pressable, StyleSheet, Text } from "react-native";
import { Colors } from "@/constants/colors";
import { Presionado, Radio } from "@/constants/diseno";
import { Fonts } from "@/constants/fonts";

interface ChipProps {
  texto: string;
  activo: boolean;
  onPress: () => void;
  deshabilitado?: boolean;
}

/** Chip de selección (categorías): el mismo en el catálogo, publicar y editar */
export function Chip({ texto, activo, onPress, deshabilitado = false }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={deshabilitado}
      hitSlop={{ top: 4, bottom: 4 }}
      accessibilityRole="button"
      accessibilityState={{ selected: activo, disabled: deshabilitado }}
      style={({ pressed }) => [
        styles.chip,
        activo && styles.chipActivo,
        pressed && Presionado,
        deshabilitado && styles.deshabilitado,
      ]}
    >
      <Text style={[styles.texto, activo && styles.textoActivo]}>{texto}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 40,
    paddingHorizontal: 16,
    justifyContent: "center",
    borderRadius: Radio.pill,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActivo: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  texto: { fontFamily: Fonts.medium, fontSize: 13, color: Colors.textSoft },
  textoActivo: { fontFamily: Fonts.bold, color: "#FFF" },
  deshabilitado: { opacity: 0.4 },
});

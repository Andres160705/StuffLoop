import { Ionicons } from "@expo/vector-icons";
import {
  ActivityIndicator,
  Insets,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from "react-native";
import { Colors } from "@/constants/colors";
import { Alto, Presionado, Radio } from "@/constants/diseno";
import { Fonts } from "@/constants/fonts";

type Variante = "primario" | "secundario" | "contorno" | "suave" | "peligro" | "texto";
type Tamano = "grande" | "normal" | "compacto";

interface BotonProps {
  titulo: string;
  onPress: () => void;
  /**
   * primario: verde lleno · secundario: borde verde · contorno: borde gris
   * suave: verde claro · peligro: rojo claro · texto: sin fondo
   */
  variante?: Variante;
  tamano?: Tamano;
  icono?: keyof typeof Ionicons.glyphMap;
  /** Para iconos de marca (ej. el logo de Google en su color) */
  colorIcono?: string;
  cargando?: boolean;
  deshabilitado?: boolean;
  estilo?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const COLORES: Record<Variante, { fondo: string; texto: string; borde?: string }> = {
  primario: { fondo: Colors.primary, texto: "#FFF" },
  secundario: { fondo: Colors.card, texto: Colors.primary, borde: Colors.primary },
  contorno: { fondo: Colors.card, texto: Colors.text, borde: Colors.border },
  suave: { fondo: Colors.primarySoft, texto: Colors.primary },
  peligro: { fondo: Colors.errorSoft, texto: Colors.error },
  texto: { fondo: "transparent", texto: Colors.textSoft },
};

const MEDIDAS: Record<Tamano, { alto: number; fuente: number; icono: number; padding: number }> = {
  grande: { alto: Alto.boton, fuente: 16, icono: 20, padding: 20 },
  normal: { alto: 48, fuente: 15, icono: 18, padding: 16 },
  compacto: { alto: 40, fuente: 13, icono: 16, padding: 12 },
};

// El compacto mide 40px: el hitSlop lo lleva a 48px de área táctil
const HIT_SLOP_COMPACTO: Insets = { top: 4, bottom: 4, left: 2, right: 2 };

/** Botón único de la app: misma forma, alturas y respuesta al tocar en todas las pantallas */
export function Boton({
  titulo,
  onPress,
  variante = "primario",
  tamano = "grande",
  icono,
  colorIcono,
  cargando = false,
  deshabilitado = false,
  estilo,
  accessibilityLabel,
}: BotonProps) {
  const colores = COLORES[variante];
  const medidas = MEDIDAS[tamano];
  const inactivo = deshabilitado || cargando;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      hitSlop={tamano === "compacto" ? HIT_SLOP_COMPACTO : undefined}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: medidas.alto,
          paddingHorizontal: medidas.padding,
          backgroundColor: colores.fondo,
        },
        colores.borde ? { borderWidth: 1.5, borderColor: colores.borde } : null,
        pressed && Presionado,
        deshabilitado && !cargando && styles.deshabilitado,
        estilo,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={colores.texto} />
      ) : (
        <>
          {icono && (
            <Ionicons name={icono} size={medidas.icono} color={colorIcono ?? colores.texto} />
          )}
          <Text
            style={[styles.texto, { fontSize: medidas.fuente, color: colores.texto }]}
            numberOfLines={1}
          >
            {titulo}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radio.md,
  },
  texto: { fontFamily: Fonts.bold },
  deshabilitado: { opacity: 0.5 },
});

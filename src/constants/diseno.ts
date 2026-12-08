import { ViewStyle } from "react-native";
import { Colors } from "./colors";

/**
 * Sistema de diseño de StuffLoop: una sola escala de bordes, sombras y
 * alturas táctiles para que todas las pantallas se vean de la misma familia.
 * Los colores viven en constants/colors.ts (la paleta no cambia aquí).
 */

/** Bordes redondeados: usa siempre uno de estos valores */
export const Radio = {
  /** miniaturas, insignias */
  sm: 10,
  /** botones, campos, fotos dentro de tarjetas */
  md: 12,
  /** tarjetas */
  lg: 16,
  /** tarjetas grandes de login/registro, barra inferior */
  xl: 20,
  /** chips y píldoras */
  pill: 999,
} as const;

/** Alturas mínimas: 44px es el mínimo cómodo para el dedo */
export const Alto = {
  toque: 44,
  campo: 52,
  boton: 54,
} as const;

/** Sombras suaves con el tono azulado de la paleta */
export const Sombra: Record<"tarjeta" | "flotante", ViewStyle> = {
  tarjeta: {
    shadowColor: Colors.sombra,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  flotante: {
    shadowColor: Colors.sombra,
    shadowOpacity: 0.14,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
};

/** Respuesta al tocar: se hunde un poco (igual en todos los botones y tarjetas) */
export const Presionado: ViewStyle = {
  opacity: 0.9,
  transform: [{ scale: 0.98 }],
};

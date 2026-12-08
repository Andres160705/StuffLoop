import { ReactNode, useEffect, useState } from "react";
import { AccessibilityInfo, Animated, StyleProp, ViewStyle } from "react-native";

interface EntradaProps {
  children: ReactNode;
  /** Retraso en ms (para que el header y la tarjeta entren uno tras otro) */
  retraso?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Entrada suave al abrir la pantalla: sube 12px y aparece, una sola vez.
 * Si el teléfono tiene "Reducir movimiento" activo, se muestra sin animar.
 * Usa el Animated de React Native (corre en el hilo nativo y funciona en Jest).
 */
export function Entrada({ children, retraso = 0, style }: EntradaProps) {
  // useState con inicializador: el valor animado se crea una sola vez
  const [progreso] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let cancelado = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reducir) => {
        if (cancelado) return;
        if (reducir) {
          progreso.setValue(1);
          return;
        }
        Animated.timing(progreso, {
          toValue: 1,
          duration: 420,
          delay: retraso,
          useNativeDriver: true,
        }).start();
      });
    return () => {
      cancelado = true;
    };
  }, [progreso, retraso]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: progreso,
          transform: [
            { translateY: progreso.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

import { useState } from "react";
import { StyleSheet, TextInput, TextInputProps } from "react-native";
import { Colors } from "@/constants/colors";
import { Radio } from "@/constants/diseno";
import { Fonts } from "@/constants/fonts";

/**
 * Campo de texto de los formularios (publicar, editar): mismo fondo que el
 * login y un borde verde mientras se escribe en él.
 */
export function CampoTexto({ style, onFocus, onBlur, multiline, ...rest }: TextInputProps) {
  const [enfocado, setEnfocado] = useState(false);

  return (
    <TextInput
      {...rest}
      multiline={multiline}
      textAlignVertical={multiline ? "top" : rest.textAlignVertical}
      placeholderTextColor={Colors.placeholder}
      accessibilityLabel={rest.accessibilityLabel ?? rest.placeholder}
      onFocus={(e) => {
        setEnfocado(true);
        onFocus?.(e);
      }}
      onBlur={(e) => {
        setEnfocado(false);
        onBlur?.(e);
      }}
      style={[styles.campo, multiline && styles.area, enfocado && styles.enfocado, style]}
    />
  );
}

const styles = StyleSheet.create({
  campo: {
    backgroundColor: Colors.inputBg,
    borderWidth: 1.5,
    borderColor: "transparent",
    borderRadius: Radio.md,
    paddingHorizontal: 14,
    paddingVertical: 13,
    minHeight: 52,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.text,
  },
  area: { minHeight: 110 },
  enfocado: { borderColor: Colors.primary, backgroundColor: Colors.card },
});

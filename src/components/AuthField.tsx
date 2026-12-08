import React, { useState } from "react";
import { Ionicons } from "@expo/vector-icons";
import {
  Pressable,
  StyleSheet,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import { Colors } from "@/constants/colors";
import { Alto, Radio } from "@/constants/diseno";
import { Fonts } from "@/constants/fonts";

type Props = TextInputProps & {
  icon: keyof typeof Ionicons.glyphMap;
  isPassword?: boolean;
};

export default function AuthField({ icon, isPassword, onFocus, onBlur, ...rest }: Props) {
  // Inicializamos hidden en true si es contraseña para que comience oculta
  const [hidden, setHidden] = useState<boolean>(!!isPassword);
  // Mientras se escribe, el campo se marca con borde verde
  const [enfocado, setEnfocado] = useState(false);

  return (
    <View style={[styles.container, enfocado && styles.enfocado]}>
      <Ionicons
        name={icon}
        size={20}
        color={enfocado ? Colors.primary : Colors.textSoft}
      />
      <TextInput
        {...rest}
        style={styles.input}
        placeholderTextColor={Colors.placeholder}
        accessibilityLabel={rest.accessibilityLabel ?? rest.placeholder}
        secureTextEntry={isPassword ? hidden : false}
        autoCapitalize={
          isPassword || rest.keyboardType === "email-address"
            ? "none"
            : rest.autoCapitalize
        }
        autoCorrect={isPassword || rest.keyboardType === "email-address" ? false : rest.autoCorrect}
        onFocus={(e) => {
          setEnfocado(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setEnfocado(false);
          onBlur?.(e);
        }}
      />
      {isPassword && (
        <Pressable
          onPress={() => setHidden(!hidden)}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={hidden ? "Mostrar contraseña" : "Ocultar contraseña"}
        >
          <Ionicons
            name={hidden ? "eye-off-outline" : "eye-outline"}
            size={20}
            color={Colors.textSoft}
          />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.inputBg,
    borderRadius: Radio.md,
    borderWidth: 1.5,
    borderColor: "transparent",
    paddingHorizontal: 14,
    height: Alto.campo,
  },
  enfocado: { borderColor: Colors.primary, backgroundColor: Colors.card },
  input: {
    flex: 1,
    height: "100%",
    marginLeft: 10,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.text,
  },
});

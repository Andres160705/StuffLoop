import AuthField from "@/components/AuthField";
import { Colors } from "@/constants/colors";
import { Fonts } from "@/constants/fonts";
import { supabase } from "@/supabase";
import { codigoValido, traducirErrorAuth } from "@/utils/recuperacion";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Entrada } from "@/components/ui/Entrada";
import { SafeAreaView } from "react-native-safe-area-context";
import { Boton } from "@/components/ui/Boton";
import { Radio, Sombra } from "@/constants/diseno";

/** Segundos antes de poder pedir otro código (Supabase también lo limita) */
const ESPERA_REENVIO = 60;

/**
 * "¿Olvidaste tu contraseña?" con código por correo, todo dentro de la app
 * (sin deep links, que en Expo Go cambian con la IP):
 * 1) correo → resetPasswordForEmail  2) código + nueva contraseña →
 * verifyOtp(type "recovery") abre sesión → updateUser({ password }).
 * Requiere que la plantilla "Reset Password" de Supabase incluya {{ .Token }}.
 */
export default function Recuperar() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();

  const [paso, setPaso] = useState<"correo" | "codigo">("correo");
  const [email, setEmail] = useState(params.email ?? "");
  const [codigo, setCodigo] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  // El código ya se canjeó por una sesión: si falla la contraseña, no se
  // vuelve a verificar (un código solo sirve una vez)
  const [verificado, setVerificado] = useState(false);
  const [espera, setEspera] = useState(0);

  useEffect(() => {
    if (espera <= 0) return;
    const t = setTimeout(() => setEspera((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [espera]);

  const enviarCodigo = async () => {
    const correo = email.trim();
    if (!correo.includes("@")) {
      return Alert.alert("Correo inválido", "Escribe el correo con el que te registraste.");
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(correo);
    setLoading(false);
    if (error) {
      return Alert.alert("No se pudo enviar el código", traducirErrorAuth(error.message));
    }
    setPaso("codigo");
    setEspera(ESPERA_REENVIO);
  };

  const cambiarContrasena = async () => {
    if (!verificado && !codigoValido(codigo)) {
      return Alert.alert("Código inválido", "Escribe el código de números que te llegó al correo.");
    }
    if (password.length < 6) {
      return Alert.alert("Contraseña débil", "Debe tener al menos 6 caracteres.");
    }
    if (password !== confirm) {
      return Alert.alert("Error", "Las contraseñas no coinciden.");
    }

    setLoading(true);
    if (!verificado) {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: codigo.trim(),
        type: "recovery",
      });
      if (error) {
        setLoading(false);
        return Alert.alert("No se pudo verificar", traducirErrorAuth(error.message));
      }
      setVerificado(true);
    }

    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (error) {
      return Alert.alert("No se pudo cambiar la contraseña", traducirErrorAuth(error.message));
    }

    router.replace("/catalogo");
    Alert.alert("Contraseña actualizada", "Ya entraste con tu nueva contraseña.");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Entrada style={styles.header}>
            <View style={styles.logo}>
              <Ionicons name="key-outline" size={30} color="#fff" />
            </View>
            <Text style={styles.brand}>Recuperar contraseña</Text>
            <Text style={styles.subtitle}>
              {paso === "correo"
                ? "Te enviaremos un código a tu correo"
                : `Revisa ${email.trim()} (y la carpeta de spam)`}
            </Text>
          </Entrada>

          <Entrada retraso={90} style={styles.card}>
            {paso === "correo" ? (
              <>
                <View style={styles.fields}>
                  <AuthField
                    icon="mail-outline"
                    placeholder="Correo electrónico"
                    keyboardType="email-address"
                    autoComplete="email"
                    value={email}
                    onChangeText={setEmail}
                  />
                </View>
                <Boton titulo="Enviar código" onPress={enviarCodigo} cargando={loading} />
              </>
            ) : (
              <>
                <Text style={styles.ayuda}>
                  Si existe una cuenta con ese correo, te llegará un código en unos minutos.
                </Text>
                <View style={styles.fields}>
                  {!verificado && (
                    <AuthField
                      icon="keypad-outline"
                      placeholder="Código del correo"
                      keyboardType="number-pad"
                      autoComplete="one-time-code"
                      textContentType="oneTimeCode"
                      maxLength={10}
                      value={codigo}
                      onChangeText={setCodigo}
                    />
                  )}
                  <AuthField
                    icon="lock-closed-outline"
                    placeholder="Nueva contraseña"
                    isPassword
                    value={password}
                    onChangeText={setPassword}
                  />
                  <AuthField
                    icon="lock-closed-outline"
                    placeholder="Confirmar nueva contraseña"
                    isPassword
                    value={confirm}
                    onChangeText={setConfirm}
                  />
                </View>

                <Boton titulo="Cambiar contraseña" onPress={cambiarContrasena} cargando={loading} />

                {!verificado && (
                  <View style={styles.acciones}>
                    <Pressable
                      onPress={enviarCodigo}
                      disabled={loading || espera > 0}
                      hitSlop={12}
                      accessibilityRole="button"
                    >
                      <Text style={[styles.link, espera > 0 && styles.linkInactivo]}>
                        {espera > 0 ? `Reenviar código (${espera}s)` : "Reenviar código"}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setPaso("correo");
                        setCodigo("");
                      }}
                      disabled={loading}
                      hitSlop={12}
                      accessibilityRole="button"
                    >
                      <Text style={styles.link}>Cambiar correo</Text>
                    </Pressable>
                  </View>
                )}
              </>
            )}
          </Entrada>

          <Pressable
            style={({ pressed }) => [styles.footer, pressed && { opacity: 0.6 }]}
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
          >
            <Ionicons name="arrow-back" size={16} color={Colors.primary} />
            <Text style={styles.footerLink}>Volver a iniciar sesión</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 20 },
  header: { alignItems: "center", marginBottom: 24 },
  logo: {
    width: 64,
    height: 64,
    borderRadius: Radio.xl,
    backgroundColor: Colors.primary,
    ...Sombra.flotante,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { fontFamily: Fonts.extrabold, fontSize: 26, color: Colors.primary, marginTop: 14 },
  subtitle: {
    fontFamily: Fonts.medium,
    color: Colors.textSoft,
    marginTop: 4,
    textAlign: "center",
  },
  card: { backgroundColor: Colors.card, borderRadius: Radio.xl, padding: 20, ...Sombra.tarjeta },
  ayuda: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
    color: Colors.textSoft,
    marginBottom: 14,
  },
  fields: { gap: 12, marginBottom: 22 },
  acciones: { flexDirection: "row", justifyContent: "space-between", marginTop: 16 },
  link: { fontFamily: Fonts.semibold, fontSize: 14, color: Colors.primary, fontVariant: ["tabular-nums"] },
  linkInactivo: { color: Colors.muted },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 24,
  },
  footerLink: { fontFamily: Fonts.bold, color: Colors.primary },
});

import AuthField from "@/components/AuthField";
import { EstadoUbicacion, FilaUbicacion } from "@/components/FilaUbicacion";
import GoogleButton from "@/components/GoogleButton";
import { obtenerUbicacionActual } from "@/services/ubicacionService";
import { Coordenadas, RADIO_POR_DEFECTO } from "@/types/usuario";
import { Colors } from "@/constants/colors";
import { Fonts } from "@/constants/fonts";
import { supabase } from "@/supabase";
import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Register() {
  const router = useRouter();

  const [nombre, setNombre] = useState("");
  const [zona, setZona] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [coordenadas, setCoordenadas] = useState<Coordenadas | null>(null);
  const [estadoUbicacion, setEstadoUbicacion] = useState<EstadoUbicacion>("sin");
  // Última zona que puso el GPS: si el usuario no la editó, se puede reemplazar
  const [zonaAuto, setZonaAuto] = useState("");

  /**
   * Pide el permiso y la posición. Autocompleta la zona si el usuario no la
   * escribió (o si la que hay la puso el GPS antes). Devuelve coordenadas y
   * la zona resultante, o null si no se pudo.
   */
  const pedirUbicacion = async (): Promise<{ coordenadas: Coordenadas; zona: string } | null> => {
    setEstadoUbicacion("buscando");
    const resultado = await obtenerUbicacionActual();
    if (!resultado.ok) {
      setEstadoUbicacion(resultado.motivo === "permiso" ? "negada" : "sin");
      if (resultado.motivo === "error") {
        Alert.alert("No se pudo obtener tu ubicación", resultado.mensaje);
      }
      return null;
    }
    setCoordenadas(resultado.coordenadas);
    setEstadoUbicacion("lista");
    let zonaFinal = zona;
    if (resultado.zona && (!zona.trim() || zona === zonaAuto)) {
      zonaFinal = resultado.zona;
      setZona(resultado.zona);
      setZonaAuto(resultado.zona);
    }
    return { coordenadas: resultado.coordenadas, zona: zonaFinal };
  };

  const handleRegister = async () => {
    if (!nombre.trim() || !email.trim() || !password) {
      return Alert.alert("Campos incompletos", "Llena todos los campos.");
    }
    if (password.length < 6) {
      return Alert.alert(
        "Contraseña débil",
        "Debe tener al menos 6 caracteres.",
      );
    }
    if (password !== confirm) {
      return Alert.alert("Error", "Las contraseñas no coinciden.");
    }

    setLoading(true);

    // Si aún no dio su ubicación, se le pide una vez antes de crear la
    // cuenta (y de paso se autocompleta la zona). Si la niega, se registra
    // igual escribiendo la zona; el catálogo le pedirá la ubicación después
    let ubicacion = coordenadas;
    let zonaFinal = zona;
    if (!ubicacion && estadoUbicacion !== "negada") {
      const obtenida = await pedirUbicacion();
      ubicacion = obtenida?.coordenadas ?? null;
      zonaFinal = obtenida?.zona ?? zona;
    }

    if (!zonaFinal.trim()) {
      setLoading(false);
      return Alert.alert(
        "Falta tu zona",
        "Escribe tu zona o barrio (ej. Montebello) para que tus vecinos sepan dónde estás.",
      );
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          nombre: nombre.trim(),
          zona_barrio: zonaFinal.trim(),
          latitud: ubicacion?.latitud ?? null,
          longitud: ubicacion?.longitud ?? null,
          radio_km: RADIO_POR_DEFECTO,
        },
      },
    });
    setLoading(false);

    if (error) return Alert.alert("No se pudo registrar", error.message);

    // Con "Confirm email" activo en Supabase, signUp no abre sesión
    if (!data.session) {
      Alert.alert(
        "Revisa tu correo",
        "Te enviamos un enlace para confirmar tu cuenta. Después inicia sesión.",
        [{ text: "OK", onPress: () => router.replace("/login") }],
      );
      return;
    }

    router.replace("/catalogo");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <View style={styles.logo}>
              <Ionicons name="person-add-outline" size={30} color="#fff" />
            </View>
            <Text style={styles.brand}>Crea tu cuenta</Text>
            <Text style={styles.subtitle}>
              Únete a la comunidad de tu barrio
            </Text>
          </View>

          <View style={styles.card}>
            <View style={styles.fields}>
              <AuthField
                icon="person-outline"
                placeholder="Nombre completo"
                autoCapitalize="words"
                value={nombre}
                onChangeText={setNombre}
              />
              <FilaUbicacion
                estado={estadoUbicacion}
                onPress={pedirUbicacion}
                textoSin="Usar mi ubicación para ver objetos cercanos"
              />
              <AuthField
                icon="location-outline"
                placeholder="Zona o barrio (ej. Montebello)"
                autoCapitalize="words"
                value={zona}
                onChangeText={setZona}
              />
              <AuthField
                icon="mail-outline"
                placeholder="Correo electrónico"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
              <AuthField
                icon="lock-closed-outline"
                placeholder="Contraseña"
                isPassword
                value={password}
                onChangeText={setPassword}
              />
              <AuthField
                icon="lock-closed-outline"
                placeholder="Confirmar contraseña"
                isPassword
                value={confirm}
                onChangeText={setConfirm}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                (pressed || loading) && { opacity: 0.85 },
              ]}
              onPress={handleRegister}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.buttonText}>Crear cuenta</Text>
              )}
            </Pressable>
            <GoogleButton />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>¿Ya tienes cuenta? </Text>
            <Link href="/login" style={styles.footerLink}>
              Inicia sesión
            </Link>
          </View>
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
    borderRadius: 16,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: { fontFamily: Fonts.extrabold, fontSize: 28, color: Colors.primary, marginTop: 12 },
  subtitle: { fontFamily: Fonts.medium, color: Colors.textSoft, marginTop: 4 },
  card: {
    backgroundColor: Colors.card,
    borderRadius: 20,
    padding: 20,
  },
  fields: { gap: 12, marginBottom: 22 },
  button: {
    height: 54,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { fontFamily: Fonts.bold, color: "#fff", fontSize: 16 },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
  footerText: { fontFamily: Fonts.regular, color: Colors.textSoft },
  footerLink: { fontFamily: Fonts.bold, color: Colors.primary },
});

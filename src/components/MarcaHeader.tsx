import { Colors } from "@/constants/colors";
import { Fonts } from "@/constants/fonts";
import { useUsuario } from "@/hooks/use-usuario";
import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Header de las pantallas principales (Explorar, Intercambio, Mi perfil):
 * logo cuadrado verde + "StuffLoop" + saludo y, debajo, la zona del usuario.
 * Se actualiza solo cuando el usuario edita su perfil (useUsuario).
 */
export function MarcaHeader() {
  const insets = useSafeAreaInsets();
  const { perfil } = useUsuario();
  const primerNombre = (perfil?.nombre ?? "").split(" ")[0];
  const zona = perfil?.zona ?? "";

  return (
    <View style={[styles.container, { paddingTop: insets.top + 8 }]}>
      <View style={styles.logo}>
        <Ionicons name="repeat" size={26} color="#FFF" />
      </View>
      <View style={styles.textos}>
        <Text style={styles.marca}>StuffLoop</Text>
        <Text style={styles.saludo} numberOfLines={1}>
          {primerNombre ? `Hola, ${primerNombre}` : "Presta e intercambia con tus vecinos"}
        </Text>
        {!!zona && (
          <View style={styles.zonaFila}>
            <Ionicons name="location-outline" size={12} color={Colors.textSoft} />
            <Text style={styles.zona} numberOfLines={1}>
              {zona}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: Colors.background,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  textos: { flex: 1, marginLeft: 12, marginRight: 12 },
  marca: { fontFamily: Fonts.extrabold, fontSize: 20, color: Colors.primary },
  saludo: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.primary,
    opacity: 0.8,
  },
  zonaFila: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 1 },
  zona: { flexShrink: 1, fontFamily: Fonts.medium, fontSize: 12, color: Colors.textSoft },
});

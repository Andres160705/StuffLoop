import { CatalogoHeader } from "@/components/CatalogoHeader";
import { ObjetoImagen } from "@/components/ObjetoImagen";
import { useUsuario } from "@/hooks/use-usuario";
import { distanciaKm, formatearDistancia } from "@/utils/distancia";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from "react-native";
import { CATEGORIAS } from "../../constants/categorias";
import { Colors } from "../../constants/colors";
import { Fonts } from "../../constants/fonts";
import { FotoParaSubir, objetosService } from "../../services/objetosService";
import { Objeto, TipoPublicacion } from "../../types/objeto";

const ANCHO_MAXIMO = 640;

export default function DetalleObjeto() {
  const { id, editar } = useLocalSearchParams<{ id: string; editar?: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { usuario, perfil } = useUsuario();

  const [objeto, setObjeto] = useState<Objeto | null>(null);
  const [cargando, setCargando] = useState(true);
  const [eliminando, setEliminando] = useState(false);

  // Estados para el modo edición dentro de este mismo [id].tsx
  const [modoEdicion, setModoEdicion] = useState(editar === "1");
  const [guardando, setGuardando] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [categoria, setCategoria] = useState("Otros");
  const [tipo, setTipo] = useState<TipoPublicacion>("prestamo");
  const [condiciones, setCondiciones] = useState("");
  const [diasMaxPrestamo, setDiasMaxPrestamo] = useState("");
  const [nuevaFoto, setNuevaFoto] = useState<FotoParaSubir | null>(null);

  const categoriasDisponibles = CATEGORIAS.filter((cat) => cat !== "Todos");

  useEffect(() => {
    setModoEdicion(editar === "1");
  }, [editar]);

  useEffect(() => {
    if (id) {
      cargarDetalle();
    }
  }, [id]);

  const rellenarFormulario = (data: Objeto) => {
    setTitulo(data.titulo || "");
    setDescripcion(data.descripcion || "");
    setCategoria(data.categoria || "Otros");
    setTipo(data.tipo || "prestamo");
    setCondiciones(data.condiciones || "");
    setDiasMaxPrestamo(
      data.diasMaxPrestamo != null ? String(data.diasMaxPrestamo) : "",
    );
    setNuevaFoto(null);
  };

  const cargarDetalle = async () => {
    try {
      setCargando(true);
      const data = await objetosService.obtenerPorId(id as string);
      setObjeto(data);
      if (data) rellenarFormulario(data);
    } catch {
      Alert.alert("Error", "No se pudo cargar la información del objeto.");
      router.back();
    } finally {
      setCargando(false);
    }
  };

  const solicitarObjeto = () => {
    Alert.alert(
      "Funcion en desarrollo",
      "Funcion en desarrollo pronto se podra enviar una solicitud",
    );
  };

  const confirmarEliminacion = () => {
    if (!objeto) return;
    Alert.alert(
      "Eliminar publicación",
      `¿Seguro que deseas eliminar "${objeto.titulo}"? Esta acción no se puede deshacer.`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            try {
              setEliminando(true);
              await objetosService.eliminarObjeto(objeto.id);
              Alert.alert("Eliminado", "Tu publicación ha sido eliminada.", [
                { text: "OK", onPress: () => router.back() },
              ]);
            } catch {
              Alert.alert("Error", "No se pudo eliminar la publicación.");
            } finally {
              setEliminando(false);
            }
          },
        },
      ],
    );
  };

  const seleccionarImagen = async () => {
    const permiso = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert(
        "Permiso requerido",
        "Necesitamos acceso a tu galería para cambiar la foto.",
      );
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: Platform.OS === "android",
    });

    if (!resultado.canceled && resultado.assets[0]) {
      const asset = resultado.assets[0];
      setNuevaFoto({
        uri: asset.uri,
        mimeType: asset.mimeType,
        fileName: asset.fileName,
        base64: asset.base64,
      });
    }
  };

  const manejarGuardar = async () => {
    if (!objeto) return;
    if (!titulo.trim()) {
      Alert.alert("Falta el título", "Escribe un nombre para tu artículo.");
      return;
    }

    try {
      setGuardando(true);

      let urlFinal = objeto.imagenUrl;
      if (nuevaFoto) {
        urlFinal = await objetosService.subirFoto(nuevaFoto);
      }

      const diasParsed =
        tipo === "prestamo" && diasMaxPrestamo.trim() !== ""
          ? parseInt(diasMaxPrestamo, 10)
          : null;

      const actualizado = await objetosService.actualizarObjeto(objeto.id, {
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        categoria,
        tipo,
        condiciones: condiciones.trim(),
        diasMaxPrestamo: Number.isNaN(diasParsed) ? null : diasParsed,
        imagenUrl: urlFinal,
      });

      setObjeto(actualizado);
      rellenarFormulario(actualizado);
      setModoEdicion(false);
      Alert.alert("¡Actualizado!", "Los cambios de tu publicación se guardaron.");
    } catch {
      Alert.alert("Error", "No se pudieron guardar los cambios. Intenta de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  const esMio = Boolean(
    usuario?.id && objeto?.usuarioId && usuario.id === objeto.usuarioId,
  );
  const esPrestamo = objeto?.tipo !== "intercambio";

  const miUbicacion = perfil?.coordenadas ?? null;
  const distancia =
    miUbicacion && objeto?.latitud != null && objeto?.longitud != null
      ? formatearDistancia(
          distanciaKm(miUbicacion, {
            latitud: objeto.latitud,
            longitud: objeto.longitud,
          }),
        )
      : null;
  const ubicacionTexto = [objeto?.zona, distancia].filter(Boolean).join(" · ");

  const altoImagen = Math.round((Math.min(width, ANCHO_MAXIMO) - 56) * 0.75);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <CatalogoHeader
        title={modoEdicion ? "Editar publicación" : "Detalle del objeto"}
        mostrarAtras
      />

      {cargando ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : !objeto ? (
        <View style={styles.center}>
          <Ionicons name="cube-outline" size={48} color={Colors.muted} />
          <Text style={styles.noEncontrado}>Objeto no encontrado.</Text>
        </View>
      ) : modoEdicion && esMio ? (
        /* ================= VISTA DE EDICIÓN ================= */
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.contenido}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.card}>
            <Text style={styles.label}>Foto del artículo</Text>
            <TouchableOpacity
              style={[styles.fotoBox, { height: altoImagen }]}
              onPress={seleccionarImagen}
              activeOpacity={0.85}
            >
              {nuevaFoto?.uri || objeto.imagenUrl ? (
                <>
                  <Image
                    source={{ uri: nuevaFoto?.uri || objeto.imagenUrl }}
                    style={styles.image}
                  />
                  <View style={styles.badgeCambiarFoto}>
                    <Ionicons name="camera-outline" size={16} color="#FFF" />
                    <Text style={styles.badgeCambiarFotoTexto}>Cambiar foto</Text>
                  </View>
                </>
              ) : (
                <View style={styles.sinFoto}>
                  <Ionicons name="image-outline" size={32} color={Colors.muted} />
                  <Text style={styles.sinFotoTexto}>Toca para agregar una foto</Text>
                </View>
              )}
            </TouchableOpacity>

            <Text style={styles.label}>Título *</Text>
            <TextInput
              style={styles.input}
              value={titulo}
              onChangeText={setTitulo}
              placeholder="Ej. Taladro percutor Bosch"
              placeholderTextColor={Colors.placeholder}
            />

            <Text style={styles.label}>Modalidad</Text>
            <View style={styles.filaModalidad}>
              <TouchableOpacity
                style={[
                  styles.opcionModalidad,
                  tipo === "prestamo" && styles.opcionModalidadActiva,
                ]}
                onPress={() => setTipo("prestamo")}
              >
                <Ionicons
                  name="calendar-outline"
                  size={18}
                  color={tipo === "prestamo" ? "#FFF" : Colors.textSoft}
                />
                <Text
                  style={[
                    styles.opcionModalidadTexto,
                    tipo === "prestamo" && styles.opcionModalidadTextoActiva,
                  ]}
                >
                  Préstamo
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.opcionModalidad,
                  tipo === "intercambio" && styles.opcionModalidadActiva,
                ]}
                onPress={() => setTipo("intercambio")}
              >
                <Ionicons
                  name="swap-horizontal-outline"
                  size={18}
                  color={tipo === "intercambio" ? "#FFF" : Colors.textSoft}
                />
                <Text
                  style={[
                    styles.opcionModalidadTexto,
                    tipo === "intercambio" && styles.opcionModalidadTextoActiva,
                  ]}
                >
                  Intercambio
                </Text>
              </TouchableOpacity>
            </View>

            {tipo === "prestamo" && (
              <>
                <Text style={styles.label}>Días máximos de préstamo</Text>
                <TextInput
                  style={styles.input}
                  value={diasMaxPrestamo}
                  onChangeText={setDiasMaxPrestamo}
                  placeholder="Ej. 5"
                  placeholderTextColor={Colors.placeholder}
                  keyboardType="numeric"
                />
              </>
            )}

            <Text style={styles.label}>Categoría</Text>
            <View style={styles.categoriasWrap}>
              {categoriasDisponibles.map((cat) => {
                const activa = categoria === cat;
                return (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.chipCategoria,
                      activa && styles.chipCategoriaActiva,
                    ]}
                    onPress={() => setCategoria(cat)}
                  >
                    <Text
                      style={[
                        styles.chipCategoriaTexto,
                        activa && styles.chipCategoriaTextoActiva,
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={styles.label}>Descripción</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={descripcion}
              onChangeText={setDescripcion}
              placeholder="Describe el estado del artículo..."
              placeholderTextColor={Colors.placeholder}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />

            <Text style={styles.label}>Condiciones de entrega</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={condiciones}
              onChangeText={setCondiciones}
              placeholder="Ej. Entregar limpio y en el mismo punto"
              placeholderTextColor={Colors.placeholder}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <TouchableOpacity
              style={[styles.button, guardando && { opacity: 0.7 }]}
              onPress={manejarGuardar}
              disabled={guardando}
              activeOpacity={0.8}
            >
              {guardando ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" />
                  <Text style={styles.buttonText}>Guardar cambios</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.botonCancelarEdicion}
              onPress={() => {
                rellenarFormulario(objeto);
                setModoEdicion(false);
              }}
              disabled={guardando}
            >
              <Text style={styles.botonCancelarEdicionTexto}>Cancelar edición</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      ) : (
        /* ================= VISTA DE DETALLE NORMAL ================= */
        <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido}>
          <View style={styles.card}>
            <ObjetoImagen
              uri={objeto.imagenUrl}
              style={[styles.image, { height: altoImagen }]}
            />

            <View style={styles.etiquetas}>
              <View style={styles.etiqueta}>
                <Ionicons
                  name={
                    esPrestamo ? "calendar-outline" : "swap-horizontal-outline"
                  }
                  size={14}
                  color={Colors.primary}
                />
                <Text style={styles.etiquetaTexto}>
                  {esPrestamo ? "Préstamo" : "Intercambio"}
                </Text>
              </View>
              <View style={styles.etiqueta}>
                <Text style={styles.etiquetaTexto}>{objeto.categoria}</Text>
              </View>
            </View>

            <Text style={styles.title}>{objeto.titulo}</Text>

            <Text style={styles.sectionTitle}>Descripción</Text>
            <Text style={styles.description}>{objeto.descripcion}</Text>

            <Text style={styles.sectionTitle}>Condiciones de entrega</Text>
            <Text style={styles.description}>
              {objeto.condiciones || "Sin condiciones específicas."}
            </Text>

            {!!objeto.diasMaxPrestamo && esPrestamo && (
              <>
                <Text style={styles.sectionTitle}>Tiempo máximo de préstamo</Text>
                <Text style={styles.description}>
                  {objeto.diasMaxPrestamo}{" "}
                  {objeto.diasMaxPrestamo === 1 ? "día" : "días"}
                </Text>
              </>
            )}

            <View style={styles.ownerCard}>
              <View style={styles.ownerAvatar}>
                <Text style={styles.ownerInicial}>
                  {(objeto.usuarioNombre || "V").charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.ownerTitle}>Publicado por</Text>
                <Text style={styles.ownerName}>{objeto.usuarioNombre}</Text>
                {!!ubicacionTexto && (
                  <Text style={styles.ownerZona}>📍 {ubicacionTexto}</Text>
                )}
              </View>
            </View>

            <View style={styles.privacidad}>
              <Ionicons
                name="lock-closed-outline"
                size={14}
                color={Colors.textSoft}
              />
              <Text style={styles.privacidadTexto}>
                La dirección exacta se acuerda con el dueño cuando acepte tu
                solicitud.
              </Text>
            </View>

            {esMio ? (
              <View style={styles.accionesPropias}>
                <TouchableOpacity
                  style={styles.buttonEditar}
                  onPress={() => setModoEdicion(true)}
                  activeOpacity={0.8}
                  disabled={eliminando}
                >
                  <Ionicons
                    name="create-outline"
                    size={20}
                    color={Colors.primary}
                  />
                  <Text style={styles.buttonEditarText}>Editar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.buttonEliminar}
                  onPress={confirmarEliminacion}
                  activeOpacity={0.8}
                  disabled={eliminando}
                >
                  <Ionicons
                    name="trash-outline"
                    size={20}
                    color={Colors.error}
                  />
                  <Text style={styles.buttonEliminarText}>
                    {eliminando ? "Eliminando..." : "Eliminar"}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.button}
                onPress={solicitarObjeto}
                activeOpacity={0.8}
              >
                <Ionicons
                  name={
                    esPrestamo ? "calendar-outline" : "swap-horizontal-outline"
                  }
                  size={20}
                  color="#FFF"
                />
                <Text style={styles.buttonText}>
                  {esPrestamo ? "Solicitar préstamo" : "Proponer intercambio"}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  contenido: {
    width: "100%",
    maxWidth: ANCHO_MAXIMO,
    alignSelf: "center",
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  noEncontrado: {
    fontFamily: Fonts.regular,
    color: Colors.textSoft,
    fontSize: 15,
  },
  card: { backgroundColor: Colors.card, borderRadius: 16, padding: 12 },
  image: { width: "100%", height: "100%", borderRadius: 12, backgroundColor: Colors.background },
  etiquetas: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  etiqueta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: Colors.inputBg,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  etiquetaTexto: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.primary,
  },
  title: {
    fontFamily: Fonts.extrabold,
    fontSize: 26,
    lineHeight: 32,
    color: Colors.text,
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.text,
    marginTop: 18,
    marginBottom: 4,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.textSoft,
    lineHeight: 23,
  },
  ownerCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: Colors.inputBg,
    padding: 12,
    borderRadius: 12,
    marginTop: 22,
  },
  ownerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  ownerInicial: { fontFamily: Fonts.bold, fontSize: 18, color: "#FFF" },
  ownerTitle: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSoft },
  ownerName: { fontFamily: Fonts.bold, fontSize: 16, color: Colors.text },
  ownerZona: {
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSoft,
    marginTop: 2,
  },
  privacidad: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    paddingHorizontal: 4,
  },
  privacidadTexto: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSoft,
  },
  button: {
    flexDirection: "row",
    gap: 8,
    backgroundColor: Colors.primary,
    minHeight: 54,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
    marginTop: 16,
  },
  buttonText: { fontFamily: Fonts.bold, color: "#FFF", fontSize: 16 },
  accionesPropias: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  buttonEditar: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    backgroundColor: "#E6F4F0",
    borderWidth: 1,
    borderColor: Colors.primary,
    minHeight: 54,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
  },
  buttonEditarText: {
    fontFamily: Fonts.bold,
    color: Colors.primary,
    fontSize: 15,
  },
  buttonEliminar: {
    flex: 1,
    flexDirection: "row",
    gap: 6,
    backgroundColor: "#FCE8E6",
    borderWidth: 1,
    borderColor: Colors.error,
    minHeight: 54,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: 12,
  },
  buttonEliminarText: {
    fontFamily: Fonts.bold,
    color: Colors.error,
    fontSize: 15,
  },
  /* Estilos del formulario de edición */
  label: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 6,
    marginTop: 14,
  },
  fotoBox: {
    width: "100%",
    borderRadius: 12,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "center",
  },
  badgeCambiarFoto: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeCambiarFotoTexto: {
    fontFamily: Fonts.bold,
    fontSize: 12,
    color: "#FFF",
  },
  sinFoto: { alignItems: "center", gap: 6 },
  sinFotoTexto: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.muted,
  },
  input: {
    backgroundColor: Colors.inputBg,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.text,
  },
  textArea: { minHeight: 84 },
  filaModalidad: { flexDirection: "row", gap: 10 },
  opcionModalidad: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.inputBg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  opcionModalidadActiva: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  opcionModalidadTexto: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.textSoft,
  },
  opcionModalidadTextoActiva: { color: "#FFF" },
  categoriasWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chipCategoria: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: Colors.inputBg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipCategoriaActiva: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  chipCategoriaTexto: {
    fontFamily: Fonts.regular,
    fontSize: 13,
    color: Colors.textSoft,
  },
  chipCategoriaTextoActiva: {
    fontFamily: Fonts.bold,
    color: "#FFF",
  },
  botonCancelarEdicion: {
    marginTop: 10,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  botonCancelarEdicionTexto: {
    fontFamily: Fonts.bold,
    fontSize: 14,
    color: Colors.textSoft,
  },
});
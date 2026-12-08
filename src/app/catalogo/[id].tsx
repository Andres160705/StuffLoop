import { CatalogoHeader } from "@/components/CatalogoHeader";
import { InsigniaTipo } from "@/components/InsigniaTipo";
import { Boton } from "@/components/ui/Boton";
import { CampoTexto } from "@/components/ui/CampoTexto";
import { Chip } from "@/components/ui/Chip";
import { Segmentado } from "@/components/ui/Segmentado";
import { Presionado, Radio, Sombra } from "@/constants/diseno";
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
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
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
      "Función en desarrollo",
      "Muy pronto podrás enviar una solicitud al dueño desde aquí.",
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
          <View style={styles.vacioIcono}>
            <Ionicons name="cube-outline" size={32} color={Colors.primary} />
          </View>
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
            <Text style={[styles.label, styles.labelPrimero]}>Foto del artículo</Text>
            <Pressable
              style={({ pressed }) => [styles.fotoBox, { height: altoImagen }, pressed && Presionado]}
              onPress={seleccionarImagen}
              accessibilityRole="button"
              accessibilityLabel="Cambiar foto"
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
                  <Ionicons name="image-outline" size={32} color={Colors.primary} />
                  <Text style={styles.sinFotoTexto}>Toca para agregar una foto</Text>
                </View>
              )}
            </Pressable>

            <Text style={styles.label}>Título *</Text>
            <CampoTexto
              value={titulo}
              onChangeText={setTitulo}
              placeholder="Ej. Taladro percutor Bosch"
            />

            <Text style={styles.label}>Modalidad</Text>
            <Segmentado
              valor={tipo}
              onCambiar={setTipo}
              opciones={[
                { valor: "prestamo", texto: "Préstamo", icono: "calendar-outline" },
                { valor: "intercambio", texto: "Intercambio", icono: "swap-horizontal-outline" },
              ]}
            />

            {tipo === "prestamo" && (
              <>
                <Text style={styles.label}>Días máximos de préstamo</Text>
                <CampoTexto
                  value={diasMaxPrestamo}
                  onChangeText={setDiasMaxPrestamo}
                  placeholder="Ej. 5"
                  keyboardType="number-pad"
                />
              </>
            )}

            <Text style={styles.label}>Categoría</Text>
            <View style={styles.categoriasWrap}>
              {categoriasDisponibles.map((cat) => (
                <Chip
                  key={cat}
                  texto={cat}
                  activo={categoria === cat}
                  onPress={() => setCategoria(cat)}
                />
              ))}
            </View>

            <Text style={styles.label}>Descripción</Text>
            <CampoTexto
              value={descripcion}
              onChangeText={setDescripcion}
              placeholder="Describe el estado del artículo…"
              multiline
              numberOfLines={4}
            />

            <Text style={styles.label}>Condiciones de entrega</Text>
            <CampoTexto
              value={condiciones}
              onChangeText={setCondiciones}
              placeholder="Ej. Entregar limpio y en el mismo punto"
              multiline
              numberOfLines={3}
              style={styles.areaCorta}
            />

            <Boton
              titulo="Guardar cambios"
              icono="checkmark-circle-outline"
              onPress={manejarGuardar}
              cargando={guardando}
              estilo={styles.botonPrincipal}
            />
            <Boton
              titulo="Cancelar edición"
              variante="texto"
              tamano="normal"
              onPress={() => {
                rellenarFormulario(objeto);
                setModoEdicion(false);
              }}
              deshabilitado={guardando}
              estilo={styles.botonCancelar}
            />
          </View>
        </ScrollView>
      ) : (
        /* ================= VISTA DE DETALLE NORMAL ================= */
        <ScrollView style={styles.scroll} contentContainerStyle={styles.contenido}>
          <View style={styles.card}>
            <View>
              <ObjetoImagen
                uri={objeto.imagenUrl}
                style={[styles.image, { height: altoImagen }]}
              />
              <View style={styles.insignia}>
                <InsigniaTipo tipo={objeto.tipo} />
              </View>
            </View>

            <View style={styles.cuerpo}>
              <Text style={styles.categoria}>{objeto.categoria}</Text>
              <Text style={styles.title}>{objeto.titulo}</Text>

              {!!objeto.diasMaxPrestamo && esPrestamo && (
                <View style={styles.dato}>
                  <Ionicons name="time-outline" size={16} color={Colors.primary} />
                  <Text style={styles.datoTexto}>
                    Préstamo de hasta {objeto.diasMaxPrestamo}{" "}
                    {objeto.diasMaxPrestamo === 1 ? "día" : "días"}
                  </Text>
                </View>
              )}

              <View style={styles.separador} />

              <Text style={styles.sectionTitle}>Descripción</Text>
              <Text style={styles.description}>{objeto.descripcion}</Text>

              <Text style={styles.sectionTitle}>Condiciones de entrega</Text>
              <Text style={styles.description}>
                {objeto.condiciones || "Sin condiciones específicas."}
              </Text>
            </View>

            <View style={styles.ownerCard}>
              <View style={styles.ownerAvatar}>
                <Text style={styles.ownerInicial}>
                  {(objeto.usuarioNombre || "V").charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.ownerTextos}>
                <Text style={styles.ownerTitle}>Publicado por</Text>
                <Text style={styles.ownerName} numberOfLines={1}>
                  {objeto.usuarioNombre}
                </Text>
                {!!ubicacionTexto && (
                  <View style={styles.ownerZonaFila}>
                    <Ionicons name="location-outline" size={13} color={Colors.textSoft} />
                    <Text style={styles.ownerZona} numberOfLines={1}>
                      {ubicacionTexto}
                    </Text>
                  </View>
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
                <Boton
                  titulo="Editar"
                  icono="create-outline"
                  variante="suave"
                  onPress={() => setModoEdicion(true)}
                  deshabilitado={eliminando}
                  estilo={styles.accion}
                />
                <Boton
                  titulo="Eliminar"
                  icono="trash-outline"
                  variante="peligro"
                  onPress={confirmarEliminacion}
                  cargando={eliminando}
                  estilo={styles.accion}
                />
              </View>
            ) : (
              <Boton
                titulo={esPrestamo ? "Solicitar préstamo" : "Proponer intercambio"}
                icono={esPrestamo ? "calendar-outline" : "swap-horizontal-outline"}
                onPress={solicitarObjeto}
                estilo={styles.botonPrincipal}
              />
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
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 14 },
  vacioIcono: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primarySoft,
    justifyContent: "center",
    alignItems: "center",
  },
  noEncontrado: {
    fontFamily: Fonts.medium,
    color: Colors.textSoft,
    fontSize: 15,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: Radio.lg,
    padding: 12,
    ...Sombra.tarjeta,
  },
  image: { width: "100%", height: "100%", borderRadius: Radio.md, backgroundColor: Colors.background },
  insignia: { position: "absolute", top: 12, left: 12 },
  cuerpo: { paddingHorizontal: 4 },
  categoria: {
    fontFamily: Fonts.semibold,
    fontSize: 12,
    color: Colors.primary,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 16,
  },
  title: {
    fontFamily: Fonts.extrabold,
    fontSize: 26,
    lineHeight: 32,
    color: Colors.text,
    marginTop: 4,
  },
  dato: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: Colors.primarySoft,
    borderRadius: Radio.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 12,
  },
  datoTexto: { fontFamily: Fonts.semibold, fontSize: 13, color: Colors.primary },
  separador: { height: 1, backgroundColor: Colors.border, marginTop: 18 },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: 15,
    color: Colors.text,
    marginTop: 16,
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
    backgroundColor: Colors.background,
    padding: 12,
    borderRadius: Radio.md,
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
  ownerTextos: { flex: 1, minWidth: 0 },
  ownerTitle: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSoft },
  ownerName: { fontFamily: Fonts.bold, fontSize: 16, color: Colors.text },
  ownerZonaFila: { flexDirection: "row", alignItems: "center", gap: 3, marginTop: 2 },
  ownerZona: {
    flexShrink: 1,
    fontFamily: Fonts.medium,
    fontSize: 13,
    color: Colors.textSoft,
  },
  privacidad: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    paddingHorizontal: 4,
  },
  privacidadTexto: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 12,
    color: Colors.textSoft,
  },
  botonPrincipal: { marginTop: 16 },
  accionesPropias: {
    flexDirection: "row",
    gap: 10,
    marginTop: 16,
  },
  accion: { flex: 1 },
  /* Estilos del formulario de edición */
  label: {
    fontFamily: Fonts.semibold,
    fontSize: 14,
    color: Colors.text,
    marginBottom: 8,
    marginTop: 18,
  },
  labelPrimero: { marginTop: 4 },
  fotoBox: {
    width: "100%",
    borderRadius: Radio.md,
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: "dashed",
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
    paddingVertical: 8,
    borderRadius: Radio.pill,
  },
  badgeCambiarFotoTexto: {
    fontFamily: Fonts.bold,
    fontSize: 13,
    color: "#FFF",
  },
  sinFoto: { alignItems: "center", gap: 8 },
  sinFotoTexto: {
    fontFamily: Fonts.medium,
    fontSize: 14,
    color: Colors.textSoft,
  },
  areaCorta: { minHeight: 84 },
  categoriasWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  botonCancelar: { marginTop: 8 },
});

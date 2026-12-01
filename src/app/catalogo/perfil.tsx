import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { supabase } from '@/supabase';
import { objetosService } from '@/services/objetosService';
import { perfilService } from '@/services/perfilService';
import { obtenerUbicacionActual } from '@/services/ubicacionService';
import { useUsuario } from '@/hooks/use-usuario';
import { Objeto } from '@/types/objeto';
import { Coordenadas, RADIO_MAX, RADIO_MIN, RADIO_POR_DEFECTO } from '@/types/usuario';
import { ProblemaSincronizacion } from '@/utils/sincronizacion';
import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/fonts';
import AuthField from '@/components/AuthField';
import { EstadoUbicacion, FilaUbicacion } from '@/components/FilaUbicacion';
import { MarcaHeader } from '@/components/MarcaHeader';
import { BarraInferior } from '@/components/BarraInferior';
import { ObjetoImagen } from '@/components/ObjetoImagen';

const ANCHO_MAXIMO = 560;

/** Aviso cuando el perfil se guardó pero sus publicaciones no se actualizaron */
const MENSAJES_SINCRONIZACION: Record<ProblemaSincronizacion, string> = {
  politica:
    'No se pudieron actualizar tus publicaciones: falta la política UPDATE de la tabla objetos en Supabase (ver docs/supabase).',
  columnas:
    'No se pudieron actualizar tus publicaciones: faltan columnas (latitud, longitud o zona) en la tabla objetos (corre los SQL de docs/supabase).',
  error: 'No se pudieron actualizar tus publicaciones. Revisa tu conexión e inténtalo de nuevo.',
};

const textoRadio =(radioKm: number | null) => (radioKm == null ? 'Sin límite' : `${radioKm} km`);

/** − baja hasta RADIO_MIN; desde "Sin límite" vuelve a RADIO_MAX */
const radioMenos = (r: number | null) => (r == null ? RADIO_MAX : Math.max(RADIO_MIN, r - 1));
/** + sube hasta RADIO_MAX y de ahí pasa a "Sin límite" (null) */
const radioMas = (r: number | null) => (r == null ? null : r >= RADIO_MAX ? null : r + 1);

/** Pestaña "Mi perfil": datos de la cuenta (editables), mis publicaciones y cerrar sesión */
export default function Perfil() {
  const router = useRouter();
  const { usuario, perfil } = useUsuario();
  const usuarioId = usuario?.id;

  const [misObjetos, setMisObjetos] = useState<Objeto[]>([]);
  const [cargando, setCargando] = useState(true);
  const [recargar, setRecargar] = useState(0);
  const [cerrando, setCerrando] = useState(false);

  // Formulario de edición
  const [editando, setEditando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [nombreEdit, setNombreEdit] = useState('');
  const [zonaEdit, setZonaEdit] = useState('');
  const [coordenadasEdit, setCoordenadasEdit] = useState<Coordenadas | null>(null);
  const [radioEdit, setRadioEdit] = useState<number | null>(RADIO_POR_DEFECTO);
  const [estadoUbicacion, setEstadoUbicacion] = useState<EstadoUbicacion>('sin');

  // Mis publicaciones: solo las del usuario (no todo el catálogo)
  useEffect(() => {
    if (!usuarioId) return;
    let cancelado = false;
    objetosService
      .obtenerMisObjetos(usuarioId)
      .then((data) => {
        if (!cancelado) setMisObjetos(data);
      })
      .catch((error) => console.error(error))
      .finally(() => {
        if (!cancelado) setCargando(false);
      });
    return () => {
      cancelado = true;
    };
  }, [usuarioId, recargar]);

  const nombre = perfil?.nombre || 'Vecino';

  const empezarEdicion = () => {
    if (!perfil) return;
    setNombreEdit(perfil.nombre);
    setZonaEdit(perfil.zona);
    setCoordenadasEdit(perfil.coordenadas);
    setRadioEdit(perfil.radioKm);
    setEstadoUbicacion(perfil.coordenadas ? 'lista' : 'sin');
    setEditando(true);
  };

  const actualizarUbicacion = async () => {
    setEstadoUbicacion('buscando');
    const resultado = await obtenerUbicacionActual();
    if (!resultado.ok) {
      setEstadoUbicacion(resultado.motivo === 'permiso' ? 'negada' : coordenadasEdit ? 'lista' : 'sin');
      if (resultado.motivo === 'error') {
        Alert.alert('No se pudo obtener tu ubicación', resultado.mensaje);
      }
      return;
    }
    setCoordenadasEdit(resultado.coordenadas);
    if (resultado.zona) setZonaEdit(resultado.zona);
    setEstadoUbicacion('lista');
  };

  const guardar = async () => {
    if (!nombreEdit.trim()) {
      Alert.alert('Falta tu nombre', 'Escribe tu nombre para que tus vecinos te reconozcan.');
      return;
    }
    try {
      setGuardando(true);
      const { problema } = await perfilService.guardarPerfil({
        nombre: nombreEdit,
        zona: zonaEdit,
        coordenadas: coordenadasEdit,
        radioKm: radioEdit,
      });
      if (problema) {
        Alert.alert('Perfil guardado', MENSAJES_SINCRONIZACION[problema]);
      }
      setEditando(false);
      setRecargar((n) => n + 1);
    } catch (error) {
      Alert.alert('No se pudo guardar', (error as Error)?.message || 'Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setGuardando(false);
    }
  };

  const cerrarSesion = async () => {
    try {
      setCerrando(true);
      await supabase.auth.signOut();
      router.replace('/login');
    } catch {
      Alert.alert('No se pudo cerrar la sesión', 'Revisa tu conexión e inténtalo de nuevo.');
    } finally {
      setCerrando(false);
    }
  };

  const tarjetaCuenta = (
    <View style={styles.cuenta}>
      <View style={styles.avatar}>
        {perfil?.avatarUrl ? (
          <Image source={{ uri: perfil.avatarUrl }} style={styles.avatarImagen} />
        ) : (
          <Text style={styles.avatarTexto}>{nombre.charAt(0).toUpperCase()}</Text>
        )}
      </View>
      <Text style={styles.nombre}>{nombre}</Text>
      {!!perfil?.email && <Text style={styles.email}>{perfil.email}</Text>}

      <View style={styles.datos}>
        <View style={styles.dato}>
          <Ionicons name="location-outline" size={16} color={Colors.primary} />
          <Text style={styles.datoTexto} numberOfLines={1}>
            {perfil?.zona || 'Sin zona'}
            {!perfil?.coordenadas && ' · sin ubicación GPS'}
          </Text>
        </View>
        <View style={styles.dato}>
          <Ionicons name="radio-outline" size={16} color={Colors.primary} />
          <Text style={styles.datoTexto}>
            Radio de búsqueda: {textoRadio(perfil?.radioKm ?? null)}
          </Text>
        </View>
      </View>

      <TouchableOpacity style={styles.editar} onPress={empezarEdicion} activeOpacity={0.8}>
        <Ionicons name="create-outline" size={18} color={Colors.primary} />
        <Text style={styles.editarTexto}>Editar perfil</Text>
      </TouchableOpacity>
    </View>
  );

  const formulario = (
    <View style={styles.cuenta}>
      <Text style={styles.formTitulo}>Editar perfil</Text>

      <View style={styles.campos}>
        <Text style={styles.label}>Nombre</Text>
        <AuthField
          icon="person-outline"
          placeholder="Nombre completo"
          autoCapitalize="words"
          value={nombreEdit}
          onChangeText={setNombreEdit}
        />

        <Text style={styles.label}>Ubicación</Text>
        <FilaUbicacion
          estado={estadoUbicacion}
          onPress={actualizarUbicacion}
          textoSin="Actualizar con mi ubicación actual"
        />
        <AuthField
          icon="location-outline"
          placeholder="Zona o barrio (ej. Montebello)"
          autoCapitalize="words"
          value={zonaEdit}
          onChangeText={setZonaEdit}
        />

        <Text style={styles.label}>Radio de búsqueda</Text>
        <View style={styles.radioFila}>
          <TouchableOpacity
            style={[styles.radioBtn, radioEdit === RADIO_MIN && styles.radioBtnInactivo]}
            onPress={() => setRadioEdit(radioMenos)}
            disabled={radioEdit === RADIO_MIN}
            accessibilityLabel="Reducir radio"
          >
            <Ionicons name="remove" size={22} color="#FFF" />
          </TouchableOpacity>
          <Text style={styles.radioValor}>{textoRadio(radioEdit)}</Text>
          <TouchableOpacity
            style={[styles.radioBtn, radioEdit == null && styles.radioBtnInactivo]}
            onPress={() => setRadioEdit(radioMas)}
            disabled={radioEdit == null}
            accessibilityLabel="Aumentar radio"
          >
            <Ionicons name="add" size={22} color="#FFF" />
          </TouchableOpacity>
        </View>
        <Text style={styles.ayuda}>
          Verás objetos publicados a esta distancia de tu ubicación ({RADIO_MIN}–{RADIO_MAX} km o sin límite).
        </Text>
      </View>

      <View style={styles.formBotones}>
        <TouchableOpacity
          style={[styles.botonSecundario]}
          onPress={() => setEditando(false)}
          disabled={guardando}
          activeOpacity={0.8}
        >
          <Text style={styles.botonSecundarioTexto}>Cancelar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.botonPrimario, guardando && { opacity: 0.7 }]}
          onPress={guardar}
          disabled={guardando}
          activeOpacity={0.8}
        >
          {guardando ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.botonPrimarioTexto}>Guardar</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  const encabezado = (
    <>
      {editando ? formulario : tarjetaCuenta}
      <Text style={styles.seccionTitulo}>Mis publicaciones</Text>
    </>
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <MarcaHeader />

      <View style={styles.contenido}>
        <FlatList
          data={cargando ? [] : misObjetos}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.lista}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={encabezado}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.fila}
              onPress={() => router.push(`/catalogo/${item.id}`)}
              activeOpacity={0.85}
            >
              <ObjetoImagen uri={item.imagenUrl} style={styles.filaImagen} />
              <View style={styles.filaTextos}>
                <Text style={styles.filaTitulo} numberOfLines={1}>{item.titulo}</Text>
                <Text style={styles.filaDetalle} numberOfLines={1}>
                  {item.tipo === 'intercambio' ? 'Intercambio' : 'Préstamo'} · {item.categoria}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.muted} />
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            cargando ? (
              <ActivityIndicator size="large" color={Colors.primary} style={styles.spinner} />
            ) : (
              <View style={styles.vacio}>
                <Text style={styles.vacioTexto}>
                  Aún no has publicado nada. Toca el botón + para prestar o intercambiar tu primer objeto.
                </Text>
              </View>
            )
          }
          ListFooterComponent={
            <TouchableOpacity
              style={styles.salir}
              onPress={cerrarSesion}
              disabled={cerrando}
              activeOpacity={0.8}
            >
              {cerrando ? (
                <ActivityIndicator color={Colors.error} />
              ) : (
                <>
                  <Ionicons name="log-out-outline" size={20} color={Colors.error} />
                  <Text style={styles.salirTexto}>Cerrar sesión</Text>
                </>
              )}
            </TouchableOpacity>
          }
        />
      </View>

      <BarraInferior activa="perfil" />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  contenido: { flex: 1, width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center' },
  lista: { paddingHorizontal: 16, paddingBottom: 24 },
  cuenta: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImagen: { width: 80, height: 80 },
  avatarTexto: { fontFamily: Fonts.extrabold, fontSize: 32, color: '#FFF' },
  nombre: { fontFamily: Fonts.extrabold, fontSize: 22, color: Colors.text, marginTop: 12 },
  email: { fontFamily: Fonts.regular, fontSize: 14, color: Colors.textSoft, marginTop: 2 },
  datos: { alignSelf: 'stretch', gap: 8, marginTop: 16 },
  dato: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.inputBg,
    borderRadius: 10,
    paddingHorizontal: 12,
    minHeight: 40,
  },
  datoTexto: { flex: 1, fontFamily: Fonts.medium, fontSize: 14, color: Colors.text },
  editar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    alignSelf: 'stretch',
    minHeight: 46,
    marginTop: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  editarTexto: { fontFamily: Fonts.bold, fontSize: 15, color: Colors.primary },
  formTitulo: { alignSelf: 'flex-start', fontFamily: Fonts.extrabold, fontSize: 20, color: Colors.text },
  campos: { alignSelf: 'stretch', gap: 8, marginTop: 4 },
  label: { fontFamily: Fonts.bold, fontSize: 14, color: Colors.text, marginTop: 10 },
  radioFila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 16 },
  radioBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioBtnInactivo: { opacity: 0.35 },
  radioValor: {
    minWidth: 110,
    textAlign: 'center',
    fontFamily: Fonts.extrabold,
    fontSize: 22,
    color: Colors.text,
  },
  ayuda: { fontFamily: Fonts.regular, fontSize: 12, color: Colors.textSoft, textAlign: 'center' },
  formBotones: { flexDirection: 'row', gap: 12, alignSelf: 'stretch', marginTop: 20 },
  botonSecundario: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: Colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  botonSecundarioTexto: { fontFamily: Fonts.bold, fontSize: 15, color: Colors.textSoft },
  botonPrimario: {
    flex: 1,
    minHeight: 50,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  botonPrimarioTexto: { fontFamily: Fonts.bold, fontSize: 15, color: '#FFF' },
  seccionTitulo: {
    fontFamily: Fonts.extrabold,
    fontSize: 20,
    color: Colors.text,
    marginTop: 24,
    marginBottom: 12,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.card,
    borderRadius: 14,
    padding: 10,
    marginBottom: 10,
  },
  filaImagen: { width: 56, height: 56, borderRadius: 10 },
  filaTextos: { flex: 1 },
  filaTitulo: { fontFamily: Fonts.bold, fontSize: 15, color: Colors.text },
  filaDetalle: { fontFamily: Fonts.regular, fontSize: 13, color: Colors.textSoft, marginTop: 2 },
  spinner: { marginTop: 32 },
  vacio: { backgroundColor: Colors.card, borderRadius: 14, padding: 20 },
  vacioTexto: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 21, color: Colors.textSoft, textAlign: 'center' },
  salir: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    minHeight: 50,
    marginTop: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.error,
  },
  salirTexto: { fontFamily: Fonts.bold, fontSize: 15, color: Colors.error },
});

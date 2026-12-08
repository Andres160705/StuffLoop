import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { CatalogoHeader } from '@/components/CatalogoHeader';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { Chip } from '@/components/ui/Chip';
import { Segmentado } from '@/components/ui/Segmentado';
import { Radio, Sombra } from '@/constants/diseno';
import { objetosService } from '../../services/objetosService';
import { TipoPublicacion } from '../../types/objeto';
import { CATEGORIAS } from '../../constants/categorias';
import { Colors } from '../../constants/colors';
import { Fonts } from '../../constants/fonts';

// En pantallas grandes (tablet/web) el formulario se centra en una columna tipo móvil
const ANCHO_MAXIMO = 600;

export default function PublicarObjeto() {
  const router = useRouter();
  const [titulo, setTitulo] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState('Herramientas');
  const [tipo, setTipo] = useState<TipoPublicacion>('prestamo');
  const [condiciones, setCondiciones] = useState('');
  const [foto, setFoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [diasTexto, setDiasTexto] = useState('');
  const [guardando, setGuardando] = useState(false);

  const elegirDeGaleria = async () => {
    // El selector de fotos del sistema no pide permiso (Android 13+ / iOS 14+)
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      // El base64 es la vía de subida en Android: se decodifica a bytes
      // (Uint8Array) y se sube directo — ver objetosService.subirFoto
      base64: true,
    });
    if (!resultado.canceled) {
      setFoto(resultado.assets[0]);
    }
  };

  const tomarFoto = async () => {
    // La cámara siempre requiere permiso explícito del usuario
    const permiso = await ImagePicker.requestCameraPermissionsAsync();
    if (!permiso.granted) {
      Alert.alert('Sin permiso', 'Necesitamos acceso a la cámara para tomar la foto.');
      return;
    }
    const resultado = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7,
      // El base64 es la vía de subida en Android: se decodifica a bytes
      // (Uint8Array) y se sube directo — ver objetosService.subirFoto
      base64: true,
    });
    if (!resultado.canceled) {
      setFoto(resultado.assets[0]);
    }
  };

  const guardar = async () => {
    if (!titulo || !descripcion || !foto) {
      Alert.alert('Campos requeridos', 'Por favor completa el título, descripción y foto.');
      return;
    }

    // "Días máximos de préstamo": entero opcional (vacío → null)
    const dias = parseInt(diasTexto, 10);
    const diasMaxPrestamo = Number.isNaN(dias) ? null : dias;

    try {
      setGuardando(true);
      // 1) Subir la foto al Storage de Supabase → URL pública
      const urlFoto = await objetosService.subirFoto(foto);
      // 2) Crear el objeto con esa URL
      await objetosService.crearObjeto({
        titulo,
        descripcion,
        categoria,
        tipo,
        condiciones,
        imagenUrl: urlFoto,
        estado: 'disponible',
        diasMaxPrestamo,
        usuarioId: '',      // el servicio usa el id del usuario logueado
        usuarioNombre: '',  // el servicio usa nombre/email del usuario logueado
      });

      Alert.alert('Objeto publicado', 'Ya aparece en el catálogo para tus vecinos.');
      // Vuelve al catálogo pidiendo que la lista se refresque (param "actualizar")
      router.navigate({ pathname: '/catalogo', params: { actualizar: String(Date.now()) } });
    } catch (error) {
      // Mostramos el mensaje real de Supabase/Postgres (antes era genérico)
      const mensaje = (error as any)?.message;
      Alert.alert('Error al publicar', mensaje || 'No se pudo publicar el objeto.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header propio: empuja el contenido, no se superpone */}
      <CatalogoHeader title="Publicar objeto" mostrarAtras />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        {/* 1. La foto va primero: es lo que más ayuda a que presten el objeto */}
        <View style={styles.tarjeta}>
          <Text style={styles.seccion}>Foto del objeto</Text>
          <View style={styles.fotoBox}>
            {foto ? (
              <Image source={{ uri: foto.uri }} style={styles.fotoPreview} accessibilityLabel="Foto elegida" />
            ) : (
              <View style={styles.fotoVacia}>
                <View style={styles.fotoIcono}>
                  <Ionicons name="image-outline" size={30} color={Colors.primary} />
                </View>
                <Text style={styles.fotoVaciaTexto}>
                  Toma una foto o elige una de tu galería
                </Text>
              </View>
            )}
          </View>
          <View style={styles.fotoBotones}>
            <Boton
              titulo="Tomar foto"
              icono="camera-outline"
              variante="secundario"
              tamano="normal"
              onPress={tomarFoto}
              estilo={styles.fotoBtn}
            />
            <Boton
              titulo="Galería"
              icono="images-outline"
              variante="secundario"
              tamano="normal"
              onPress={elegirDeGaleria}
              estilo={styles.fotoBtn}
            />
          </View>
        </View>

        {/* 2. Qué es */}
        <View style={styles.tarjeta}>
          <Text style={styles.seccion}>Datos del objeto</Text>

          <Text style={[styles.label, styles.labelPrimero]}>Título del objeto</Text>
          <CampoTexto
            value={titulo}
            onChangeText={setTitulo}
            placeholder="Ej. Taladro Inalámbrico"
            autoCapitalize="sentences"
            returnKeyType="next"
          />

          <Text style={styles.label}>Categoría</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.categoriasLista}
            contentContainerStyle={styles.categoriasRow}
          >
            {CATEGORIAS.map((cat) => (
              <Chip
                key={cat}
                texto={cat}
                activo={categoria === cat}
                onPress={() => setCategoria(cat)}
              />
            ))}
          </ScrollView>

          <Text style={styles.label}>Descripción</Text>
          <CampoTexto
            value={descripcion}
            onChangeText={setDescripcion}
            placeholder="Describe tu objeto: estado, accesorios, etc."
            multiline
          />
        </View>

        {/* 3. Cómo se presta */}
        <View style={styles.tarjeta}>
          <Text style={styles.seccion}>Cómo lo compartes</Text>

          <Text style={[styles.label, styles.labelPrimero]}>Modalidad</Text>
          <Segmentado
            valor={tipo}
            onCambiar={setTipo}
            opciones={[
              { valor: 'prestamo', texto: 'Préstamo', icono: 'calendar-outline' },
              { valor: 'intercambio', texto: 'Intercambio', icono: 'swap-horizontal-outline' },
            ]}
          />

          <Text style={styles.label}>Días máximos de préstamo (opcional)</Text>
          <CampoTexto
            value={diasTexto}
            onChangeText={setDiasTexto}
            placeholder="Ej. 7"
            keyboardType="number-pad"
            maxLength={3}
            returnKeyType="done"
          />

          <Text style={styles.label}>Condiciones (opcional)</Text>
          <CampoTexto
            value={condiciones}
            onChangeText={setCondiciones}
            placeholder="Ej. Devuelvo en máximo 3 días"
            autoCapitalize="sentences"
          />
        </View>

        <Boton
          titulo="Publicar objeto"
          icono="paper-plane-outline"
          onPress={guardar}
          cargando={guardando}
          estilo={styles.submitBtn}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  // Columna centrada con ancho máximo: en móvil ocupa todo el ancho
  contenido: {
    width: '100%',
    maxWidth: ANCHO_MAXIMO,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingBottom: 40,
    gap: 14,
  },
  tarjeta: {
    backgroundColor: Colors.card,
    borderRadius: Radio.lg,
    padding: 16,
    ...Sombra.tarjeta,
  },
  seccion: { fontFamily: Fonts.extrabold, fontSize: 17, color: Colors.text, marginBottom: 14 },
  label: { fontFamily: Fonts.semibold, fontSize: 14, color: Colors.text, marginTop: 18, marginBottom: 8 },
  labelPrimero: { marginTop: 0 },
  // Los chips llegan al borde de la tarjeta al deslizar
  categoriasLista: { marginHorizontal: -16 },
  categoriasRow: { gap: 8, paddingHorizontal: 16, paddingVertical: 4 },
  fotoBox: {
    borderRadius: Radio.md,
    overflow: 'hidden',
    backgroundColor: Colors.background,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
  },
  fotoPreview: { width: '100%', aspectRatio: 4 / 3 },
  fotoVacia: { height: 190, justifyContent: 'center', alignItems: 'center', gap: 12 },
  fotoIcono: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fotoVaciaTexto: {
    fontFamily: Fonts.medium,
    color: Colors.textSoft,
    fontSize: 14,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  fotoBotones: { flexDirection: 'row', gap: 12, marginTop: 12 },
  fotoBtn: { flex: 1 },
  submitBtn: { marginTop: 6 },
});

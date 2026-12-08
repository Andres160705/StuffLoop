import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  Pressable,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { objetosService } from '@/services/objetosService';
import { Objeto } from '@/types/objeto';
import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/fonts';
import { CATEGORIAS_FILTRO } from '@/constants/categorias';
import { MarcaHeader } from '@/components/MarcaHeader';
import { TarjetaObjeto } from '@/components/TarjetaObjeto';
import { BarraInferior } from '@/components/BarraInferior';
import { EstadoUbicacion, FilaUbicacion } from '@/components/FilaUbicacion';
import { SelectorRadio } from '@/components/SelectorRadio';
import { Chip } from '@/components/ui/Chip';
import { Radio, Sombra } from '@/constants/diseno';
import { useUsuario } from '@/hooks/use-usuario';
import { perfilService } from '@/services/perfilService';
import { obtenerUbicacionActual } from '@/services/ubicacionService';
import { cajaAlrededor, filtrarPorRadio } from '@/utils/distancia';

// En pantallas grandes (tablet/web) el contenido se centra en una columna tipo móvil
const ANCHO_MAXIMO = 560;

/** Radios rápidos del catálogo (km); el del perfil se agrega si no está */
const RADIOS_RAPIDOS = [1, 3, 5, 10];

interface PantallaCatalogoProps {
  /** "intercambio" muestra solo los objetos que se ofrecen para trueque */
  modo: 'explorar' | 'intercambio';
}

/**
 * Pantalla de listado compartida por Explorar (catalogo/index) e
 * Intercambio (catalogo/intercambio): header de marca, buscador, chips de
 * categoría, tarjetas en una columna y la barra inferior.
 */
export function PantallaCatalogo({ modo }: PantallaCatalogoProps) {
  const { width } = useWindowDimensions();
  const { perfil, cargando: cargandoUsuario } = useUsuario();
  const [objetos, setObjetos] = useState<Objeto[]>([]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Todos');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  // undefined = seguir el radio guardado en el perfil; al tocar un botón se
  // muestra al instante mientras se guarda en la cuenta
  const [radioElegido, setRadioElegido] = useState<number | null | undefined>(undefined);
  const [estadoUbicacion, setEstadoUbicacion] = useState<EstadoUbicacion>('sin');
  const [buscadorEnfocado, setBuscadorEnfocado] = useState(false);

  // "actualizar" cambia cuando se publica un objeto y se quiere refrescar la lista
  const { actualizar } = useLocalSearchParams<{ actualizar?: string }>();

  const latitud = perfil?.coordenadas?.latitud;
  const longitud = perfil?.coordenadas?.longitud;
  const tieneUbicacion = latitud != null && longitud != null;
  const radio = radioElegido !== undefined ? radioElegido : (perfil?.radioKm ?? null);
  // Sin ubicación del usuario no hay distancia que medir: se ve "Todos"
  const radioEfectivo = tieneUbicacion ? radio : null;

  // React Compiler memoiza esto solo (experiments.reactCompiler en app.json)
  const radioPerfil = perfil?.radioKm ?? null;
  const kms =
    radioPerfil != null && !RADIOS_RAPIDOS.includes(radioPerfil)
      ? [...RADIOS_RAPIDOS, radioPerfil].sort((a, b) => a - b)
      : RADIOS_RAPIDOS;
  const opcionesRadio: (number | null)[] = [...kms, null];

  useEffect(() => {
    // Hasta saber la ubicación/radio del usuario no se consulta (evita
    // cargar "Todos" y enseguida recargar con el radio)
    if (cargandoUsuario) return;
    let cancelado = false;

    // Debounce: espera 400ms tras el último cambio antes de consultar Supabase
    const temporizador = setTimeout(async () => {
      try {
        setCargando(true);
        const centro = latitud != null && longitud != null ? { latitud, longitud } : null;
        const caja = centro && radioEfectivo != null ? cajaAlrededor(centro, radioEfectivo) : null;
        const data = await objetosService.obtenerObjetos(categoriaSeleccionada, busqueda, caja);
        const delModo = modo === 'intercambio' ? data.filter((o) => o.tipo === 'intercambio') : data;
        if (!cancelado) setObjetos(filtrarPorRadio(delModo, centro, radioEfectivo));
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelado) setCargando(false);
      }
    }, 400);

    return () => {
      cancelado = true;
      clearTimeout(temporizador);
    };
  }, [categoriaSeleccionada, busqueda, actualizar, modo, cargandoUsuario, latitud, longitud, radioEfectivo]);

  const cambiarRadio = (valor: number | null) => {
    setRadioElegido(valor);
    // UPDATE en la cuenta: el radio queda guardado para la próxima vez
    perfilService.guardarRadio(valor).catch((error) => {
      console.error('No se pudo guardar el radio:', error);
    });
  };

  const activarUbicacion = async () => {
    if (!perfil) return;
    setEstadoUbicacion('buscando');
    const resultado = await obtenerUbicacionActual();
    if (!resultado.ok) {
      setEstadoUbicacion(resultado.motivo === 'permiso' ? 'negada' : 'sin');
      if (resultado.motivo === 'error') {
        Alert.alert('No se pudo obtener tu ubicación', resultado.mensaje);
      }
      return;
    }
    try {
      // Guarda la ubicación en la cuenta (y en sus objetos ya publicados);
      // useUsuario recibe USER_UPDATED y la lista se recarga con el radio
      await perfilService.guardarPerfil({
        nombre: perfil.nombre,
        zona: perfil.zona || resultado.zona || '',
        coordenadas: resultado.coordenadas,
        radioKm: perfil.radioKm,
      });
      setEstadoUbicacion('lista');
    } catch (error) {
      setEstadoUbicacion('sin');
      Alert.alert('No se pudo guardar tu ubicación', (error as Error)?.message ?? '');
    }
  };

  // La foto de cada tarjeta escala con el ancho de la columna
  const anchoTarjeta = Math.min(width, ANCHO_MAXIMO) - 32 - 24;
  const altoImagen = Math.round(anchoTarjeta * 0.62);

  const titulo = modo === 'intercambio' ? 'Disponibles para intercambio' : 'Artículos disponibles';
  const textoVacio =
    radioEfectivo != null
      ? `No hay objetos a menos de ${radioEfectivo} km. Prueba un radio mayor.`
      : modo === 'intercambio'
        ? 'Nadie ha publicado objetos para intercambio con estos filtros. Publica el tuyo con el botón +.'
        : 'No hay objetos con estos filtros. Prueba otra categoría o publica el tuyo con el botón +.';

  const encabezadoLista = (
    <>
      {/* Usuarios sin ubicación (Google, o negaron el permiso al registrarse) */}
      {!cargandoUsuario && !tieneUbicacion && (
        <View style={styles.aviso}>
          <FilaUbicacion
            estado={estadoUbicacion}
            onPress={activarUbicacion}
            textoSin="Activa tu ubicación para ver objetos cerca de ti"
          />
        </View>
      )}

      {/* Buscador */}
      <View style={[styles.buscador, buscadorEnfocado && styles.buscadorEnfocado]}>
        <Ionicons name="search" size={20} color={buscadorEnfocado ? Colors.primary : Colors.textSoft} />
        <TextInput
          onFocus={() => setBuscadorEnfocado(true)}
          onBlur={() => setBuscadorEnfocado(false)}
          accessibilityLabel="Buscar objetos"
          style={styles.buscadorInput}
          placeholder="Buscar taladro, bicicleta, martillo…"
          placeholderTextColor={Colors.placeholder}
          value={busqueda}
          onChangeText={setBusqueda}
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
        />
        {!!busqueda && (
          <Pressable
            onPress={() => setBusqueda('')}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Borrar búsqueda"
          >
            <Ionicons name="close-circle" size={20} color={Colors.muted} />
          </Pressable>
        )}
      </View>

      {/* Radio de búsqueda (se guarda en la cuenta al cambiarlo) */}
      <SelectorRadio
        valor={radioEfectivo}
        opciones={opcionesRadio}
        deshabilitado={!tieneUbicacion}
        onCambiar={cambiarRadio}
      />

      {/* Categorías */}
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={CATEGORIAS_FILTRO}
        keyExtractor={(item) => item}
        style={styles.chipsLista}
        contentContainerStyle={styles.chipsContenido}
        renderItem={({ item }) => {
          const activa = categoriaSeleccionada === item;
          return (
            <Chip
              texto={activa && !cargando ? `${item} (${objetos.length})` : item}
              activo={activa}
              onPress={() => setCategoriaSeleccionada(item)}
            />
          );
        }}
      />

      <View style={styles.seccion}>
        <Ionicons
          name={modo === 'intercambio' ? 'swap-horizontal-outline' : 'shapes-outline'}
          size={22}
          color={Colors.primary}
        />
        <Text style={styles.seccionTitulo}>{titulo}</Text>
      </View>
    </>
  );

  return (
    <View style={styles.container}>
      <MarcaHeader />

      <View style={styles.contenido}>
        <FlatList
          data={cargando ? [] : objetos}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <TarjetaObjeto objeto={item} altoImagen={altoImagen} />}
          ListHeaderComponent={encabezadoLista}
          contentContainerStyle={styles.lista}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            cargando ? (
              <ActivityIndicator size="large" color={Colors.primary} style={styles.spinner} />
            ) : (
              <View style={styles.vacio}>
                <View style={styles.vacioIcono}>
                  <Ionicons name="cube-outline" size={32} color={Colors.primary} />
                </View>
                <Text style={styles.vacioTexto}>{textoVacio}</Text>
              </View>
            )
          }
        />
      </View>

      <BarraInferior activa={modo} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  // Columna centrada con ancho máximo: en móvil ocupa todo el ancho
  contenido: { flex: 1, width: '100%', maxWidth: ANCHO_MAXIMO, alignSelf: 'center' },
  lista: { paddingHorizontal: 16, paddingBottom: 24 },
  aviso: { marginBottom: 12 },
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.card,
    borderRadius: Radio.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
    paddingHorizontal: 14,
    minHeight: 52,
    ...Sombra.tarjeta,
  },
  buscadorEnfocado: { borderColor: Colors.primary },
  buscadorInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: Colors.text,
    paddingVertical: 0,
  },
  // Los chips se salen del padding de la lista para llegar al borde
  chipsLista: { marginHorizontal: -16, marginTop: 14 },
  chipsContenido: { paddingHorizontal: 16, paddingVertical: 4, gap: 8 },
  seccion: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 20, marginBottom: 14 },
  seccionTitulo: { fontFamily: Fonts.extrabold, fontSize: 20, color: Colors.text },
  spinner: { marginTop: 48 },
  vacio: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    gap: 14,
    backgroundColor: Colors.card,
    borderRadius: Radio.lg,
  },
  vacioIcono: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  vacioTexto: {
    fontFamily: Fonts.regular,
    textAlign: 'center',
    color: Colors.textSoft,
    fontSize: 15,
    lineHeight: 22,
  },
});

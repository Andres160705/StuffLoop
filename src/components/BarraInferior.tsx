import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import { Presionado, Radio, Sombra } from '@/constants/diseno';
import { Fonts } from '@/constants/fonts';

export type SeccionBarra = 'explorar' | 'intercambio' | 'perfil';

type Destino = '/catalogo' | '/catalogo/intercambio' | '/catalogo/perfil';

const SECCIONES: {
  id: SeccionBarra;
  etiqueta: string;
  icono: keyof typeof Ionicons.glyphMap;
  iconoActivo: keyof typeof Ionicons.glyphMap;
  ruta: Destino;
}[] = [
  { id: 'explorar', etiqueta: 'Explorar', icono: 'compass-outline', iconoActivo: 'compass', ruta: '/catalogo' },
  {
    id: 'intercambio',
    etiqueta: 'Intercambio',
    icono: 'swap-horizontal-outline',
    iconoActivo: 'swap-horizontal',
    ruta: '/catalogo/intercambio',
  },
  { id: 'perfil', etiqueta: 'Mi perfil', icono: 'person-outline', iconoActivo: 'person', ruta: '/catalogo/perfil' },
];

/**
 * Barra inferior de las pantallas principales. No es un Tabs de Expo Router:
 * cada pestaña es una pantalla del Stack del catálogo y aquí se cambia con
 * router.replace (sin animación, configurado en catalogo/_layout.tsx).
 * El botón verde del centro abre el formulario de publicar.
 */
export function BarraInferior({ activa }: { activa: SeccionBarra }) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const renderItem = (seccion: (typeof SECCIONES)[number]) => {
    const esActiva = seccion.id === activa;
    return (
      <Pressable
        key={seccion.id}
        style={({ pressed }) => [styles.item, pressed && !esActiva && { opacity: 0.6 }]}
        onPress={() => !esActiva && router.replace(seccion.ruta)}
        accessibilityRole="tab"
        accessibilityLabel={seccion.etiqueta}
        accessibilityState={{ selected: esActiva }}
      >
        {/* La pestaña activa lleva el icono relleno sobre una pastilla verde claro */}
        <View style={[styles.indicador, esActiva && styles.indicadorActivo]}>
          <Ionicons
            name={esActiva ? seccion.iconoActivo : seccion.icono}
            size={22}
            color={esActiva ? Colors.primary : Colors.textSoft}
          />
        </View>
        <Text style={[styles.etiqueta, esActiva && styles.etiquetaActiva]}>
          {seccion.etiqueta}
        </Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.barra, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      {renderItem(SECCIONES[0])}
      {renderItem(SECCIONES[1])}

      <Pressable
        style={styles.item}
        onPress={() => router.push('/catalogo/publicar')}
        accessibilityRole="button"
        accessibilityLabel="Publicar un objeto"
      >
        {({ pressed }) => (
          <>
            <View style={[styles.publicar, pressed && Presionado]}>
              <Ionicons name="add" size={32} color="#FFF" />
            </View>
            <Text style={styles.etiqueta}>Publicar</Text>
          </>
        )}
      </Pressable>

      {renderItem(SECCIONES[2])}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: Colors.card,
    paddingTop: 8,
    borderTopLeftRadius: Radio.xl,
    borderTopRightRadius: Radio.xl,
    shadowColor: Colors.sombra,
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
    elevation: 10,
  },
  item: { flex: 1, alignItems: 'center', gap: 3, minHeight: 52, justifyContent: 'flex-end' },
  indicador: {
    width: 56,
    height: 30,
    borderRadius: Radio.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  indicadorActivo: { backgroundColor: Colors.primarySoft },
  etiqueta: { fontFamily: Fonts.medium, fontSize: 11, color: Colors.textSoft },
  etiquetaActiva: { fontFamily: Fonts.bold, color: Colors.primary },
  // El botón de publicar sobresale por encima de la barra
  publicar: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Colors.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -26,
    borderWidth: 4,
    borderColor: Colors.card,
    ...Sombra.flotante,
  },
});

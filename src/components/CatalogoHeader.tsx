import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/fonts';
import { Presionado, Sombra } from '@/constants/diseno';

interface CatalogoHeaderProps {
  title: string;
  /** Muestra el botón atrás (pantallas de detalle y publicar) */
  mostrarAtras?: boolean;
  /** Elemento a la derecha del título (ej. el menú de usuario) */
  derecha?: React.ReactNode;
}

/**
 * Header propio del catálogo. Se renderiza dentro del flujo normal del
 * layout (View + insets de safe area), así que EMPUJA el contenido hacia
 * abajo: nunca se monta encima como le pasaba al header nativo del Stack.
 */
export function CatalogoHeader({ title, mostrarAtras = false, derecha }: CatalogoHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.bar}>
        {mostrarAtras && (
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && Presionado]}
            onPress={() => router.back()}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Volver"
          >
            <Ionicons name="chevron-back" size={24} color={Colors.primary} />
          </Pressable>
        )}
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {derecha}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.background,
  },
  bar: {
    height: 60,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    ...Sombra.tarjeta,
  },
  // flex: 1 hace que "derecha" (el avatar) quede pegado al borde derecho
  title: {
    flex: 1,
    fontFamily: Fonts.extrabold,
    fontSize: 20,
    color: Colors.text,
    marginLeft: 12,
    marginRight: 8,
  },
});

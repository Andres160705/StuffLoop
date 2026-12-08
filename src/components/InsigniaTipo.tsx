import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { Colors } from '@/constants/colors';
import { Radio } from '@/constants/diseno';
import { Fonts } from '@/constants/fonts';
import { TipoPublicacion } from '@/types/objeto';

/**
 * Píldora blanca "Préstamo" (azul) o "Intercambio" (ámbar) sobre la foto.
 * El color va en el icono y el texto queda oscuro para que se lea bien.
 */
export function InsigniaTipo({ tipo }: { tipo?: TipoPublicacion | null }) {
  const esPrestamo = tipo !== 'intercambio';
  const color = esPrestamo ? Colors.badgePrestamo : Colors.badgeIntercambio;

  return (
    <View style={styles.insignia}>
      <Ionicons
        name={esPrestamo ? 'calendar' : 'swap-horizontal'}
        size={13}
        color={color}
      />
      <Text style={styles.texto}>{esPrestamo ? 'Préstamo' : 'Intercambio'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  insignia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    backgroundColor: Colors.card,
    borderRadius: Radio.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  texto: { fontFamily: Fonts.bold, fontSize: 12, color: Colors.text },
});

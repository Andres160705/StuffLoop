import { Feather } from '@expo/vector-icons';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Colors } from '../constants/colors';

interface Props {
  onEditar: () => void;
  onEliminar: () => void;
}

export function BotonesPublicacion({ onEditar, onEliminar }: Props) {
  const confirmarEliminacion = () => {
    Alert.alert(
      'Eliminar publicación',
      '¿Seguro que deseas eliminar este artículo? No se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: onEliminar },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity style={[styles.boton, styles.editar]} onPress={onEditar} activeOpacity={0.8}>
        <Feather name="edit-2" size={15} color={Colors.primary} />
        <Text style={styles.textoEditar}>Editar</Text>
      </TouchableOpacity>

      <TouchableOpacity style={[styles.boton, styles.eliminar]} onPress={confirmarEliminacion} activeOpacity={0.8}>
        <Feather name="trash-2" size={15} color={Colors.error} />
        <Text style={styles.textoEliminar}>Eliminar</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  boton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 10,
    gap: 6,
    borderWidth: 1,
  },
  editar: {
    backgroundColor: '#E6F4F0',
    borderColor: Colors.primary,
  },
  textoEditar: {
    color: Colors.primary,
    fontWeight: '600',
    fontSize: 13,
  },
  eliminar: {
    backgroundColor: '#FCE8E6',
    borderColor: Colors.error,
  },
  textoEliminar: {
    color: Colors.error,
    fontWeight: '600',
    fontSize: 13,
  },
});
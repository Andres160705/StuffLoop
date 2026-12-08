import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { Boton } from '@/components/ui/Boton';
import { signInWithGoogle } from '@/googleAuth';
import { Colors } from '@/constants/colors';
import { Fonts } from '@/constants/fonts';

export default function GoogleButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handlePress = async () => {
    try {
      setLoading(true);

      // Toda la lógica de OAuth vive en @/googleAuth
      // (soporta el flujo implícito y PKCE)
      const resultado = await signInWithGoogle();

      if (resultado.exito) {
        // Redirigir directamente al catálogo
        router.replace('/catalogo');
        return;
      }

      // Error conocido del flujo (Supabase/Google): mostrarlo tal cual
      if (!resultado.cancelado && resultado.mensaje) {
        Alert.alert('No se pudo iniciar sesión', resultado.mensaje);
        return;
      }

      // El navegador cerró sin volver a la app. Lo típico: Supabase no tiene
      // la URL de retorno en su lista blanca y mandó el navegador al Site
      // URL (localhost), que el teléfono no puede alcanzar. Mostramos la
      // URL exacta que falta por agregar.
      Alert.alert(
        'El navegador no volvió a la app',
        'Si tú cerraste la ventana, simplemente vuelve a intentar.\n\n' +
          'Si el navegador quedó en un error de conexión ("no se pudo conectar al servidor"), falta agregar la URL de retorno en Supabase → Authentication → URL Configuration → Redirect URLs:\n\n' +
          resultado.redirectUri +
          '\n\nAgrégalas, guarda y vuelve a intentar el login.',
      );
    } catch (err: any) {
      Alert.alert('Error de autenticación', err.message || 'No se pudo iniciar sesión con Google.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>o continúa con</Text>
        <View style={styles.line} />
      </View>

      <Boton
        titulo="Continuar con Google"
        variante="contorno"
        icono="logo-google"
        colorIcono="#DB4437"
        onPress={handlePress}
        cargando={loading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { width: '100%' },
  dividerRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 18 },
  line: { flex: 1, height: 1, backgroundColor: Colors.border },
  dividerText: { fontFamily: Fonts.medium, marginHorizontal: 12, color: Colors.textSoft, fontSize: 13 },
});

import { Platform } from 'react-native';
import { CATEGORIA_APP_A_DB, CATEGORIA_DB_A_APP } from '../constants/categorias';
import { perfilDesdeUsuario } from '../hooks/use-usuario';
import { supabase } from '../supabase';
import { Objeto, TipoPublicacion } from '../types/objeto';
import { redondearCoordenadas, type Caja } from '../utils/distancia';

// Mapa de modalidades: la app habla "prestamo/intercambio", pero el enum
// `modalidad_objeto` de la tabla solo acepta "prestamo" y "trueque"
const MODALIDAD_APP_A_DB: Record<string, string> = {
  prestamo: 'prestamo',
  intercambio: 'trueque',
};
const MODALIDAD_DB_A_APP: Record<string, string> = {
  prestamo: 'prestamo',
  trueque: 'intercambio',
};

// Traduce una fila de la tabla (columnas reales + enums) a la forma camelCase
// que usa el resto de la app
function normalizarObjeto(item: any): Objeto {
  return {
    ...item,
    // Sin placeholder externo: via.placeholder.com está muerto; si no hay
    // foto, la UI muestra un respaldo propio (components/ObjetoImagen)
    imagenUrl: item.foto_url || item.imagenUrl || '',
    usuarioNombre: item.nombre || item.usuarioNombre || 'Vecino',
    usuarioId: item.id_usuario_propietario || item.usuario_id || item.usuarioId || '',
    condiciones: item.condicion || item.condiciones || '',
    diasMaxPrestamo: item.dias_max_prestamo ?? null,
    creadoEn: item.fecha_publicacion || item.creadoEn,
    tipo: (MODALIDAD_DB_A_APP[item.modalidad] || item.tipo || 'prestamo') as TipoPublicacion,
    estado: item.estado_objeto || item.estado || 'disponible',
    categoria: CATEGORIA_DB_A_APP[item.categoria] || item.categoria || 'Otros',
    zona: item.zona || null,
    latitud: typeof item.latitud === 'number' ? item.latitud : null,
    longitud: typeof item.longitud === 'number' ? item.longitud : null,
  } as Objeto;
}

// Foto local lista para subir (viene de expo-image-picker)
export interface FotoParaSubir {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
  // Base64 del archivo (expo-image-picker con `base64: true`). En Android es
  // la vía de subida: se decodifica a bytes y se sube directo.
  base64?: string | null;
}

/**
 * Decodifica base64 → bytes en JS puro. React Native no garantiza `atob`
 * global, y el fetch de Expo ("winter") solo acepta bodies estándar
 * (string | ArrayBuffer | TypedArray | Blob | FormData) — por eso subimos
 * la foto Android como Uint8Array, que storage-js también pasa intacto
 * (no es "objeto plano": no lo convierte a JSON).
 */
function decodificarBase64(base64: string): Uint8Array {
  const alfabeto = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const tabla: Record<string, number> = {};
  for (let i = 0; i < alfabeto.length; i++) {
    tabla[alfabeto[i]] = i;
  }

  const limpia = base64.replace(/[\r\n\s=]/g, '');
  const bytes = new Uint8Array(Math.floor((limpia.length * 3) / 4));
  let acumulado = 0;
  let bits = 0;
  let indice = 0;
  for (let i = 0; i < limpia.length; i++) {
    const valor = tabla[limpia[i]];
    if (valor === undefined) {
      throw new Error('El base64 de la foto contiene caracteres inválidos.');
    }
    acumulado = (acumulado << 6) | valor;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[indice++] = (acumulado >> bits) & 0xff;
    }
  }
  return indice === bytes.length ? bytes : bytes.subarray(0, indice);
}

export const objetosService = {
  /**
   * Sube una foto (cámara o galería) al bucket "objetos-fotos" de Supabase
   * Storage y devuelve su URL pública, lista para guardar en foto_url.
   */
  async subirFoto(foto: FotoParaSubir): Promise<string> {
    const { data: { user } } = await supabase.auth.getUser();

    const mime = foto.mimeType || 'image/jpeg';
    const extension = mime.split('/')[1] || 'jpg';
    const nombreArchivo = `${Date.now()}.${extension}`;
    const ruta = `${user?.id || 'sin-sesion'}/${nombreArchivo}`;

    // Cuerpo que se le pasa a storage.upload(). En Android NO se puede leer
    // la foto con fetch(file://...): el fetch de Expo responde basura
    // ("File not found") en vez de fallar, y esa basura se subía al bucket
    // como si fuera la foto. Tampoco sirven los bodies personalizados: el
    // fetch de Expo solo acepta tipos estándar ("Unsupported BodyInit
    // type") y storage-js convierte a JSON cualquier objeto plano. La vía
    // que cruza todos los filtros: bytes directos (Uint8Array) del base64
    // que nos da el picker. En iOS/web el fetch → Blob sí funciona
    // (verificado con iPhone real).
    let cuerpo: any;
    if (Platform.OS === 'android') {
      if (!foto.base64) {
        throw new Error('La foto no incluye base64 (el picker debe pedirla con base64: true).');
      }
      cuerpo = decodificarBase64(foto.base64);
    } else {
      const respuesta = await fetch(foto.uri);
      // Blindaje: si el fetch falla, que reviente aquí y NO suba basura
      if (!respuesta.ok) {
        throw new Error(`No se pudo leer la foto del dispositivo (código ${respuesta.status}).`);
      }
      const blob = await respuesta.blob();
      if (!blob || blob.size === 0) {
        throw new Error('La foto seleccionada está vacía o ilegible.');
      }
      cuerpo = blob;
    }

    const { error } = await supabase.storage
      .from('objetos-fotos')
      .upload(ruta, cuerpo, { contentType: mime });

    if (error) {
      console.error('Error al subir la foto:', error);
      throw error;
    }

    const { data } = supabase.storage.from('objetos-fotos').getPublicUrl(ruta);
    return data.publicUrl;
  },

  /**
   * Catálogo con filtros. `caja` (de utils/distancia → cajaAlrededor) prefiltra
   * por latitud/longitud en Supabase; la distancia exacta se calcula después
   * en el cliente (filtrarPorRadio). Con caja, los objetos sin coordenadas
   * quedan fuera (gte/lte no coinciden con null).
   */
  async obtenerObjetos(categoria?: string, busqueda?: string, caja?: Caja | null): Promise<Objeto[]> {
    let query = supabase.from('objetos').select('*');

    if (caja) {
      query = query
        .gte('latitud', caja.latMin)
        .lte('latitud', caja.latMax)
        .gte('longitud', caja.lngMin)
        .lte('longitud', caja.lngMax);
    }

    if (categoria && categoria !== 'Todos') {
      const categoriaDb = CATEGORIA_APP_A_DB[categoria] ?? categoria.toLowerCase();
      query = query.eq('categoria', categoriaDb);
    }

    if (busqueda && busqueda.trim() !== '') {
      query = query.ilike('titulo', `%${busqueda.trim()}%`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error al obtener objetos:', error);
      throw error;
    }

    return (data || []).map(normalizarObjeto);
  },

  /** Solo los objetos publicados por `usuarioId` (pestaña Mi perfil) */
  async obtenerMisObjetos(usuarioId: string): Promise<Objeto[]> {
    const { data, error } = await supabase
      .from('objetos')
      .select('*')
      .eq('id_usuario_propietario', usuarioId)
      .order('fecha_publicacion', { ascending: false });

    if (error) {
      console.error('Error al obtener mis objetos:', error);
      throw error;
    }
    return (data || []).map(normalizarObjeto);
  },

  async obtenerPorId(id: string): Promise<Objeto | null> {
    const { data, error } = await supabase
      .from('objetos')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error(`Error al obtener objeto ${id}:`, error);
      throw error;
    }

    if (!data) return null;
    return normalizarObjeto(data);
  },

  async crearObjeto(nuevoObjeto: Omit<Objeto, 'id' | 'creadoEn' | 'created_at'>): Promise<Objeto> {
    const { data: { user } } = await supabase.auth.getUser();

    const usuarioIdFinal = user?.id || nuevoObjeto.usuarioId || '';
    // El registro con email guarda "nombre" y Google suele guardar "full_name"
    const usuarioNombreFinal =
      user?.user_metadata?.nombre ||
      user?.user_metadata?.full_name ||
      user?.email ||
      nuevoObjeto.usuarioNombre ||
      'Vecino';
    // El objeto se lleva una copia de la ubicación del dueño (para el radio),
    // redondeada a ~100 m por privacidad, y su zona para mostrarla
    const perfil = perfilDesdeUsuario(user);
    const coordenadas = perfil?.coordenadas ? redondearCoordenadas(perfil.coordenadas) : null;

    // Columnas REALES de la tabla objetos (orden del Table Editor):
    // id_objeto (uuid, se omite: Postgres lo genera), id_usuario_propietario
    // (uuid NOT NULL: quién publicó), nombre, categoria (enum), descripcion,
    // condicion, dias_max_prestamo (int), modalidad (enum), estado_objeto
    // (enum), foto_url, fecha_publicacion (timestamptz), id (uuid, default),
    // titulo, propietario_id (uuid), disponible (bool)
    const payload = {
      id_usuario_propietario: usuarioIdFinal || null, // NOT NULL: dueño del objeto
      titulo: nuevoObjeto.titulo,
      descripcion: nuevoObjeto.descripcion,
      categoria: CATEGORIA_APP_A_DB[nuevoObjeto.categoria] ?? nuevoObjeto.categoria.toLowerCase(),
      modalidad: MODALIDAD_APP_A_DB[nuevoObjeto.tipo] || 'prestamo',
      estado_objeto: 'disponible',
      disponible: true,
      condicion: nuevoObjeto.condiciones || '',
      dias_max_prestamo: nuevoObjeto.diasMaxPrestamo ?? null,
      foto_url: nuevoObjeto.imagenUrl,
      fecha_publicacion: new Date().toISOString(),
      propietario_id: usuarioIdFinal || null, // columna espejo que trae la tabla
      nombre: usuarioNombreFinal,
      zona: perfil?.zona || null,
      latitud: coordenadas?.latitud ?? null,
      longitud: coordenadas?.longitud ?? null,
    };

    const { data, error } = await supabase
      .from('objetos')
      .insert([payload])
      .select()
      .single();

    if (error) {
      console.error('Error al crear objeto:', error);
      throw error;
    }

    return normalizarObjeto(data);
  },

  /** Actualiza los campos editables de una publicación existente */
  async actualizarObjeto(
    id: string,
    datos: Partial<{
      titulo: string;
      descripcion: string;
      categoria: string;
      tipo: TipoPublicacion;
      condiciones: string;
      diasMaxPrestamo: number | null;
      imagenUrl: string;
    }>
  ): Promise<Objeto> {
    const payload: Record<string, any> = {};

    if (datos.titulo !== undefined) payload.titulo = datos.titulo;
    if (datos.descripcion !== undefined) payload.descripcion = datos.descripcion;
    if (datos.categoria !== undefined) {
      payload.categoria = CATEGORIA_APP_A_DB[datos.categoria] ?? datos.categoria.toLowerCase();
    }
    if (datos.tipo !== undefined) {
      payload.modalidad = MODALIDAD_APP_A_DB[datos.tipo] || 'prestamo';
    }
    if (datos.condiciones !== undefined) payload.condicion = datos.condiciones;
    if (datos.diasMaxPrestamo !== undefined) payload.dias_max_prestamo = datos.diasMaxPrestamo;
    if (datos.imagenUrl !== undefined) payload.foto_url = datos.imagenUrl;

    const { data, error } = await supabase
      .from('objetos')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      console.error(`Error al actualizar objeto ${id}:`, error);
      throw error;
    }

    return normalizarObjeto(data);
  },

  /** Elimina definitivamente una publicación de la tabla objetos */
  async eliminarObjeto(id: string): Promise<void> {
    const { error } = await supabase
      .from('objetos')
      .delete()
      .eq('id', id);

    if (error) {
      console.error(`Error al eliminar objeto ${id}:`, error);
      throw error;
    }
  },
};

export default objetosService;
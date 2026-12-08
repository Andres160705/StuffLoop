/**
 * HU 11 — Como usuario, quiero publicar un objeto indicando su nombre,
 * descripción, categoría y estado, para que otros usuarios puedan conocer
 * los artículos que tengo disponibles.
 *
 * Criterios de aceptación (Trello):
 *  - Permitir ingresar nombre, descripción, categoría y estado del objeto.
 *  - Validar que los campos obligatorios estén diligenciados.
 *  - El objeto debe aparecer en el catálogo después de publicarlo.
 */
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import PublicarObjeto from '@/app/catalogo/publicar';
import { supabase } from '@/supabase';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));

// Para la pantalla, el servicio se reemplaza por uno falso; para probar el
// guardado en la base de datos se usa el servicio real (sección de abajo)
const servicioReal = jest.requireActual('@/services/objetosService').objetosService;
jest.mock('@/services/objetosService', () => ({
  objetosService: { subirFoto: jest.fn(), crearObjeto: jest.fn() },
}));
const { objetosService } = require('@/services/objetosService');

const router = (global as any).mockRouter;
const galeria = ImagePicker.launchImageLibraryAsync as jest.Mock;
const fotoDePrueba = { uri: 'file:///taladro.jpg', mimeType: 'image/jpeg', base64: 'aG9sYQ==' };

let alerta: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  galeria.mockResolvedValue({ canceled: false, assets: [fotoDePrueba] });
});

// "Publicar objeto" aparece dos veces: título del encabezado y botón (el último)
const botonPublicar = () => screen.getAllByText('Publicar objeto').at(-1)!;

async function escribir(placeholder: string, texto: string) {
  await fireEvent.changeText(screen.getByPlaceholderText(placeholder), texto);
}

describe('HU 11 · Formulario de publicar', () => {
  it('CP-11 muestra los campos de nombre, descripción, categoría y modalidad', async () => {
    await render(<PublicarObjeto />);
    expect(screen.getByText('Título del objeto')).toBeTruthy();
    expect(screen.getByText('Descripción')).toBeTruthy();
    expect(screen.getByText('Categoría')).toBeTruthy();
    expect(screen.getByText('Herramientas')).toBeTruthy();
    expect(screen.getByText('Préstamo')).toBeTruthy();
    expect(screen.getByText('Intercambio')).toBeTruthy();
  });

  it('CP-12 no publica si el formulario está vacío', async () => {
    await render(<PublicarObjeto />);
    await fireEvent.press(botonPublicar());
    expect(alerta).toHaveBeenCalledWith('Campos requeridos', expect.any(String));
    expect(objetosService.crearObjeto).not.toHaveBeenCalled();
  });

  it('CP-13 no publica si falta la descripción', async () => {
    await render(<PublicarObjeto />);
    await escribir('Ej. Taladro Inalámbrico', 'Taladro percutor');
    await fireEvent.press(screen.getByText('Galería'));
    await fireEvent.press(botonPublicar());
    expect(alerta).toHaveBeenCalledWith('Campos requeridos', expect.any(String));
    expect(objetosService.crearObjeto).not.toHaveBeenCalled();
  });

  it('CP-14 con los datos completos publica el objeto y vuelve al catálogo', async () => {
    objetosService.subirFoto.mockResolvedValue('https://supabase.test/foto.jpg');
    objetosService.crearObjeto.mockResolvedValue({ id: 'nuevo' });

    await render(<PublicarObjeto />);
    await escribir('Ej. Taladro Inalámbrico', 'Taladro percutor');
    await fireEvent.press(screen.getByText('Electrónica'));
    await fireEvent.press(screen.getByText('Intercambio'));
    await escribir('Describe tu objeto: estado, accesorios, etc.', 'Funciona bien, incluye brocas');
    await fireEvent.press(screen.getByText('Galería'));
    await fireEvent.press(botonPublicar());

    expect(objetosService.crearObjeto).toHaveBeenCalledWith(
      expect.objectContaining({
        titulo: 'Taladro percutor',
        descripcion: 'Funciona bien, incluye brocas',
        categoria: 'Electrónica',
        tipo: 'intercambio',
        estado: 'disponible',
        imagenUrl: 'https://supabase.test/foto.jpg',
      })
    );
    expect(alerta).toHaveBeenCalledWith('Objeto publicado', expect.any(String));
    // Vuelve al catálogo pidiendo que la lista se recargue
    expect(router.navigate).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: '/catalogo', params: expect.objectContaining({ actualizar: expect.any(String) }) })
    );
  });
});

describe('HU 11 · Guardado en la base de datos', () => {
  it('CP-15 guarda el objeto con las columnas y valores que espera Supabase', async () => {
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({
      data: { user: { id: 'user-123', email: 'carlos@correo.com', user_metadata: { nombre: 'Carlos', zona_barrio: 'Montebello' } } },
    });
    const insert = jest.fn(() => ({
      select: () => ({ single: async () => ({ data: { id: 'nuevo', titulo: 'Taladro percutor' }, error: null }) }),
    }));
    (supabase.from as jest.Mock).mockReturnValue({ insert });

    await servicioReal.crearObjeto({
      titulo: 'Taladro percutor',
      descripcion: 'Funciona bien',
      categoria: 'Electrónica',
      tipo: 'intercambio',
      estado: 'disponible',
      condiciones: '',
      imagenUrl: 'https://supabase.test/foto.jpg',
      diasMaxPrestamo: 7,
      usuarioId: '',
      usuarioNombre: '',
    });

    expect(supabase.from).toHaveBeenCalledWith('objetos');
    const fila = (insert.mock.calls[0] as any)[0][0];
    expect(fila).toMatchObject({
      id_usuario_propietario: 'user-123',
      nombre: 'Carlos',
      titulo: 'Taladro percutor',
      categoria: 'electronica', // enum de la tabla: minúsculas y sin tilde
      modalidad: 'trueque', // la app dice "intercambio", la tabla "trueque"
      estado_objeto: 'disponible',
      disponible: true,
      dias_max_prestamo: 7,
      foto_url: 'https://supabase.test/foto.jpg',
      zona: 'Montebello',
    });
  });

  it('CP-16 si Supabase rechaza el guardado, el servicio devuelve su error', async () => {
    (supabase.auth.getUser as jest.Mock).mockResolvedValue({ data: { user: { id: 'user-123', user_metadata: {} } } });
    jest.spyOn(console, 'error').mockImplementation(() => {});
    (supabase.from as jest.Mock).mockReturnValue({
      insert: () => ({ select: () => ({ single: async () => ({ data: null, error: { message: 'violates not-null constraint' } }) }) }),
    });

    await expect(
      servicioReal.crearObjeto({
        titulo: 'X', descripcion: 'Y', categoria: 'Otros', tipo: 'prestamo', estado: 'disponible',
        condiciones: '', imagenUrl: '', usuarioId: '', usuarioNombre: '',
      })
    ).rejects.toEqual({ message: 'violates not-null constraint' });
  });
});

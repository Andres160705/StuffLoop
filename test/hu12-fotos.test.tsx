/**
 * HU 12 — Como usuario, quiero agregar fotografías de los objetos que
 * publico, para que otros usuarios puedan conocer visualmente su estado.
 *
 * Criterios de aceptación (Trello):
 *  - El sistema debe permitir seleccionar y cargar fotografías del objeto.
 *  - Las fotografías deben mostrarse en la publicación del objeto.
 *  - El sistema debe informar si la fotografía fue cargada correctamente.
 */
import { Alert, Platform } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '@/supabase';

jest.mock('expo-image-picker', () => ({
  launchImageLibraryAsync: jest.fn(),
  launchCameraAsync: jest.fn(),
  requestCameraPermissionsAsync: jest.fn(),
}));

const { objetosService } = jest.requireActual('@/services/objetosService');
const PublicarObjeto = require('@/app/catalogo/publicar').default;

const upload = jest.fn();
const getPublicUrl = jest.fn((ruta: string) => ({ data: { publicUrl: `https://supabase.test/${ruta}` } }));
// "hola" en base64 → bytes [104, 111, 108, 97]
const fotoAndroid = { uri: 'file:///foto.jpg', mimeType: 'image/jpeg', base64: 'aG9sYQ==' };

let alerta: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  (supabase.auth.getUser as jest.Mock).mockResolvedValue({ data: { user: { id: 'user-123', user_metadata: {} } } });
  (supabase.storage.from as jest.Mock).mockReturnValue({ upload, getPublicUrl });
  upload.mockResolvedValue({ error: null });
});
afterEach(() => jest.restoreAllMocks());

/** Cambia el sistema operativo simulado durante una prueba */
function comoSistema(os: 'android' | 'ios') {
  jest.replaceProperty(Platform, 'OS', os);
}

describe('HU 12 · Subida de la foto en Android', () => {
  beforeEach(() => comoSistema('android'));

  it('CP-17 sube los bytes reales de la foto y devuelve su URL pública', async () => {
    const url = await objetosService.subirFoto(fotoAndroid);

    expect(supabase.storage.from).toHaveBeenCalledWith('objetos-fotos');
    const [ruta, cuerpo, opciones] = upload.mock.calls[0];
    expect(ruta).toMatch(/^user-123\/\d+\.jpeg$/); // carpeta del usuario
    expect(cuerpo).toBeInstanceOf(Uint8Array);
    expect(Array.from(cuerpo)).toEqual([104, 111, 108, 97]);
    expect(opciones).toEqual({ contentType: 'image/jpeg' });
    expect(url).toBe(`https://supabase.test/${ruta}`);
  });

  it('CP-18 no sube nada si la foto llega sin base64', async () => {
    await expect(objetosService.subirFoto({ uri: 'file:///foto.jpg' })).rejects.toThrow('no incluye base64');
    expect(upload).not.toHaveBeenCalled();
  });

  it('CP-19 no sube nada si el base64 está dañado', async () => {
    await expect(objetosService.subirFoto({ uri: 'file:///x.jpg', base64: 'ho*la' })).rejects.toThrow('caracteres inválidos');
    expect(upload).not.toHaveBeenCalled();
  });
});

describe('HU 12 · Subida de la foto en iOS', () => {
  beforeEach(() => comoSistema('ios'));

  it('CP-20 lee la foto del teléfono y la sube como archivo', async () => {
    const blob = { size: 2048 };
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, blob: async () => blob })) as any;

    await objetosService.subirFoto({ uri: 'file:///foto.png', mimeType: 'image/png' });

    expect(global.fetch).toHaveBeenCalledWith('file:///foto.png');
    const [ruta, cuerpo, opciones] = upload.mock.calls[0];
    expect(ruta).toMatch(/^user-123\/\d+\.png$/);
    expect(cuerpo).toBe(blob);
    expect(opciones).toEqual({ contentType: 'image/png' });
  });

  it('CP-21 no sube nada si no se pudo leer la foto', async () => {
    global.fetch = jest.fn(async () => ({ ok: false, status: 404 })) as any;
    await expect(objetosService.subirFoto({ uri: 'file:///no-existe.jpg' })).rejects.toThrow('código 404');
    expect(upload).not.toHaveBeenCalled();
  });

  it('CP-22 no sube nada si la foto está vacía', async () => {
    global.fetch = jest.fn(async () => ({ ok: true, status: 200, blob: async () => ({ size: 0 }) })) as any;
    await expect(objetosService.subirFoto({ uri: 'file:///vacia.jpg' })).rejects.toThrow('vacía o ilegible');
    expect(upload).not.toHaveBeenCalled();
  });
});

describe('HU 12 · Aviso al usuario', () => {
  it('CP-23 si Supabase rechaza la foto, la pantalla de publicar lo informa', async () => {
    comoSistema('android');
    upload.mockResolvedValue({ error: { message: 'Bucket not found' } });
    (ImagePicker.launchImageLibraryAsync as jest.Mock).mockResolvedValue({ canceled: false, assets: [fotoAndroid] });

    await render(<PublicarObjeto />);
    await fireEvent.changeText(screen.getByPlaceholderText('Ej. Taladro Inalámbrico'), 'Carpa');
    await fireEvent.changeText(screen.getByPlaceholderText('Describe tu objeto: estado, accesorios, etc.'), 'Para 4 personas');
    await fireEvent.press(screen.getByText('Galería'));
    await fireEvent.press(screen.getAllByText('Publicar objeto').at(-1)!);

    expect(alerta).toHaveBeenCalledWith('Error al publicar', 'Bucket not found');
  });

  it('CP-24 si el usuario no da permiso de cámara, se le informa', async () => {
    (ImagePicker.requestCameraPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    await render(<PublicarObjeto />);
    await fireEvent.press(screen.getByText('Tomar foto'));
    expect(alerta).toHaveBeenCalledWith('Sin permiso', expect.any(String));
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
  });
});

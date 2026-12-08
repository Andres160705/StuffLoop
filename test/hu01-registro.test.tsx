/**
 * HU 1 — Como usuario quiero poder registrarme en la aplicación usando mi
 * correo electrónico y cuenta de Google.
 *
 * Criterios de aceptación (Trello):
 *  - El sistema debe ofrecer botones de registro para email tradicional y Google.
 *  - Si los datos son correctos, el sistema debe crear la cuenta.
 */
import { Alert } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import Register from '@/app/register';
import GoogleButton from '@/components/GoogleButton';
import { supabase } from '@/supabase';
import { signInWithGoogle } from '@/googleAuth';

// El GPS no se usa en estas pruebas: simulamos que el usuario negó el permiso
jest.mock('@/services/ubicacionService', () => ({
  obtenerUbicacionActual: jest.fn(async () => ({ ok: false, motivo: 'permiso' })),
}));
// El flujo real de Google abre un navegador; aquí solo simulamos su resultado
jest.mock('@/googleAuth', () => ({ signInWithGoogle: jest.fn() }));

const router = (global as any).mockRouter;
const signUp = supabase.auth.signUp as jest.Mock;
const google = signInWithGoogle as jest.Mock;

/** Llena el formulario de registro con los valores dados */
async function llenarFormulario(datos: {
  nombre?: string;
  zona?: string;
  correo?: string;
  clave?: string;
  confirmar?: string;
}) {
  if (datos.nombre !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Nombre completo'), datos.nombre);
  if (datos.zona !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Zona o barrio (ej. Montebello)'), datos.zona);
  if (datos.correo !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Correo electrónico'), datos.correo);
  if (datos.clave !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Contraseña'), datos.clave);
  if (datos.confirmar !== undefined)
    await fireEvent.changeText(screen.getByPlaceholderText('Confirmar contraseña'), datos.confirmar);
}

const datosValidos = {
  nombre: 'Carlos Pérez',
  zona: 'Montebello',
  correo: '  carlos@correo.com ',
  clave: 'secreta123',
  confirmar: 'secreta123',
};

let alerta: jest.SpyInstance;
beforeEach(() => {
  jest.clearAllMocks();
  alerta = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

describe('HU 1 · Registro con correo', () => {
  it('CP-01 muestra los botones de registro con correo y con Google', async () => {
    await render(<Register />);
    expect(screen.getByText('Crear cuenta')).toBeTruthy();
    expect(screen.getByText('Continuar con Google')).toBeTruthy();
  });

  it('CP-02 no crea la cuenta si faltan campos', async () => {
    await render(<Register />);
    await fireEvent.press(screen.getByText('Crear cuenta'));
    expect(alerta).toHaveBeenCalledWith('Campos incompletos', 'Llena todos los campos.');
    expect(signUp).not.toHaveBeenCalled();
  });

  it('CP-03 rechaza una contraseña de menos de 6 caracteres', async () => {
    await render(<Register />);
    await llenarFormulario({ ...datosValidos, clave: '123', confirmar: '123' });
    await fireEvent.press(screen.getByText('Crear cuenta'));
    expect(alerta).toHaveBeenCalledWith('Contraseña débil', 'Debe tener al menos 6 caracteres.');
    expect(signUp).not.toHaveBeenCalled();
  });

  it('CP-04 rechaza contraseñas que no coinciden', async () => {
    await render(<Register />);
    await llenarFormulario({ ...datosValidos, confirmar: 'otra-clave' });
    await fireEvent.press(screen.getByText('Crear cuenta'));
    expect(alerta).toHaveBeenCalledWith('Error', 'Las contraseñas no coinciden.');
    expect(signUp).not.toHaveBeenCalled();
  });

  it('CP-05 con datos correctos crea la cuenta en Supabase y entra al catálogo', async () => {
    signUp.mockResolvedValue({ data: { session: { access_token: 't' } }, error: null });
    await render(<Register />);
    await llenarFormulario(datosValidos);
    await fireEvent.press(screen.getByText('Crear cuenta'));

    expect(signUp).toHaveBeenCalledTimes(1);
    const enviado = signUp.mock.calls[0][0];
    expect(enviado.email).toBe('carlos@correo.com'); // sin espacios
    expect(enviado.password).toBe('secreta123');
    expect(enviado.options.data).toMatchObject({ nombre: 'Carlos Pérez', zona_barrio: 'Montebello' });
    expect(router.replace).toHaveBeenCalledWith('/catalogo');
  });

  it('CP-06 si Supabase pide confirmar el correo, avisa y no entra al catálogo', async () => {
    signUp.mockResolvedValue({ data: { session: null }, error: null });
    await render(<Register />);
    await llenarFormulario(datosValidos);
    await fireEvent.press(screen.getByText('Crear cuenta'));
    expect(alerta).toHaveBeenCalledWith('Revisa tu correo', expect.any(String), expect.any(Array));
    expect(router.replace).not.toHaveBeenCalledWith('/catalogo');
  });

  it('CP-07 muestra el error de Supabase si el correo ya está registrado', async () => {
    signUp.mockResolvedValue({ data: { session: null }, error: { message: 'User already registered' } });
    await render(<Register />);
    await llenarFormulario(datosValidos);
    await fireEvent.press(screen.getByText('Crear cuenta'));
    expect(alerta).toHaveBeenCalledWith('No se pudo registrar', 'User already registered');
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('HU 1 · Registro con Google', () => {
  it('CP-08 si Google inicia sesión, entra al catálogo', async () => {
    google.mockResolvedValue({ exito: true, cancelado: false, redirectUri: 'exp://x' });
    await render(<GoogleButton />);
    await fireEvent.press(screen.getByText('Continuar con Google'));
    expect(google).toHaveBeenCalledTimes(1);
    expect(router.replace).toHaveBeenCalledWith('/catalogo');
  });

  it('CP-09 si Google devuelve un error, lo muestra y no entra', async () => {
    google.mockResolvedValue({ exito: false, cancelado: false, mensaje: 'Acceso denegado', redirectUri: 'exp://x' });
    await render(<GoogleButton />);
    await fireEvent.press(screen.getByText('Continuar con Google'));
    expect(alerta).toHaveBeenCalledWith('No se pudo iniciar sesión', 'Acceso denegado');
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('CP-10 si el usuario cierra el navegador, avisa y no se queda cargando', async () => {
    google.mockResolvedValue({ exito: false, cancelado: true, redirectUri: 'exp://x' });
    await render(<GoogleButton />);
    await fireEvent.press(screen.getByText('Continuar con Google'));
    expect(alerta).toHaveBeenCalledWith('El navegador no volvió a la app', expect.any(String));
    // El botón vuelve a mostrarse (no queda el indicador de carga)
    expect(screen.getByText('Continuar con Google')).toBeTruthy();
  });
});

// Utilidades del flujo "¿Olvidaste tu contraseña?" (código por correo).
// Sin imports a propósito: scripts/verificar-auth.mjs lo ejecuta con node.

/** El código del correo: solo dígitos, 6 a 10 (el largo se configura en Supabase) */
export function codigoValido(codigo: string): boolean {
  return /^\d{6,10}$/.test(codigo.trim());
}

/** Mensajes de Supabase Auth (en inglés) que puede ver el usuario en este flujo */
const TRADUCCIONES: { patron: RegExp; texto: (m: RegExpMatchArray) => string }[] = [
  {
    patron: /token has expired or is invalid/i,
    texto: () => 'El código no es válido o ya venció. Pide uno nuevo.',
  },
  {
    patron: /new password should be different/i,
    texto: () => 'La nueva contraseña debe ser distinta a la anterior.',
  },
  {
    patron: /only request this after (\d+) seconds/i,
    texto: (m) => `Por seguridad, espera ${m[1]} segundos antes de pedir otro código.`,
  },
  {
    patron: /rate limit exceeded/i,
    texto: () => 'Se enviaron demasiados correos. Intenta de nuevo en un rato.',
  },
  {
    patron: /password should be at least (\d+) characters/i,
    texto: (m) => `La contraseña debe tener al menos ${m[1]} caracteres.`,
  },
  {
    patron: /invalid format|unable to validate email/i,
    texto: () => 'El correo no tiene un formato válido.',
  },
];

/** Traduce un error de Supabase Auth; si no se conoce, lo devuelve tal cual */
export function traducirErrorAuth(mensaje: string): string {
  for (const { patron, texto } of TRADUCCIONES) {
    const coincidencia = mensaje.match(patron);
    if (coincidencia) return texto(coincidencia);
  }
  return mensaje;
}

// Verificación de src/utils/recuperacion.ts (sin librería de pruebas).
// Uso: node scripts/verificar-auth.mjs
import assert from 'node:assert/strict';
import { codigoValido, traducirErrorAuth } from '../src/utils/recuperacion.ts';

// Código del correo: solo dígitos, 6 a 10 (largo configurable en Supabase)
assert.equal(codigoValido('482913'), true);
assert.equal(codigoValido(' 482913 '), true);
assert.equal(codigoValido('12345'), false);
assert.equal(codigoValido('12345678901'), false);
assert.equal(codigoValido('48a913'), false);
assert.equal(codigoValido(''), false);

// Errores de Supabase en inglés → español
assert.equal(
  traducirErrorAuth('Token has expired or is invalid'),
  'El código no es válido o ya venció. Pide uno nuevo.',
);
assert.equal(
  traducirErrorAuth('New password should be different from the old password.'),
  'La nueva contraseña debe ser distinta a la anterior.',
);
assert.equal(
  traducirErrorAuth('For security purposes, you can only request this after 42 seconds.'),
  'Por seguridad, espera 42 segundos antes de pedir otro código.',
);
assert.equal(
  traducirErrorAuth('Email rate limit exceeded'),
  'Se enviaron demasiados correos. Intenta de nuevo en un rato.',
);
assert.equal(
  traducirErrorAuth('Password should be at least 6 characters.'),
  'La contraseña debe tener al menos 6 caracteres.',
);
assert.equal(
  traducirErrorAuth('Unable to validate email address: invalid format'),
  'El correo no tiene un formato válido.',
);
// Desconocido: se deja tal cual para no esconder la causa real
assert.equal(traducirErrorAuth('Something odd'), 'Something odd');

console.log('verificar-auth: OK');

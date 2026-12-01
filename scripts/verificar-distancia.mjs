// Verificación de src/utils/distancia.ts (sin librería de pruebas).
// Uso: node scripts/verificar-distancia.mjs  (Node 22.6+ / 24: importa .ts directo)
import assert from 'node:assert/strict';
import {
  cajaAlrededor,
  distanciaKm,
  filtrarPorRadio,
  formatearDistancia,
} from '../src/utils/distancia.ts';

const cerca = (a, b, tol) => Math.abs(a - b) <= tol;

// Bogotá → Medellín ≈ 238 km en línea recta
const bogota = { latitud: 4.711, longitud: -74.0721 };
const medellin = { latitud: 6.2442, longitud: -75.5812 };
const d = distanciaKm(bogota, medellin);
assert.ok(d > 235 && d < 242, `Bogotá-Medellín dio ${d}`);
assert.equal(distanciaKm(bogota, bogota), 0);

// La caja contiene el círculo (también en el ecuador / meridiano 0)
const origen = { latitud: 0, longitud: 0 };
const caja = cajaAlrededor(origen, 5);
assert.ok(cerca(caja.latMax - caja.latMin, 0.0899, 0.001), 'alto de la caja');
const grados5km = 5 / 111.32;
for (const p of [
  { latitud: grados5km * 0.999, longitud: 0 },
  { latitud: -grados5km * 0.999, longitud: 0 },
  { latitud: 0, longitud: grados5km * 0.999 },
  { latitud: 0, longitud: -grados5km * 0.999 },
]) {
  assert.ok(
    p.latitud >= caja.latMin && p.latitud <= caja.latMax &&
      p.longitud >= caja.lngMin && p.longitud <= caja.lngMax,
    `punto fuera de la caja: ${JSON.stringify(p)}`,
  );
}
// Lejos del ecuador la caja es más ancha en longitud
const cajaCali = cajaAlrededor({ latitud: 60, longitud: 10 }, 5);
assert.ok(cajaCali.lngMax - cajaCali.lngMin > cajaCali.latMax - cajaCali.latMin);

// Filtrado por radio
const centro = { latitud: 3.45, longitud: -76.53 };
const kmEnGrados = 1 / 111.32;
const itemCerca = { id: 'cerca', latitud: centro.latitud + kmEnGrados, longitud: centro.longitud };
const itemLejos = { id: 'lejos', latitud: centro.latitud + 8 * kmEnGrados, longitud: centro.longitud };
const itemSin = { id: 'sin', latitud: null, longitud: null };

const conRadio = filtrarPorRadio([itemCerca, itemLejos, itemSin], centro, 5);
assert.deepEqual(conRadio.map((o) => o.id), ['cerca']);
assert.ok(cerca(conRadio[0].distanciaKm, 1, 0.02), `distancia cerca: ${conRadio[0].distanciaKm}`);

const todos = filtrarPorRadio([itemLejos, itemSin, itemCerca], centro, null);
assert.deepEqual(todos.map((o) => o.id), ['cerca', 'lejos', 'sin']);
assert.equal(todos[2].distanciaKm, undefined);

const sinCentro = filtrarPorRadio([itemLejos, itemSin, itemCerca], null, 5);
assert.deepEqual(sinCentro.map((o) => o.id), ['lejos', 'sin', 'cerca']);

// Privacidad: los objetos guardan la ubicación del dueño redondeada a ~100 m
const { redondearCoordenadas } = await import('../src/utils/distancia.ts');
assert.deepEqual(redondearCoordenadas({ latitud: 3.451234, longitud: -76.538765 }), {
  latitud: 3.451,
  longitud: -76.539,
});
const original = { latitud: 3.4515, longitud: -76.5325 };
const redondeada = redondearCoordenadas(original);
assert.ok(distanciaKm(original, redondeada) < 0.1, 'el redondeo mueve menos de 100 m');

// Formato
assert.equal(formatearDistancia(0.34), 'a 350 m');
assert.equal(formatearDistancia(1.23), 'a 1,2 km');

// Radio en user_metadata: Supabase BORRA las claves con null, así que
// "Todos" se guarda como 0 (y null/0 se leen como Todos; ausente → defecto)
const { radioDesdeMeta, radioParaMeta } = await import('../src/utils/radio.ts');
assert.equal(radioParaMeta(null), 0);
assert.equal(radioParaMeta(7), 7);
assert.equal(radioDesdeMeta(0, 5), null);
assert.equal(radioDesdeMeta(null, 5), null);
assert.equal(radioDesdeMeta(undefined, 5), 5);
assert.equal(radioDesdeMeta(12, 5), 12);
assert.equal(radioDesdeMeta('x', 5), 5);
assert.equal(radioDesdeMeta(radioParaMeta(null), 5), null);

// Diagnóstico de la copia de nombre/ubicación a los objetos del usuario.
// Sin política UPDATE, PostgREST NO da error: actualiza 0 filas.
const { diagnosticarSincronizacion } = await import('../src/utils/sincronizacion.ts');
assert.equal(diagnosticarSincronizacion(undefined, 3, 3), null);
assert.equal(diagnosticarSincronizacion(undefined, 0, 0), null);
assert.equal(diagnosticarSincronizacion(undefined, 0, 3), 'politica');
assert.equal(diagnosticarSincronizacion('42703', 0, 0), 'columnas');
assert.equal(diagnosticarSincronizacion('PGRST204', 0, 0), 'columnas');
assert.equal(diagnosticarSincronizacion('42501', 0, 3), 'politica');
assert.equal(diagnosticarSincronizacion('08006', 0, 3), 'error');

console.log('verificar-distancia: OK');

-- StuffLoop · Zona visible en objetos + privacidad de ubicación (2026-12-02)
-- Correr en Supabase → SQL Editor (después de 2026-12-01-ubicacion-objetos.sql).

-- 1) Barrio/ciudad del dueño que se muestra en la tarjeta y el detalle
--    (nunca la dirección exacta)
alter table public.objetos
  add column if not exists zona text;

-- 2) Privacidad: redondear a ~100 m (3 decimales) las coordenadas que ya
--    estuvieran guardadas con precisión exacta. La app ya guarda las nuevas
--    redondeadas.
update public.objetos
set latitud = round(latitud::numeric, 3),
    longitud = round(longitud::numeric, 3)
where latitud is not null or longitud is not null;

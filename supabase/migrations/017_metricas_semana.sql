-- Migración 017: métricas semanales agregadas (Search Console y GA4), dic-2026.
--
-- Tabla NUEVA: no cambia ninguna tabla ni dato existente al aplicarse. Solo guarda agregados
-- (consultas de búsqueda, páginas, canales, países, recuentos de eventos): nunca emails, nombres ni ids de usuario.
-- La escribe netlify/functions/metricas-semana.js con la service key (RLS sin políticas).
-- Una fila por semana (lunes) y fuente; volver a ejecutarla la sustituye (idempotente).

CREATE TABLE IF NOT EXISTS metricas_semana (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  semana date NOT NULL,
  fuente text NOT NULL CHECK (fuente IN ('search_console', 'ga4')),
  datos jsonb NOT NULL,
  creado_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (semana, fuente)
);
ALTER TABLE metricas_semana ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON metricas_semana FROM anon, authenticated;

-- Migración 020: testimonios de usuarios (dic-2026). Tabla NUEVA: no cambia nada existente.
-- Solo la usan netlify/functions/testimonio.js y testimonios-publicos.js con la service key (RLS sin políticas).
-- Nada se publica sin consentimiento explícito (consentimiento_at) Y aprobación manual de Lucas (estado = 'aprobado').
-- Se borra con la cuenta (ON DELETE CASCADE) y la persona puede retirarlo cuando quiera.

CREATE TABLE IF NOT EXISTS testimonios (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid NOT NULL UNIQUE REFERENCES profiles(id) ON DELETE CASCADE,
  texto text NOT NULL CHECK (char_length(texto) BETWEEN 20 AND 600),
  nombre_publico text CHECK (nombre_publico IS NULL OR char_length(nombre_publico) <= 30),
  deporte text,
  consentimiento_at timestamptz NOT NULL,
  estado text NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobado', 'rechazado')),
  creado_at timestamptz NOT NULL DEFAULT now(),
  aprobado_at timestamptz
);
CREATE INDEX IF NOT EXISTS testimonios_estado ON testimonios (estado, aprobado_at DESC);
ALTER TABLE testimonios ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON testimonios FROM anon, authenticated;

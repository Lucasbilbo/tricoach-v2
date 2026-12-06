-- Migración 020: registro de envíos de campañas puntuales de email (dic-2026).
--
-- Tabla NUEVA: no cambia ninguna tabla ni dato existente (ni el trigger de profiles).
-- Una fila por (campaña, cuenta): la clave primaria impide enviar dos veces la misma campaña a la misma cuenta.
-- La escribe campana-enero.js con la service key (RLS sin políticas). No guarda emails ni nombres.
-- Si se borra la cuenta, la fila se borra con ella.

CREATE TABLE IF NOT EXISTS campanas_email (
  campana text NOT NULL,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  enviado_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (campana, user_id)
);
ALTER TABLE campanas_email ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON campanas_email FROM anon, authenticated;

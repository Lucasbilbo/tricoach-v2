-- Migración 022: motivos de cancelación de la suscripción (dic-2026). Tabla NUEVA: no cambia nada existente.
-- La escriben stripe-webhook.js (lo que el cliente contesta en el portal de Stripe) y motivo-baja.js (el paso propio
-- de la app antes de ir al portal), siempre con la service key (RLS sin políticas). Solo la lee Lucas (SQL Editor,
-- scripts/motivos-baja.sql). Sin emails ni nombres. Si la persona borra su cuenta, user_id queda NULL y el motivo se conserva.

CREATE TABLE IF NOT EXISTS motivos_baja (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  origen text NOT NULL CHECK (origen IN ('app', 'stripe')),
  motivo text,
  comentario text CHECK (comentario IS NULL OR char_length(comentario) <= 600),
  stripe_subscription_id text,
  creado_at timestamptz NOT NULL DEFAULT now()
);
-- Una fila de Stripe por suscripción (el webhook repite eventos): el segundo intento da 409 y se ignora.
CREATE UNIQUE INDEX IF NOT EXISTS motivos_baja_sub ON motivos_baja (stripe_subscription_id) WHERE stripe_subscription_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS motivos_baja_fecha ON motivos_baja (creado_at DESC);
ALTER TABLE motivos_baja ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON motivos_baja FROM anon, authenticated;

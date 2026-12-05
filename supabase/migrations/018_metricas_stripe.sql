-- Migración 018: agregados diarios de Stripe (ingresos y suscripciones), dic-2026.
--
-- Tabla NUEVA: no cambia ninguna tabla ni dato existente. Solo agregados (importes, recuentos, MRR):
-- nunca emails, nombres ni ids de cliente. La escribe netlify/functions/stripe-diario.js con la service key
-- (RLS sin políticas). Una fila por día (el día anterior, UTC); volver a ejecutarla la sustituye.

CREATE TABLE IF NOT EXISTS metricas_stripe (
  dia date PRIMARY KEY,
  datos jsonb NOT NULL,
  creado_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE metricas_stripe ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON metricas_stripe FROM anon, authenticated;

-- Migración 016: referidos ("invita a un compañero y los dos tenéis 30 días de Pro"), dic-2026.
--
-- Tabla NUEVA y función nueva: no cambia ninguna tabla ni dato existente al aplicarse.
-- Solo las usa netlify/functions/invitacion.js con la service key (RLS sin políticas).
-- El premio es alargar profiles.trial_ends_at (sin tarjeta, sin tocar precios ni Stripe).
--
-- invitado_id pasa a NULL si el invitado borra su cuenta: la fila sigue contando para los topes,
-- así no se pueden ganar meses creando y borrando cuentas.

CREATE TABLE IF NOT EXISTS invitaciones (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  invitador_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  invitado_id uuid UNIQUE REFERENCES profiles(id) ON DELETE SET NULL,
  premio_invitador boolean NOT NULL DEFAULT false,
  creado_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS invitaciones_invitador ON invitaciones (invitador_id);
ALTER TABLE invitaciones ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON invitaciones FROM anon, authenticated;

-- Canje atómico. Devuelve: ok | propia | invalida | no_elegible | ya_canjeada | agotada
CREATE OR REPLACE FUNCTION public.canjear_invitacion(
  p_invitado uuid, p_invitador uuid, p_dias int, p_max_invitados int, p_max_premios int
) RETURNS text
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
DECLARE
  anfitrion public.profiles%ROWTYPE;
  nuevo public.profiles%ROWTYPE;
  premio boolean;
BEGIN
  IF p_invitado = p_invitador THEN RETURN 'propia'; END IF;

  -- El bloqueo de la fila del invitador serializa los canjes de un mismo enlace (topes).
  SELECT * INTO anfitrion FROM public.profiles WHERE id = p_invitador AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN 'invalida'; END IF;

  SELECT * INTO nuevo FROM public.profiles WHERE id = p_invitado AND deleted_at IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN 'no_elegible'; END IF;

  IF EXISTS (SELECT 1 FROM public.invitaciones WHERE invitado_id = p_invitado) THEN RETURN 'ya_canjeada'; END IF;

  -- Solo cuentas nuevas (14 días), sin Pro de pago, con la configuración hecha y posteriores al invitador.
  IF COALESCE(nuevo.plan, 'free') = 'pro'
     OR nuevo.deporte IS NULL
     OR nuevo.created_at IS NULL
     OR nuevo.created_at < now() - interval '14 days'
     OR nuevo.created_at <= anfitrion.created_at THEN
    RETURN 'no_elegible';
  END IF;

  IF (SELECT count(*) FROM public.invitaciones WHERE invitador_id = p_invitador) >= p_max_invitados THEN
    RETURN 'agotada';
  END IF;

  premio := COALESCE(anfitrion.plan, 'free') <> 'pro'
    AND (SELECT count(*) FROM public.invitaciones WHERE invitador_id = p_invitador AND premio_invitador) < p_max_premios;

  INSERT INTO public.invitaciones (invitador_id, invitado_id, premio_invitador) VALUES (p_invitador, p_invitado, premio);

  UPDATE public.profiles
     SET trial_ends_at = GREATEST(COALESCE(trial_ends_at, now()), now()) + make_interval(days => p_dias)
   WHERE id = p_invitado OR (premio AND id = p_invitador);

  RETURN 'ok';
END;
$function$;

REVOKE ALL ON FUNCTION public.canjear_invitacion(uuid, uuid, int, int, int) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.canjear_invitacion(uuid, uuid, int, int, int) TO service_role;

-- Migración 019: de dónde viene cada alta (profiles.origen), dic-2026.
--
-- Columna NUEVA y anulable: no cambia ningún dato existente. La escribe el navegador una sola vez, al crear la
-- cuenta: {utm_source, utm_medium, utm_campaign, ref (dominio de otra web), pagina (ruta nuestra de la que vienes), inv}.
-- Sin datos personales. Después de crear la cuenta no se puede modificar desde el navegador (el trigger
-- profiles_proteger_campos la protege como las demás marcas). Copia de la función de la migración 011 con la columna nueva.
-- Antes de aplicar se hizo copia de profiles en _backup_profiles_20261205 (borrar cuando se compruebe todo).

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS origen jsonb;
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_origen_forma;
ALTER TABLE profiles ADD CONSTRAINT profiles_origen_forma
  CHECK (origen IS NULL OR (jsonb_typeof(origen) = 'object' AND length(origen::text) <= 600));

CREATE OR REPLACE FUNCTION public.profiles_proteger_campos()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.plan := 'free';
    NEW.stripe_customer_id := NULL;
    NEW.messages_today := 0;
    NEW.last_message_date := NULL;
    NEW.ajustes_hoy := 0;
    NEW.ultima_fecha_ajuste := NULL;
    NEW.deleted_at := NULL;
    NEW.created_at := now();
    NEW.trial_ends_at := now() + interval '7 days';
    NEW.trial_aviso_enviado_at := NULL;
    NEW.recuperacion_enviada_at := NULL;
    NEW.capturas_semana := 0;
    NEW.capturas_semana_inicio := NULL;
    NEW.recordatorio_enviado_el := NULL;
    NEW.trial_dia3_enviado_at := NULL;
    NEW.trial_reactivacion_enviada_at := NULL;
  ELSE
    NEW.id := OLD.id;
    NEW.plan := OLD.plan;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
    NEW.messages_today := OLD.messages_today;
    NEW.last_message_date := OLD.last_message_date;
    NEW.ajustes_hoy := OLD.ajustes_hoy;
    NEW.ultima_fecha_ajuste := OLD.ultima_fecha_ajuste;
    NEW.deleted_at := OLD.deleted_at;
    NEW.created_at := OLD.created_at;
    NEW.trial_ends_at := OLD.trial_ends_at;
    NEW.trial_aviso_enviado_at := OLD.trial_aviso_enviado_at;
    NEW.recuperacion_enviada_at := OLD.recuperacion_enviada_at;
    NEW.capturas_semana := OLD.capturas_semana;
    NEW.capturas_semana_inicio := OLD.capturas_semana_inicio;
    NEW.recordatorio_enviado_el := OLD.recordatorio_enviado_el;
    NEW.trial_dia3_enviado_at := OLD.trial_dia3_enviado_at;
    NEW.trial_reactivacion_enviada_at := OLD.trial_reactivacion_enviada_at;
    NEW.origen := OLD.origen;
  END IF;
  RETURN NEW;
END;
$function$;

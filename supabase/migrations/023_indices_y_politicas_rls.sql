-- 023 · Índices que faltan y políticas RLS duplicadas (7-dic-2026)
-- Solo toca tablas de TriCoach (plans, messages, profiles). NO toca training_cycles
-- ni nada que use Coach Dashboard. Las Netlify Functions usan la service key
-- (no pasan por RLS): solo afecta a lo que el navegador lee con el token del usuario.

-- 1. Índices en claves foráneas sin cubrir
CREATE INDEX IF NOT EXISTS plans_cycle_id_idx ON public.plans (cycle_id);
CREATE INDEX IF NOT EXISTS profiles_active_cycle_id_idx ON public.profiles (active_cycle_id);

-- 2. messages: 3 políticas equivalentes -> 1 (y auth.uid() evaluado una sola vez)
DROP POLICY IF EXISTS "Usuario ve sus mensajes" ON public.messages;
DROP POLICY IF EXISTS "usuarios pueden insertar sus mensajes" ON public.messages;
DROP POLICY IF EXISTS "usuarios pueden ver sus mensajes" ON public.messages;
CREATE POLICY "messages_propios" ON public.messages
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- 3. plans: 3 políticas equivalentes -> 1
DROP POLICY IF EXISTS "Users can read own plans" ON public.plans;
DROP POLICY IF EXISTS "Users can update own plans" ON public.plans;
DROP POLICY IF EXISTS "Usuario ve sus planes" ON public.plans;
CREATE POLICY "plans_propios" ON public.plans
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- 4. Copia de seguridad de la migración 019 (verificada el 7-dic: 53/53 filas, columna origen creada)
DROP TABLE IF EXISTS public._backup_profiles_20261205;

# TriCoach AI — Contexto del proyecto

> Última actualización: 5 noviembre 2026 (reactivación del coach)
> Última auditoría: noviembre 2026 (doc "Auditoría TriCoach v2 — noviembre 2026" en el Project)

## ⚡ RENDIMIENTO (7-dic-2026)
- `App.jsx` carga con `lazy` Chat, WeeklyPlan, EditProfile, Progress, SessionDetail, UpgradeModal, WelcomeGuide y Onboarding (bundle inicial 650→498 kB); `/app/assets/*` con caché `immutable` en netlify.toml.

- **Seguridad (7-dic)**: auditoría sin fallos graves. Migración 023 (índices + políticas RLS de `messages`/`plans` unificadas + borra `_backup_profiles_20261205`). CSP solo en modo `Report-Only` en netlify.toml: revisar la consola y pasar a bloqueo cuando esté limpia. Leaked-password protection la activa Lucas en Supabase Auth. Las funciones `casa_*` no son de TriCoach: no tocar.

## 🎯 REVISIÓN PARA VENDER (22 diciembre 2026) — detalle en `tasks/ventas-bitacora.md`
- **Semana de muestra sin registro**: `static/semana.js` (UMD, reglas fijas, sin IA ni datos guardados) se monta en `[data-semana]` en la landing y en `/plan-entrenamiento-personalizado-gratis`. El botón final va a `/app?…&semana=<deporte>_<nivel>_<días 1-7>_<m|t>`; `src/lib/semanaPrevia.js` lo valida, lo guarda y rellena el onboarding. El CTA corto de las guías lleva ahí (`scripts/cta-guias.js`). GA4: `semana_generada`, `semana_a_registro`, `semana_compartida`.
- **Entrar con email**: function `enlace-acceso` (código + enlace de un solo uso con `generate_link` de Supabase Admin, enviado por Resend con `force`; nunca devuelve el código). `Login` lo verifica con `verifyOtp`; el enlace llega como `/app#acceso=<hash>` y lo canjea `App.jsx`. Dentro de Instagram y similares (`navegadorIncrustado.js`) se oculta Google, que ahí está bloqueado.
- **App.jsx**: si el perfil no carga se enseña «Reintentar», nunca el onboarding (pisaría datos). Al salir se vacía el estado. Al volver de pagar se relee el perfil hasta ver el Pro.
- **CTA de las calculadoras (24-dic)**: el bloque `cta-resultado` de cada `calculadora-*` lleva a la semana de muestra (`/plan-entrenamiento-personalizado-gratis?deporte=…&utm_source=calculadora&utm_medium=resultado&utm_campaign=<slug>`), como el CTA corto de las guías; lo exige `calculadoras-cta.test.js`.
- **Pago**: `stripe-webhook` devuelve 500 y avisa si no puede activar Pro (Stripe reintenta); `create-checkout` reutiliza `stripe_customer_id` y devuelve 409 `ya_suscrito` si hay suscripción viva.
- **Handlers**: `exports.handler` nunca declara un tercer parámetro (Lambda pasa ahí su callback; `testimonios-publicos` daba 502 por eso). Para inyectar dobles, exportar `manejar`.
- **Web**: sin insignia BETA ni «Próximamente». El `<nav>` del pie anula en línea la regla `nav {sticky; 64px}` de la cabecera. Nuevas guías de compra: `cuanto-cuesta-trainingpeaks` y `mejores-apps-entrenar-running-triatlon` (precios de terceros comprobados en dic-2026: revisarlos cada trimestre).

## 🚪 MOTIVO DE CANCELACIÓN (7 diciembre 2026)
- Se cancela en el portal de Stripe. Dos fuentes, una tabla `motivos_baja` (**migración 022, pendiente de aplicar por Lucas**): (1) `stripe-webhook` lee `cancellation_details.feedback/comment` de `customer.subscription.updated/deleted` (una fila por suscripción, el 409 se ignora); (2) paso propio en EditProfile ("Quiero cancelar mi suscripción": motivo + texto libre, opcional) → function `motivo-baja`. Ambos avisan a `ALERT_EMAIL` con el motivo. Lectura: `scripts/motivos-baja.sql`. Lógica pura y test: `lib/motivos-baja.js`, `motivos-baja.test.js`. Sin emails ni nombres en la tabla.

## 🔁 HOY PARA RETENER (7 diciembre 2026) — detalle en `tasks/ventas-bitacora.md`
- `Dashboard` crea el plan de la semana en un toque (con resumen de la pasada), `SesionesPendientes` marca sesiones olvidadas (siempre por `completarSesion`), cierre con "Cuéntale al coach", aviso si guardar falla. Lógica pura en `src/lib/hoy.js` (día local del dispositivo, no Madrid: el perfil no tiene zona horaria). Test `hoy.test.js`.

- **Segunda tanda (7-dic)**: nunca cerrar un modal en silencio si guardar falla (`completarSesion` lanza si Supabase da error); semana del ciclo con `semanaDelCiclo` (cycles.js), no `Math.round`; inputs a 16 px en móvil (regla en index.css); `lang="es"` y viewport sin bloqueo de zoom; modales con `role="dialog"` + `useEscape`.

## 🌙 NOCHE DE VENTAS (7 diciembre 2026) — detalle en `tasks/ventas-bitacora.md`
- 9 guías nuevas (FC máxima, 3 días, FTP, tabla de ritmos, objetivos de año, calendario A/B/C, material del primer triatlón, cuánto correr, comparativa entrenador/PDF/app), índice `/guias`, bloque «Para seguir» de enlaces cruzados en 20 páginas, CTA a /app con UTM bajo las calculadoras, `WebApplication` en las 11 calculadoras y cola de Instagram hasta el 15-ene (7 carruseles + 7 Reels).
- Los generadores de Instagram aceptan ids (`python3 scripts/instagram/generar.py <id>…`) para no reescribir los existentes. `enlaces-internos.test.js` falla si una página enlaza a algo inexistente. Una guía nueva sigue el mismo flujo de siempre (redirects, sitemap, llms.txt, landing, `GRUPOS`, `enlazado-guias`, `actualizar-lastmod`).

## 💬 TESTIMONIOS REALES (6 diciembre 2026)
- **Flujo**: `TestimonioCard` (Hoy y Perfil) pide opinión solo si el servidor cuenta ≥4 sesiones marcadas no-descanso (`lib/testimonios.js`). Function `testimonio` (`estado` / `enviar` / `retirar`, usuario del token) guarda en la tabla `testimonios` (**migración 021, pendiente de aplicar por Lucas**) con `consentimiento_at` y estado `pendiente`. Se borra con la cuenta (CASCADE) y la persona puede retirarla.
- **Publicación**: nada sale sin aprobación manual: `scripts/testimonios.sql` (ver pendientes, `UPDATE … estado='aprobado'`). `testimonios-publicos` (GET, solo aprobados, sin ids ni emails) alimenta la sección `#opiniones` de la landing, oculta mientras no haya ninguno. Jamás escribir testimonios a mano ni inventarlos. Cierre de 30 días en localStorage `testimonio_cerrado`. GA4 `testimonio_enviado`. No envía emails.
- **Referidos**: sin cambios de incentivo (ya son 30 días Pro para ambos, sin tocar Stripe); `InvitarCard` ofrece WhatsApp cuando no hay Web Share.

## 🤖 AUTOPILOTO (5 diciembre 2026) — plan en `tasks/plan-autopiloto-2026-12-04.md`
- **Medición solo-agregados**: `metricas-semana` (cron lunes 05:17 UTC; Search Console + GA4 → `metricas_semana(semana, fuente, datos jsonb)`, migración 017), `stripe-diario` (cron 06:37 UTC → `metricas_stripe(dia, datos)`, migración 018; MRR solo cuenta `livemode !== false`, la fila lleva `en_modo_real`), y `profiles.origen` (migración 019; `src/lib/origen.js` guarda la primera visita en sessionStorage sin cookies y `createProfile` la escribe con fallback si la columna no existe). `lib/google-api.js` firma el JWT RS256 con crypto de Node. Env `GOOGLE_SA_JSON` = solo `client_email` + `private_key` (compacto). Nunca sacar emails ni nombres en informes.
- **Límite de 4 KB de variables de entorno en Lambda**: si el deploy de Netlify falla por tamaño, quitar variables sin uso (`VITE_*` que no se usen) o compactar JSONs; el plan no permite limitar ámbitos.
- **Instagram** (`instagram-publicar`, cron `7 17 * * 1,3,5`): cola en `scripts/instagram/carruseles.json` (cada carrusel con `fecha`), imágenes con `scripts/instagram/generar.py` → `static/ig-<id>-<n>.jpg`. Solo publica el de la fecha de hoy (Madrid) y si hoy no hay ya otro post; sin `INSTAGRAM_TOKEN` devuelve "pausado". Env opcionales `INSTAGRAM_USER_ID`, `INSTAGRAM_HOST`. Enlace de la bio: `https://getricoach.com/?utm_source=instagram&utm_medium=bio`. Cuenta: @getricoach (profesional; foto, nombre, bio y enlace puestos por Lucas el 5-dic). Claude no toca el token. **El carrusel se publica en segundo plano** (16-dic): `instagram-publicar` (programada) solo comprueba que hoy toca carrusel y lanza `instagram-publicar-background` (como el Reel); antes publicaba en la propia función y el scheduler la cortaba a los 15 s (499 ×3, sin publicar el 14 y el 16-dic). `?modo=diagnostico|simular` siguen síncronos. El token puede ser de Instagram (graph.instagram.com) o de Facebook/usuario del sistema (graph.facebook.com): con el segundo, `descubrirCuenta` saca el id de la cuenta de `me/accounts → instagram_business_account` (10-dic: el 7-dic fallaba por buscar `user_id` en el host de Facebook).
- **Reels de Instagram** (`instagram-reel`, cron `7 17 * * 2,4,6` → lanza `instagram-reel-background`, que espera el procesado del vídeo): cada carrusel de `carruseles.json` tiene su vídeo `static/ig-reel-<id>.mp4` (vertical 1080×1920, ~33 s, sin música, solo texto; `python3 scripts/instagram/generar-reels.py`, necesita ffmpeg, después de `generar.py`) y se publica el DÍA SIGUIENTE a la fecha del carrusel (media_type REELS, `share_to_feed`). Al añadir un carrusel nuevo hay que generar también su MP4 (el test `instagram-reel.test.js` falla si falta). Avisa por email si falla.
- **IndexNow** (`deploy-succeeded`): tras cada deploy de producción avisa con las URLs del sitemap cuyo `lastmod` es de los últimos 7 días; mantener `lastmod` al día al tocar una página. Clave pública en `static/`.
- **Captura de email en calculadoras**: las 7 `calculadora-*.html` llevan `#sub-box` → `suscribir-plan` con `origen` = ruta.
- **Invitar en "Hoy"**: `InvitarCard variante="hoy"` en Dashboard, solo con ≥1 sesión completada que no sea descanso (`haCompletadoSesion`); cierre de 14 días en localStorage (`invitar_hoy_cerrado`). Evento `invitacion_compartida` con `desde: 'hoy'`.
- **Vigilante** (`vigilante`, cron `43 7 * * *`): avisa por email (`sendAlertEmail` → `ALERT_EMAIL`) si `stripe-diario` lleva >2 días sin escribir, falta la fila semanal de Search Console/GA4 (a partir del martes), la cola de Instagram se queda vacía en los próximos 4 días o falta `INSTAGRAM_TOKEN`. `instagram-publicar` también avisa en el momento si el fallo es del día de publicación. Si todo va bien, no manda nada. Lógica pura `evaluar()` con test.
- **`lastmod` del sitemap automático**: tras tocar cualquier página (`*.html` del sitemap, incluida `landing.html`) ejecutar `node scripts/actualizar-lastmod.js` y subir `sitemap.xml` + `scripts/lastmod-hashes.json`; el test `lastmod-sitemap.test.js` falla si se olvida. Una página nueva: añadirla al sitemap y ejecutar el script (guarda su hash y respeta el lastmod que le pusiste).
- **Campaña de enero (6-dic-2026) — CONSTRUIDA Y APAGADA**: `campana-enero.js` (oferta del plan anual, 119 € frente a 12 × 14,99 €: "ahorras 61 €", sin cupón ni precio nuevo) a Free activos (`cuentasActivas`, prueba acabada, `emails_baja_at` nulo, `bajaUserId`). Triple candado: sin `schedule` en netlify.toml, exige `CAMPANA_ENERO_ENABLED=true` + `EMAILS_ENABLED`, y solo envía del 11 al 25-ene-2027. Una vez por cuenta con la tabla `campanas_email` (**migración 020, aplicada el 6-dic**). `POST ?modo=recuento` con `x-internal-secret` cuenta sin enviar. No escribe a la lista de las guías (consintió contenido, no ofertas). Decidido por Lucas el 6-dic: oferta solo del plan anual (119 €), sin cupón. Test: `campana-enero.test.js`. `limits.test.js` falla desde antes (depende de la fecha).
- **Enlazado del pie** (6-dic): `node scripts/enlazado-guias.js` regenera en las 45 páginas el bloque con todas las guías (entre `guias-hub` marcadores). Guía nueva: añadirla a `GRUPOS` y ejecutarlo, luego `actualizar-lastmod`; `enlazado-guias.test.js` lo exige. Las guías con FAQ visible deben llevar FAQPage.
- **Activación (6-dic-2026)**: medido ~1 de 42 altas marca una sesión; solo 4 de 20 tenían plan en la primera hora. La bienvenida del chat tiene botón "Crear mi plan ahora" (sin teclear "generar"), el aviso de plan listo lleva botón "Ver mi primera sesión" (`cta: 'ver-sesion'`, `Chat` recibe `onNavigate`) y "Hoy" explica la primera sesión mientras ninguna esté completada. Test `activacion-primer-plan.test.js`. Email único `primera-sesion` (cron diario 08:47 UTC, `lib/emails-activacion.js`): altas de 48-72 h con plan y 0 sesiones marcadas, `cuentasActivas`, baja en un clic, registro en `campanas_email` (campaña `primera-sesion-48h`); respeta `EMAILS_ENABLED`; sin variables ni migración nuevas.
- **Guías de triatlón por distancia**: `plan-triatlon-sprint`, `plan-triatlon-olimpico`, `plan-triatlon-70-3`. Sin fechas de carreras sin verificar.
- Copia previa de la migración 019: `_backup_profiles_20261205` (borrar cuando Lucas confirme).

## 🔧 REACTIVACIÓN (5 noviembre 2026) — leer primero
El coach no respondía desde el 15-jun-2026: `claude-sonnet-4-20250514` fue retirado por Anthropic y todas las llamadas fallaban ("Error al responder"). Cambios:
- **Modelos**: `netlify/functions/lib/claude.js` es el ÚNICO sitio con modelos. Free → `claude-haiku-5-5`, Pro → `claude-sonnet-5-5` (env `CLAUDE_MODEL_FREE` / `CLAUDE_MODEL_PRO`). Usar siempre `callClaude()` y `extractText()` (los modelos 5.5 pueden empezar con bloques `thinking`; no aceptan temperature ni prefill). Un test falla si alguien escribe un modelo a mano en una function.
- **Auth**: `netlify/functions/lib/auth.js`. El navegador manda `Authorization: Bearer <token Supabase>` (lo añade `src/lib/api.js` envolviendo fetch) y el userId SALE DEL TOKEN. Server-to-server: `x-internal-secret` = `INTERNAL_API_SECRET` (solo funciones con `allowInternal`). **`x-tricoach-secret` / `VITE_TRICOACH_SECRET` ya no se usan** (se pueden borrar de Netlify). CORS por función (`corsHeaders`), sin `*`.
- **Crons pausados protegidos** con `guardScheduled` (requieren `x-internal-secret`, o `CRONS_ENABLED=true` + invocación del scheduler). Al reactivar los crons, crear `CRONS_ENABLED=true`.
- **health-check** (programada, diaria 07:13 UTC): prueba los modelos y manda email a `ALERT_EMAIL` si fallan (independiente de `EMAILS_ENABLED`). Prueba manual: `POST /.netlify/functions/claude-status` (`?modo=completo&plan=free|pro` hace chat + plan reales) con `x-internal-secret`.
- **Chat**: nunca guarda errores como respuesta del coach; si Claude solo usa `actualizar_perfil` sin texto, `claude.js` hace una segunda llamada con el `tool_result`. `purpose: 'contexto'` = resumen con modelo barato, system fijado en servidor, no cuenta para el límite.
- **Carreras**: `profiles.carreras[].fecha` SIEMPRE ISO `YYYY-MM-DD` (`fechaCarreraISO` en `src/lib/fechas.js`). Las 36 antiguas en texto se convirtieron el 5-nov (copia en `_backup_profiles_carreras_20261105`).
- **Macrociclo**: se crea cuando el perfil tiene `deporte` (tras onboarding). Ciclos activos sin `fecha_carrera` con carrera futura se recalculan solos al cargar (`repararCicloSinCarrera` en App.jsx).
- **Bienvenida**: la primera respuesta tras el onboarding siempre genera el plan, con lo que cuente el usuario como `contexto_semana`.
- **Límites**: `LIMITE_DIARIO` en `src/lib/profiles.js` (Free 10, Pro 20) = `DAILY_LIMIT` de claude.js. Nunca "ilimitados".
- **Onboarding (5-nov-2026)**: 3 pantallas (tú: nombre+deportes+nivel / objetivo: carreras / tu semana: lesiones+disponibilidad). Personalidad `cercano` y coach `Coach` por defecto (se cambian en EditProfile); historial, equipamiento y Strava ya no se piden aquí. `disponibilidad` y `lesiones` ahora SÍ llegan a `generate-plan` (`restriccionesSection`) y a `buildSystemPrompt` (antes se guardaban y se ignoraban).
- **Medición (5-nov-2026)**: `src/lib/analytics.js` (`track()`, sin datos personales) con eventos GA4 `sign_up`, `onboarding_complete`, `first_plan_generated`, `coach_reply`, `strava_connected`, `begin_checkout`, `upgrade_success`, `captura_leida` y, desde el 16-nov, `session_completed` / `first_session_completed` (los lanza `completarSesion`; la primera, una vez por navegador). Consent Mode en `index.html` (analytics denegado hasta aceptar; banner con "Solo esenciales"). La meta de retorno (3 de 10 altas vuelven en 7 días) se mide con `scripts/metricas-activacion.sql` (BD, sin cookies). Marcar los eventos como "key events" en GA4 desde su panel.
- **Prueba Pro (5-nov-2026)**: `profiles.trial_ends_at` (migración 005; default now()+7d solo para filas nuevas, las existentes NULL). `planEfectivo()` (`src/lib/planEfectivo.js` + espejo `functions/lib/plan-efectivo.js`) decide modelo y límite de mensajes. **Strava/Intervals/feedback siguen exigiendo `profile.plan === 'pro'` de pago** (Strava limita a 10 atletas). Precios: 14,99 €/mes · 119 €/año; `create-checkout` solo acepta `STRIPE_PRICE_MONTHLY/ANNUAL`.
- **Borrado de cuenta**: ahora es real (mensajes, planes, ciclos, perfil, usuario de auth; cancela Stripe y revoca Strava). Rechaza (409) entrenadores y atletas del Coach Dashboard. Las 8 cuentas "borradas" antiguas: `scripts/purgar-cuentas-borradas.sql` (a mano, irreversible).
- **Fiabilidad (5-nov-2026)**: (1) `callClaude` se autocura: si el modelo devuelve 404 `not_found_error` (retirado), busca el más reciente de la misma familia en `GET /v1/models`, reintenta y deja `console.error`; el health-check llama con `sinFallback` y SIGUE avisando. Retiradas anunciadas: haiku-5-5 no antes del 7-oct-2027, sonnet-5-5 no antes del 28-sep-2027 (Anthropic avisa por email con ≥60 días a la cuenta de la API: que sea un buzón que se lee). (2) health-check también avisa si ≥3 mensajes y ≥30 % de los de las últimas 24 h no recibieron respuesta (`calcularSinRespuesta` en `lib/salud.js`, deducido de `messages`; excluye usuarios con ≥10 mensajes por el límite diario). (3) `stripe-webhook` usa `lib/stripe-eventos.js`: firma con tolerancia 5 min, `invoice.payment_failed` → alerta a ALERT_EMAIL (no baja a Free), `subscription.deleted/updated` terminal → solo baja a Free si en Stripe no queda ninguna suscripción viva (si Stripe no responde, NO baja y avisa), `subscription.updated` active/trialing → reactiva Pro. **El endpoint del webhook en Stripe debe estar suscrito a `invoice.payment_failed` y `customer.subscription.updated`.** (4) `validarDuracion` vive en `lib/duraciones.js`: a un principiante ya no se le suben las sesiones a los mínimos de fase (antes 80 min de bici) y se limita a 60 min, coherente con el prompt. Las alertas a Lucas usan `sendAlertEmail` (independiente de `EMAILS_ENABLED`); los emails a usuarios siguen apagados.
- **Semana de diagnóstico (5-nov-2026)**: el primer plan de todo usuario sin ≥3 actividades de Strava es de diagnóstico (`buildDiagnosticoUserMessage`). Hasta hoy esa plantilla IGNORABA `disponibilidad`, `lesiones`, `contexto_semana` (lo que el usuario cuenta en la bienvenida) y `nivel`. Ahora `buildBloqueDiagnostico` los añade, pide rodajes suaves (Z1-Z2) en los días sin test (máx. 2 descansos reales) y a los principiantes les quita los tests a máximo esfuerzo. `Dashboard.esSesionTest` excluye las sesiones `suave`. La conversación de bienvenida ahora se guarda en `messages`. `profiles.contexto` tenía por defecto el texto `'null'` (migración 006 pendiente de aplicar); el código ya lo ignora.

## 💶 EMBUDO DE PAGO (11 noviembre 2026) — plan completo en `tasks/plan-ventas.md`
- **Checkout**: el navegador manda `plan: 'monthly' | 'annual'` y `create-checkout` elige el precio (`STRIPE_PRICE_MONTHLY/ANNUAL`). `VITE_STRIPE_PRICE_*` ya no se usan (se pueden borrar de Netlify). Tras pagar o cancelar se vuelve a `<origen>/app` (`?upgrade=success`), nunca a la raíz: la raíz es la landing y ahí no se medía `upgrade_success` ni se confirmaba la compra.
- **Oferta de Pro**: se enseña a todo el que no paga (`profile.plan !== 'pro'`), también durante la prueba. `planEfectivo()` sigue decidiendo solo modelo y límite de mensajes.
- **Fin de prueba**: `TrialBanner` en "Hoy" (`src/lib/estadoPrueba.js`): avisa los últimos 3 días y, al caducar, durante 14 días (se puede cerrar; `localStorage.trial_fin_visto`).
- **Strava en el perfil**: solo `StravaConnect` (App.jsx). El formulario de credenciales por usuario de EditProfile se eliminó (modelo descartado).
- `profiles.stripe_subscription_id` NO existe; solo `stripe_customer_id`.

## ✉️ EMAILS, CRONS Y PORTAL (12 noviembre 2026)
- **Variables necesarias en Netlify**: `EMAILS_ENABLED=true` (emails a usuarios) y `CRONS_ENABLED=true` (crons). Sin ellas las functions programadas no hacen nada. **Migración 007** obligatoria (marcas de envío + `trial_ends_at` protegido en el trigger `profiles_proteger_campos`); sin ella `trial-reminder` y `recuperacion-altas` fallan sin enviar nada.
- **Crons activos**: `auto-plans` (lunes 03:00 UTC; ahora Pro de pago **y cuentas en prueba**, `filtroPlan()`), `trial-reminder` (diario 08:23 UTC; un email por cuenta cuando quedan <48 h de prueba; marca `trial_aviso_enviado_at`), (`recuperacion-altas`, el envío único del 13-nov, se borró el 3-dic; la columna `recuperacion_enviada_at` se conserva). `weekly-report` y `thursday-reminder` siguen pausados.
- **Plantillas** de bienvenida Pro y de la prueba: `netlify/functions/lib/emails-usuario.js` (enlace siempre a `https://getricoach.com/app`, nombre escapado, pie con baja).
- **Portal de Stripe**: `create-portal.js` + botón "Gestionar suscripción" en EditProfile (solo `plan === 'pro'` con `stripe_customer_id`). Requiere activar el portal de clientes en Stripe.
- **`lib/supa.js`**: cliente REST mínimo de Supabase para functions nuevas (`supa(method, path, body)` → `{ ok, status, data }`).

## 📸 CAPTURA DEL ENTRENO Y STRAVA CERRADO A NUEVOS (12 noviembre 2026)
- **Por qué**: la API Policy de Strava (1-jun-2026, §5.3) prohíbe usar sus datos con IA, incluido meterlos en el contexto de un modelo. La app no puede crecer por Strava ni pedir más plazas. **Decisión de Lucas**: quien ya está conectado sigue igual; no se admiten conexiones nuevas; Strava no se vende.
- **Strava**: `StravaConnect` solo pinta el estado conectado (+ desconectar, con aviso de que no se puede reconectar); sin token devuelve `null` y App.jsx no enseña el bloque "Integraciones". No reintroducir el botón de conectar ni mencionar Strava en landing, guías, modal Pro, avisos o emails (lo comprueba `captura.test.js`). `strava-*` functions siguen vivas para los conectados.
- **Captura**: en `ModalCompletarSesion`, "Subir captura del entreno" → `src/lib/captura.js` reduce la imagen (JPEG, lado máx. 1568) → `analizar-captura.js` → Claude lee duración, distancia y FC media y devuelve un comentario frente a lo planificado. Los campos se rellenan y **el usuario los revisa antes de guardar** (sigue pasando por `completarSesion`). Lógica pura y prompt en `functions/lib/captura.js` (valida rangos; el texto de la imagen son datos, no instrucciones).
- Cada captura **cuenta como un mensaje del día** (misma RPC `increment_messages_today`; `DAILY_LIMIT` duplicado con test de paridad). La imagen no se guarda ni se registra. Evento GA4 `captura_leida`.
- **Qué vende Pro ahora**: coach avanzado, 20 mensajes al día, plan nuevo cada lunes (auto-plans) e Intervals.icu. La captura está en Free y Pro.
- **Siguiente fuente de datos automática**: app nativa con Apple Health / Health Connect. Garmin directo exige solicitar como organización; Intervals.icu ya no sirve de puente para datos de Garmin ni de Strava.

## 🔁 INTERVALS SIN DUPLICADOS (19 noviembre 2026)
- **Qué pasó**: regenerar el plan (`forzar`, PATCH sobre la misma fila) volvía a enviar TODAS las sesiones a Intervals sin borrar las anteriores, y el botón "Enviar a Intervals" de Hoy creaba otro evento con otro nombre. El Garmin recibía cada sesión dos veces (visto el 20-nov: "Fuerza general y core — 50min" ×2). Además `plans.intervals_event_ids` no existía (el PATCH fallaba en silencio): **migración 013** ya aplicada.
- **Cómo**: `netlify/functions/lib/intervals-sync.js`. Cada evento de TriCoach lleva `external_id = tricoach-<planId>-<dia>`; antes de enviar (generate-plan e `intervals.js` POST) se borran los eventos de TriCoach de esos días (`esEventoTriCoach`: external_id `tricoach-…` o el nombre antiguo `"… — NNmin"` / `"… — TriCoach"`). Las sesiones del Coach Dashboard (nombres con " · ", `coach_sessions.intervals_event_id`) NO se tocan nunca. Si no se puede listar el calendario, se envía igual y queda `console.error`.
- **Envío con espera**: `generate-plan` espera al sync de Intervals (tope 8 s; limpieza 3 s + envío 5 s) en vez de lanzarlo en segundo plano, para que la function no se congele a medias. Si falla, el plan ya está guardado y queda `console.error`.
- **Regla**: una cuenta de pruebas no puede compartir `intervals_athlete_id` con la principal (la de yahoo lo compartía; credenciales quitadas). **Migración 014** (índice único parcial sobre `profiles.intervals_athlete_id`) aplicada el 20-nov.
- Test: `intervals-sync.test.js`.

## 🚫 BAJA DE EMAILS (13 noviembre 2026)
- **Por qué**: el pie decía "responde y te damos de baja", pero la baja era manual y solo `session-reminder` respetaba una marca. Una persona respondió "no quiero más correos" al email de recuperación.
- **Cómo**: `profiles.emails_baja_at` (**migración 012, aplicar ANTES de fusionar**: las consultas de los crons usan la columna). Enlace firmado (HMAC del userId con `INTERNAL_API_SECRET`, `lib/baja.js`) → `baja-emails.js` (GET enseña botón; POST aplica; también vale el "un clic" de `List-Unsubscribe-Post`). Aplica `emails_baja_at` y `recordatorios_email=false`.
- **Emails**: los pies llevan el marcador `{{BAJA_URL}}`; `sendEmail(..., { bajaUserId })` lo sustituye y añade las cabeceras `List-Unsubscribe`. Sin secreto o sin userId cae a `mailto:`. Al crear un email nuevo a usuarios: pasar `bajaUserId`, filtrar `emails_baja_at=is.null` y usar `PIE_BAJA`. Los de Stripe (pago) quedan fuera.
- **Filtran**: trial-dia3, trial-reminder, trial-reactivacion, session-reminder, weekly-report y el "plan listo" de generate-plan (si no puede comprobarlo, NO envía). Test: `baja-emails.test.js`.

## ⭐ QUÉ GANA PRO (12 noviembre 2026) — "en Free el coach te dice qué hacer; en Pro además mira lo que haces"
| | Free | Pro (de pago o en prueba) |
|---|---|---|
| Capturas de entreno | 2 por semana | Sin tope semanal |
| Plan semanal | Lo genera el usuario | Llega solo cada lunes (`auto-plans`) |
| Revisión semanal por email | No | Domingos 19:00 UTC (`weekly-report`) |
| Modelo / mensajes al día | Haiku / 10 | Sonnet / 20 |
| Intervals.icu | No | Sí (solo Pro de pago) |
- **Tope semanal de capturas**: `LIMITE_SEMANAL_FREE = 2` en `functions/lib/captura.js` (espejo en `src/lib/captura.js`, test de paridad). Semana = lunes a domingo en Madrid. **Migración 008**: columnas `capturas_semana` / `capturas_semana_inicio`, RPC `registrar_captura` y campos protegidos en el trigger. `analizar-captura` corta ANTES de llamar a Claude y suma solo si la lectura sale bien; sin la migración funciona sin tope semanal (deja `console.error`). Cada captura sigue contando como mensaje del día.
- **Modal**: enseña las capturas que quedan; a 0, oferta de Pro (cierra el modal antes de abrir `UpgradeModal`, que tiene z-index menor).
- **`weekly-report`**: solo Pro y prueba Pro; ya no existe la versión Free ni se registran emails en los logs. `thursday-reminder` sigue pausado.
- Al tocar lo que incluye cada plan, actualizar a la vez: landing (listas, nota y FAQ + JSON-LD), `llms.txt`, `UpgradeModal`, `TrialBanner`, `EditProfile`, `Chat` y `lib/emails-usuario.js` (`pro-beneficios.test.js` lo comprueba).

## 📈 PLAN DE VENTAS nov-2026 → feb-2027 (16 noviembre 2026) — lo ejecuta Claude
- **Plan vigente**: `tasks/plan-ventas-2026-11-16.md` (copia en el Project "Tricoach AI"). **Bitácora**: `tasks/ventas-bitacora.md` — leerla al empezar y apuntar al terminar cada sesión de ventas. `tasks/plan-ventas.md` es solo el histórico del embudo de pago.
- **Marco decidido por Lucas**: 0 € de presupuesto (solo orgánico); autonomía total de Claude sobre repo, Netlify y Supabase con informe semanal; canales: web/SEO, emails a usuarios, redes de la marca y emails a clubes y entrenadores (foros y Reddit no); mercado: contenido evergreen, herramientas y redes para todo el español (España + Latinoamérica), guías por carrera y clubes España primero; precios sin tocar.
- **Cómo se trabaja**: rama → `npm test && npm run build` en verde → PR → fusionar (Netlify despliega solo). Un cambio por commit. Sin cifras de usuarios, testimonios ni afirmaciones de producto inventadas. Fechas de carreras siempre verificadas en la web oficial; títulos sin año.
- **Herramienta gratuita**: `calculadora-zonas-pulso.html` (17-nov) es una página como las guías, con JS inline; se cuenta como guía en los tests. Evento GA4 `herramienta_usada`.
- **Guía nueva**: `<slug>.html` en la raíz + par de redirects en `netlify.toml` + `sitemap.xml` + `static/llms.txt` + enlace desde la landing (`guias-seo.test.js` y `landing-afirmaciones.test.js` lo comprueban). Vocabulario neutro (vale para España y Latinoamérica); no marcar el contenido evergreen como solo España.
- **Emails**: antes de crear o ampliar uno, contar a quién llega sumando todos los crons y usar `cuentasActivas` (`lib/actividad.js`), `bajaUserId` y `emails_baja_at=is.null`.
- **Informes**: solo agregados, nunca emails ni nombres.
- **`/precios`** (`precios.html`, 26-nov): Free vs Pro, mensual/anual y prueba; si cambia lo que incluye cada plan, actualizarla también (mismo criterio que la landing).

## 🤝 REFERIDOS (3 diciembre 2026) — motor F
- **Premio**: cuenta nueva (≤14 días, con onboarding) que llega con `/app?inv=<código>` → +30 días de prueba Pro (`trial_ends_at`, sin tarjeta, sin tocar precios ni Stripe). Quien invita, si no es Pro de pago, +30 días por cada una de las 3 primeras. Máx. 30 canjes por enlace. No incluye Intervals.icu (sigue exigiendo Pro de pago).
- **Piezas**: `lib/invitacion.js` (código = userId + HMAC de `INTERNAL_API_SECRET`; topes), function `invitacion.js` (`enlace` / `canjear`, userId del token), RPC atómica `canjear_invitacion` y tabla `invitaciones` (**migración 016, aplicada el 3-dic**; RLS sin políticas; `invitado_id` queda NULL si borra la cuenta y sigue contando). Frontend: `src/lib/invitacion.js` (localStorage `tricoach_inv`), `InvitarCard` en Perfil, aviso en Login. GA4 `invitacion_compartida`, `invitacion_canjeada`.
- Si cambian los topes, actualizar Términos (§3), `/clubes` y el test `invitaciones.test.js`.
- No manda ningún email. `trial-dia3` solo escribe a altas de <6 días (una prueba alargada volvía a caer en su ventana).

## ✉️ CLUBES (3 diciembre 2026): sin email en frío
- El art. 21 de la LSSI prohíbe el email comercial no solicitado ni autorizado, también a direcciones profesionales. **No se construye ni se envía el correo a clubes del plan.** El canal es entrante: página `/clubes` (cuenta propia → enlace de invitación → compartirlo con el club). Solo se escribe a un club que lo haya pedido.

## 📬 CAPTURA DE EMAIL EN GUÍAS (27 noviembre 2026) — motor B del plan de ventas
- **Tabla `suscriptores_plan`** (migración 015, YA aplicada; tabla nueva, RLS sin políticas: solo la service key). Estados `pendiente` → `confirmado` → `baja`; índice único sobre `lower(email)`. Quien está de baja no se reactiva, ni con un enlace viejo ni volviendo a dejar su email.
- **Flujo**: formulario en la guía → `suscribir-plan` (público, CORS, campo trampa `website`, respuesta siempre `ok`, reenvío mínimo cada 10 min) → email de confirmación (`force`, es transaccional) → `suscripcion?a=confirmar|baja` (GET enseña botón, POST aplica). Enlaces firmados con HMAC de `INTERNAL_API_SECRET` (`lib/suscripcion.js`), distintos de la baja de usuarios (`lib/baja.js`).
- **Formulario** (`.sub-box`, evento GA4 `suscripcion_solicitada`): en todas las guías (no en herramientas `calculadora-*` ni `/precios`), (las tres que faltaban, desde el 3-dic). Las guías nuevas lo llevan de serie si se generan desde la plantilla de `cadencia-al-correr`.
- **Secuencia (1-dic-2026)**: cron `secuencia-guias` (diario 10:07 UTC, `guardScheduled`, respeta `EMAILS_ENABLED`). 4 emails a `estado=confirmado`: día 0, 3, 6 y 10 desde `confirmado_at` (`lib/emails-secuencia.js`; solo cita páginas propias y lo que el producto hace). Nunca dos el mismo día. Cada envío se reserva antes (`PATCH … secuencia_n=eq.N` con retorno) y se devuelve si Resend falla. Baja: `urlAccion('baja', id)` pasada a `sendEmail(..., { bajaUrl })` (cabeceras `List-Unsubscribe`). No usa `cuentasActivas`: son personas sin cuenta; solo reciben los 4 emails tras confirmar. Máx. 50 por ejecución. Test: `secuencia-guias.test.js`. Al 1-dic la lista estaba vacía (0 suscriptores).

## 🔕 RECORDATORIO SOLO A CUENTAS ACTIVAS (16 noviembre 2026)
- **Qué pasó**: el email de recuperación dio 7 días de prueba a 27 cuentas dormidas; `auto-plans` (que incluye cuentas en prueba) les generó plan el lunes, y con plan pasaban a recibir `session-reminder` cada día sin haber vuelto a la app.
- **Regla**: `session-reminder` solo escribe a cuentas con actividad en los últimos 14 días (`cuentaActiva`): alta reciente, haber escrito al coach, o alguna sesión marcada como hecha en el plan de esta semana o la anterior. **Tener plan no cuenta como actividad**: lo genera el cron. Si no puede leer la actividad, no envía nada.
- **Lección**: antes de añadir o ampliar un email automático, comprobar a quién le llega sumando TODOS los crons (plan automático → plan listo → recordatorio diario → secuencia de prueba). Conceder una prueba a una cuenta la mete en toda la secuencia.
- **Misma regla en la secuencia de prueba** (decisión de Lucas, 16-nov): `trial-dia3`, `trial-reminder` y `trial-reactivacion` filtran con `cuentasActivas()` de `lib/actividad.js`. Una alta nueva recibe la secuencia entera (su alta cuenta como actividad 14 días); una cuenta antigua a la que se le concede prueba solo si vuelve a usar la app. Al crear un email automático nuevo, pasar los candidatos por `cuentasActivas()` y no enviar si devuelve `ok: false`.
- **`auto-plans` (decidido 24-nov-2026)**: Pro de pago siempre; cuentas solo en prueba únicamente si pasan `cuentasActivas()` (`filtrarPorActividad`). Si no se puede leer la actividad, solo Pro de pago. El log incluye `dormidas_omitidas`.

## ⏸ PAUSA DEL 29 octubre 2026 (parcialmente levantada el 12-nov: ver sección anterior)
Estado en que quedaron las automatizaciones durante la pausa:
- **Crons desactivados**: se han quitado de `netlify.toml` los schedules de `weekly-report` (dom 19:00 UTC), `thursday-reminder` (jue 17:00 UTC) y `auto-plans` (lun 03:00 UTC). Las funciones siguen existiendo, solo no se disparan solas.
- **Emails desactivados por defecto** (Resend): interruptor `EMAILS_ENABLED` en `netlify/functions/lib/email.js`. Sin la variable `EMAILS_ENABLED=true` en Netlify no sale ningún email: informe semanal, recordatorio del jueves, "plan listo" y bienvenida de Stripe (el pago y la activación Pro siguen funcionando igual).
- **Cómo reactivar**: (1) restaurar los 3 bloques `[functions."..."] schedule` (valores en el comentario de `netlify.toml`); (2) crear `EMAILS_ENABLED=true` en las variables de entorno de Netlify; (3) `git push origin main`.
- El Coach Dashboard no tiene tareas programadas; Supabase no tiene pg_cron ni edge functions.
- Tests: 7 archivos fallan en entornos sin `.env` (variables VITE_*) y un test de `systemPrompt` depende de la fecha actual; ya fallaban antes de la pausa.

## Qué es esto
Entrenador IA conversacional para triatletas, runners y atletas de Hyrox hispanohablantes.
App web React + Vite, backend Netlify Functions, base de datos Supabase.
Freemium: Free (10 msg/día, 2 capturas de entreno por semana, plan que genera el propio usuario) / Pro (14,99€/mes o 119€/año: modelo avanzado, 20 msg/día, capturas sin tope semanal, plan nuevo cada lunes, revisión semanal por email). Cuentas nuevas: 7 días de prueba Pro sin tarjeta.
El coach sabe lo que entrena el usuario por el check-in de la sesión (hecho, esfuerzo, notas) y por la captura del entreno (el usuario sube el pantallazo del reloj y Claude lee duración, distancia y pulso; la imagen no se guarda). Strava ya no admite conexiones nuevas ni se vende (ver sección del 12-nov-2026).

## Stack
- Frontend: React + Vite (JavaScript, NO TypeScript)
- Auth + DB: Supabase (URL: https://luqpjgzpydquqturgjmt.supabase.co) — RLS activado
- Backend: Netlify Functions (CommonJS — require/exports.handler, NUNCA import/export)
- Tests: Vitest — **823 tests pasando** (75 archivos, cargan sin .env) + Playwright E2E (3 specs)
- Deploy: Netlify (producción: https://getricoach.com — la app vive en `/app`; `tricoach-v2.netlify.app` sigue como alias)
- Pagos: Stripe (checkout + webhooks)
- Email: Resend (coach@getricoach.com)

## Reglas críticas — leer siempre antes de tocar código

### Netlify Functions
- CommonJS SIEMPRE: `const x = require('x')` y `exports.handler = async (event) => {}`
- NO usar @supabase/supabase-js — usar REST API con https nativo
- Autenticar SIEMPRE con `authenticate(event, { cors, bodyUserId })` de `./lib/auth` y usar `auth.userId` — **TODAS las funciones sin excepción** (nunca fiarse del userId del body)
- Validar UUID antes de usar en queries: `const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i` — añadido en todas las funciones que reciben userId/planId
- El modelo de Claude nunca viene del frontend: se elige en `lib/claude.js` con `modelFor(profile.plan)` (o `cheapModel()` para tareas internas). Ver sección REACTIVACIÓN.
- No usar console.log en producción — solo console.error para errores reales

Template mínimo para nueva función:
```javascript
const { authenticate, corsHeaders } = require('./lib/auth');

exports.handler = async (event) => {
  const CORS = corsHeaders(event);
  if (event.httpMethod === 'OPTIONS') return { statusCode: 200, headers: CORS, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers: CORS, body: 'Method Not Allowed' };
  let parsed;
  try { parsed = JSON.parse(event.body || '{}'); } catch { return { statusCode: 400, headers: CORS, body: JSON.stringify({ error: 'JSON inválido' }) }; }
  const auth = await authenticate(event, { cors: CORS, bodyUserId: parsed.userId });
  if (!auth.ok) return auth.response;
  const userId = auth.userId; // del token de Supabase, nunca del body
  // ...
};
```

### Rate limiting (claude.js)
El límite de mensajes usa una RPC atómica de Postgres para evitar race conditions:
```
POST /rest/v1/rpc/increment_messages_today
{ p_user_id, p_limit, p_today }
→ retorna nuevo contador, o -1 si límite alcanzado
```
**Función SQL requerida en Supabase** (ejecutar una vez en SQL Editor):
```sql
CREATE OR REPLACE FUNCTION increment_messages_today(p_user_id uuid, p_limit int, p_today text)
RETURNS int LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE new_count int;
BEGIN
  UPDATE profiles
  SET messages_today = CASE WHEN last_message_date::text = p_today THEN messages_today + 1 ELSE 1 END,
      last_message_date = p_today::date
  WHERE id = p_user_id AND (last_message_date::text != p_today OR messages_today < p_limit)
  RETURNING messages_today INTO new_count;
  RETURN COALESCE(new_count, -1);
END; $$;
GRANT EXECUTE ON FUNCTION increment_messages_today TO service_role;
```

### Código compartido frontend ↔ functions — patrón espejo + paridad
`src/lib` es ESM (Vite) y `netlify/functions` es CommonJS (zisi) — **no pueden importar el mismo archivo**. La lógica compartida vive duplicada deliberadamente con un test de paridad que rompe si divergen:

| Lógica | Canónico (ESM) | Espejo (CJS) | Test de paridad |
|---|---|---|---|
| Umbrales wellness ATL/TSB/HRV | `src/lib/wellness.js` | `netlify/functions/lib/wellness.js` | `wellness.test.js` |
| Volumen real (`calcularVolumenReal`) | `src/lib/volumen.js` | `netlify/functions/lib/volumen.js` | `volumen.test.js` |
| Idempotencia generate-plan | — | `netlify/functions/lib/planes.js` | `planes-idempotencia.test.js` |

Reglas: si tocas un lado, toca el otro (el test de paridad te lo recordará). `netlify/functions/lib/` NO se despliega como functions (no crear `lib.js` ni `index.js` ahí). Las functions lo requieren con ruta relativa `require('./lib/...')`.

### Idempotencia de generate-plan (junio 2026)
- Antes de generar, comprueba si ya existe plan para `(user_id, semana)`:
  - existe y sin `forzar` → devuelve el existente con `{ ya_existe: true }` **sin llamar a Claude**.
  - existe y con `forzar: true` → genera y hace PATCH sobre la fila existente (conserva el id).
- `forzar: true` se usa en: regeneración explícita del usuario (WeeklyPlan `handleGenerarPlan`) y migración de formato antiguo (App.jsx). El auto-regen del jueves y el cron auto-plans van sin forzar.
- **Migración 003 EJECUTADA** ✅ (verificado vía REST 10-jun-2026: 0 duplicados sobre 30 planes) — `UNIQUE (user_id, semana)` activo en producción.

### Generación automática semanal — auto-plans.js (Fase 1, junio 2026)
- **Cron**: lunes 03:00 UTC (`0 3 * * 1` en netlify.toml) = 04:00/05:00 Madrid — fuera de la ventana de peligro DST (domingo 22-24h UTC).
- **Flujo por usuario elegible** (Pro + `training_cycle` activo + no borrado): `syncUsuario()` de strava-sync (adherencia fresca, bloqueante) → POST interno a generate-plan con `fechaInicio` explícito (lunes Madrid de `lib/fechas.js`) y SIN `forzar` (si el plan ya existe → `ya_existe`, coste cero).
- **Camino interno de generate-plan**: header `x-internal-secret` === env `INTERNAL_API_SECRET`. Solo en ese camino y tras guardar con éxito: email Resend "Tu plan de esta semana está listo 🏃" (`lib/email.js`) y limpieza de `profiles.contexto_proxima_semana` si se consumió. Sin el header válido, generate-plan se comporta exactamente como siempre.
- **Degradación**: el orquestador envía también `x-tricoach-secret` como fallback — si `INTERNAL_API_SECRET` no existe aún en Netlify, los planes se generan igual (sin email ni limpieza de nota). Si la migración 004 no está ejecutada, el cron funciona sin notas (catch del 42703).
- **Notas del usuario**: card "Notas para la próxima semana" en WeeklyPlan (vista próxima semana) → `profiles.contexto_proxima_semana` → el cron la pasa como `contexto_semana` y se limpia tras usarla (lo temporal no sangra a semanas futuras).
- **Resumen en logs**: `[auto-plans] semana=… elegibles=N generados=X ya_existian=Y pendientes=W fallos=Z` — "pendientes" = generaciones disparadas cuya respuesta no llegó dentro del presupuesto de ~20s del orquestador (la petición ya está entregada; generate-plan termina por su cuenta).

#### Fase 1 — puesta en marcha completada ✅ (10 junio 2026)
- `INTERNAL_API_SECRET` creada en Netlify y verificada en producción (smoke: `ya_existe` en ~2s solo con `x-internal-secret`).
- Migración 004 aplicada y verificada vía REST (columna `contexto_proxima_semana` existe).
- Prueba end-to-end del orquestador ejecutada en local contra producción: `elegibles=2 ya_existian=1 pendientes=1` → plan real generado con contexto de macrociclo + email Resend entregado y **HTML verificado en bandeja real** (render correcto). Primer cron real: lunes 15 junio 03:00 UTC.

#### Cómo probar el orquestador
- **Local**: `netlify dev` en una terminal y `netlify functions:invoke auto-plans` en otra (usa el `.env` local; las invocaciones a generate-plan irán a localhost:8888).
- **Smoke inocuo en producción** (coste cero, no escribe): pedir la generación de la semana ACTUAL sin forzar para un usuario que ya tiene plan → debe responder `{ ya_existe: true }` sin llamar a Claude:
  `curl -s -X POST https://app.getricoach.com/.netlify/functions/generate-plan -H "Content-Type: application/json" -H "x-internal-secret: $INTERNAL_API_SECRET" -d '{"userId":"<tu-uuid>","fechaInicio":"<lunes-actual>"}'`

### Borrado de cuenta (delete-account.js) — real desde nov-2026
Borra mensajes, planes, ciclos, perfil y usuario de auth; cancela suscripciones y borra el cliente de Stripe; revoca Strava. Devuelve 409 a entrenadores y atletas del Coach Dashboard (no tocar sus datos).
`deleted_at` queda solo por las cuentas antiguas soft-deleted: `App.jsx` las sigue detectando y cerrando sesión.
**Migración requerida** (ejecutar una vez):
```sql
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
```

### Frontend
- Sistema de diseño: variables CSS en src/index.css (--background, --primary, --card, etc.)
- Fuentes: **Barlow Condensed** (títulos h1/h2, weight 900) + **Barlow** (texto, --font-sans) — Google Fonts
- Sin librerías de UI externas (no shadcn, no lucide-react, no Material UI)
- **Solo SVG inline para iconos — nunca emojis como iconos en la UI**. SVGs con `fill="none"`, `stroke`, `strokeLinecap="round"`, `strokeLinejoin="round"`, `aria-hidden="true"`
- `buildSystemPrompt.js`: campos de texto libre truncados (contexto → 500 chars, objetivo → 200, nombre → 50, preferencias/intolerancias → 200)
- `buildSystemPrompt.js`: incluye sección **REGLAS DE CONTEXTO — OBLIGATORIAS** al final — el coach nunca pregunta info que ya tiene (plan, deporte, nivel, carrera). No eliminar.

### Tests
- Ejecutar `npm test` al terminar SIEMPRE
- **Todos los tests deben pasar** (823 en 75 archivos el 22-dic-2026) — si alguno falla, arreglarlo antes de terminar
- No borrar ni modificar tests existentes sin motivo explícito

## Estado del proyecto — Fases completadas

### Fase 7 — Mejoras visuales (abril 2026) ✅
- Tipografía Barlow + Barlow Condensed (antes: Source Sans 3)
- WeeklyPlan: cards con opacidad en días pasados, tags de zona/intensidad con colores semánticos, bloques de estructura con borde izquierdo
- Chat: burbujas del coach con fondo #1C1C1E y borde naranja, avatar con glow
- EditProfile: campos con border #2a2a2a, labels uppercase, personalidad como grupo de botones
- Dashboard: capitalización correcta de fecha, botón Strava como pill, título sesión en blanco fijo

### Fase 8 — Ajuste automático del plan (abril 2026) ✅
- `src/lib/autoAdjust.js`: `checkShouldAdjust(plan, profile)` — detecta RPE medio ≥ 8, volumen Strava > 120%, y 2+ sesiones perdidas consecutivas
- `src/components/AdjustmentBanner.jsx`: banner naranja con mensaje del coach tras ajuste automático
- `netlify/functions/adjust-plan.js`: acepta `signal` además de `motivo`; añade `getMensajeAjuste()` al response
- `src/lib/plans.js`: `autoAdjustPlan(userId, planId, signal)` — función helper
- `WeeklyPlan.jsx`: `onComplete` del modal llama a `checkShouldAdjust` y dispara ajuste si hay señal; muestra AdjustmentBanner
- `Dashboard.jsx`: tras Strava sync, evalúa señales y ajusta automáticamente
- **Importante**: el flujo real de completar sesión pasa por `ModalCompletarSesion` → `onComplete()`, no por `handleCompletar()` de Dashboard

### Auditoría técnica (abril 2026) ✅
1. **Rate limiting atómico**: RPC Postgres en lugar de GET+PATCH (race condition eliminado)
2. **Soft delete**: `delete-account.js` usa PATCH en lugar de DELETE en profiles; `App.jsx` bloquea cuentas con `deleted_at` set
3. **UUID validation**: `UUID_REGEX` en 12 funciones (adjust-plan, claude, coach-intro, create-checkout, create-cycle, delete-account, generate-plan, intervals, recalculate-cycle, strava-activities, strava-match-activity, strava-sync)
4. **Truncado de campos libres** en `buildSystemPrompt.js`
5. **Bug consistencia 0%**: `Progress.jsx` usa `getHistorialPlanes` (semanas pasadas) en lugar de `getRecentPlans` (incluía semana actual incompleta); `calcularConsistencia` acepta `completada` como boolean/number/string
6. **Sticky header**: `handleNavigate` en App.jsx resetea `.screen-enter` scrollTop además de `window.scrollTo(0,0)`

### Fase 10 — Macrociclos e infraestructura avanzada (abril–mayo 2026) ✅
- Tabla `training_cycles` en Supabase, migración aplicada en producción
- `src/lib/cycles.js` — calcularFases, getFaseActual, esSemanaDescarga, esCicloCompletado
- `create-cycle.js` — idempotente, con y sin carrera objetivo
- `App.jsx` — crea/carga ciclo activo al arrancar, pasa `activeCycle` a Dashboard/Chat/Progreso
- Dashboard: barra "Semana X de Y · FASE BASE" con barra de progreso
- Progreso: timeline horizontal BASE → BUILD → PEAK → TAPER con indicador actual
- WeeklyPlan: cabecera con objetivo de la semana

### Fase 10.5 — Sesiones con estructura real (mayo 2026) ✅
- `generate-plan.js` — nuevo schema (calentamiento, principal, vuelta a la calma, zona_objetivo, rpe_objetivo)
- `generate-plan.js` — guarda cycle_id, numero_semana, fase, objetivo_semana, volumen_planificado_min
- `adjust-plan.js` — migra sesiones antiguas al nuevo formato antes de ajustar
- `WeeklyPlan.jsx` — cards expandibles con 3 bloques de estructura
- `ModalCompletarSesion.jsx` — RPE visual, tiempo real, distancia, FC, notas
- `validarDuracion(sesion, fase)` — duraciones mínimas por deporte y fase

### Fase 10.8 — Multi-deporte y sistema A/B/C de carreras (mayo 2026) ✅
- Campo `prioridad: 'A' | 'B' | 'C'` en array `carreras` del perfil
- `create-cycle.js` selecciona carrera A como objetivo del ciclo
- `generate-plan.js` detecta carrera B/C en <14 días → mini-taper / sesión de calidad
- `recalculate-cycle.js` — recalcula fases desde semana actual al cambiar carrera
- Diagnóstico multi-deporte, refresh token Strava en generate-plan, fallback deporteInfo
- Bugs de fechas UTC vs local corregidos (getMondayOfCurrentWeek UTC+2, getPlanActual fecha local)

### Fase 11.1 — Feedback automático post-entreno (mayo 2026) ✅
- `strava-feedback.js` — cuando se sincroniza actividad Strava, el coach genera feedback automático
- Análisis sesión vs plan, tono conversacional, solo Pro, fire-and-forget desde strava-activities.js (no strava-sync — verificado junio 2026)

### Fase 11.2 — Informe semanal automático por email (mayo 2026) ✅
- `weekly-report.js` — domingos 19h UTC: informe con adherencia y resumen semanal
- `thursday-reminder.js` — jueves 17h UTC: recordatorio a usuarios sin plan próxima semana
- Pro: informe completo tabla sesión a sesión + mensaje del coach
- Free: resumen con % adherencia + bloque upsell a Pro

### Correcciones calidad IA y API (mayo 2026) ✅
- `claude.js`: filtra mensajes antes de enviar a Anthropic — elimina content null/undefined/vacío, roles inválidos, y mensajes assistant al inicio del array. Devuelve 400 si no quedan mensajes válidos tras filtrar.
- `Chat.jsx`: guards en `saveMessage()` — no guarda si content es falsy
- `buildSystemPrompt.js`: sección **REGLAS DE CONTEXTO — OBLIGATORIAS** al final del prompt — el coach nunca pregunta info que ya tiene (plan de la semana, deporte, nivel, objetivo, fechas de carrera)

### Rediseño visual Dashboard + BottomNav (mayo 2026) ✅
- `Dashboard.jsx` — Hero card: barra izquierda 3px sportColor, badge deporte (SVG + nombre), título 22px serif, metadata "Duración" 28px + chip intensidad, ilustración fantasma SVG 120px opacity 0.06
- `Dashboard.jsx` — Tracker semanal: dots 32px, check SVG en completados, inner dot + glow en día actual, borde dashed en descansos, barra progreso 3px
- `Dashboard.jsx` — Card volumen semanal: mini gráfico barras SVG con 4 semanas placeholder + semana actual
- `Dashboard.jsx` — Acciones rápidas: iconos en círculo 40×40 con fondo coloreado, sliders SVG para Ajustar
- `Dashboard.jsx` — `SportIcon` interno: paths simplificados de una sola `<path>`, prop `opacity` para ilustración fantasma
- `BottomNav.jsx` — Colores activo/inactivo: `var(--primary)` / `var(--muted-foreground)` (antes hex hardcoded)

## Estructura de archivos completa

```
tricoach-v2/
├── CLAUDE.md
├── SPEC.md                    — arquitectura macrociclos (leer antes de tocar training_cycles)
├── DESIGN.md                  — sistema de diseño de referencia
├── ESTADO_PROYECTO.md         — estado detallado, pendientes y próximos sprints
├── tricoach_plan.md           — plan de producto v11.2
├── README.md
├── landing.html               — landing (raíz del dominio); scripts/build-static.js la copia al build
├── <guía>.html                — guías SEO en la raíz (zona 2, planes 5K/10K/media/maratón, Hyrox, triatlón, natación, bici para triatlón, recuperación, calculadora…);
│                                cada una con su par de redirects en netlify.toml, entrada en sitemap.xml y static/llms.txt
├── tasks/
│   ├── lessons.md             — lecciones aprendidas (leer siempre antes de empezar)
│   ├── plan-ventas.md         — auditoría del embudo de pago (11-nov-2026)
│   ├── plan-ventas-2026-11-16.md — plan de ventas vigente (nov-2026 → feb-2027), lo ejecuta Claude
│   ├── ventas-bitacora.md     — registro de cada sesión de ventas (leer al empezar, apuntar al terminar)
│   ├── seo-informe-2026-11-06.md
│   ├── analisis-flujo-datos.md, DESIGN-raycast.md, PROMPTS_CLAUDE_CODE.md
├── scripts/
│   ├── build-static.js        — copia landing, guías y ficheros estáticos al build
│   ├── generate-icons.js
│   ├── instagram/              — carruseles.json (cola) + generar.py (imágenes)
│   ├── metricas-activacion.sql — meta de retorno (3 de 10 altas vuelven en 7 días), sin cookies
│   ├── embudo-semanal.sql      — embudo por semana de alta (alta → onboarding → plan → sesión marcada → vuelve → Pro); solo lectura, sin datos personales
│   └── purgar-cuentas-borradas.sql — borrado manual e irreversible de cuentas soft-deleted antiguas
├── static/                    — robots.txt, llms.txt, og-image.png, verificación de Bing
├── public/                    — manifest.json, sw.js, iconos
├── supabase/
│   └── migrations/            — 001_training_cycles, 002_strava_user_credentials (obsoleta), 003_unique_plan_semana,
│                                004_contexto_proxima_semana, 005_trial_pro, 006_contexto_null, 007_emails_usuario,
│                                008_capturas_semana, 009_recordatorio_sesion, 010_trial_dia3, 011_trial_reactivacion, 012_baja_emails, 013_intervals_event_ids, 014_intervals_athlete_unico, 015_suscriptores_plan, 016_invitaciones. Las ejecuta Lucas a mano en Supabase (la 013 y la 014 ya están aplicadas).
├── src/
│   ├── components/
│   │   ├── Login.jsx, Onboarding.jsx (3 pantallas), WelcomeGuide.jsx
│   │   ├── Chat.jsx                  — chat con coach IA, rate limiting frontend
│   │   ├── Dashboard.jsx             — pantalla "Hoy": sesión del día, auto-adjust, TrialBanner
│   │   ├── WeeklyPlan.jsx            — plan semanal, modal completar, botones ajuste
│   │   ├── Progress.jsx              — estadísticas, consistencia (historialPlanes), gráfico semana
│   │   ├── EditProfile.jsx           — editar perfil, "Mis carreras", datos de rendimiento, portal de Stripe, borrar cuenta
│   │   ├── ModalCompletarSesion.jsx  — RPE + tiempo real + distancia + FC + notas; "Subir captura del entreno"
│   │   ├── SessionDetail.jsx, BottomNav.jsx, ErrorBoundary.jsx, CookieBanner.jsx
│   │   ├── UpgradeModal.jsx          — oferta de Pro (checkout mensual/anual)
│   │   ├── TrialBanner.jsx           — aviso de fin de prueba Pro en "Hoy"
│   │   ├── AdjustmentBanner.jsx      — banner naranja tras ajuste automático (Fase 8)
│   │   ├── CicloCompletadoBanner.jsx — banner cuando el macrociclo termina
│   │   └── StravaConnect.jsx         — solo pinta el estado conectado (+ desconectar); sin token devuelve null
│   ├── lib/
│   │   ├── supabase.js, api.js (envuelve fetch y añade Authorization), analytics.js (track(), GA4 sin datos personales)
│   │   ├── profiles.js        — getProfile, updateProfile, canSendMessage, LIMITE_DIARIO
│   │   ├── messages.js, context.js
│   │   ├── plans.js           — getPlan, generatePlan, completarSesion (función canónica), adjustPlan,
│   │   │                        autoAdjustPlan, getHistorialPlanes, calcularConsistencia, analizarPlan
│   │   ├── fechas.js          — getFechaSesion, getHoyMadrid, DIA_OFFSET_MAP, fechaCarreraISO (fuente única de fechas)
│   │   ├── planEfectivo.js    — plan efectivo (pro / prueba / free), enPrueba, diasPruebaRestantes (espejo CJS en functions/lib)
│   │   ├── estadoPrueba.js    — cuándo y qué avisar al acabar la prueba (TrialBanner)
│   │   ├── captura.js         — reduce la imagen de la captura y LIMITE_SEMANAL_FREE (espejo CJS en functions/lib)
│   │   ├── wellness.js        — UMBRALES_WELLNESS, evaluarWellness (espejo CJS)
│   │   ├── volumen.js         — calcularVolumenReal (espejo CJS)
│   │   ├── autoAdjust.js      — checkShouldAdjust(plan, profile) — función pura, sin efectos
│   │   └── cycles.js          — calcularFases, getFaseActual, esSemanaDescarga, esCicloCompletado
│   ├── pages/
│   │   ├── Privacidad.jsx     — política de privacidad
│   │   └── Terminos.jsx       — términos de uso
│   ├── prompts/
│   │   └── buildSystemPrompt.js
│   ├── test/                  — 43 archivos Vitest (ver sección Tests) + e2e/ con 3 specs Playwright
│   │   └── e2e/ (auth.spec.js, audit.spec.js, coach-calendar-sync.spec.js)
│   ├── index.css
│   ├── App.jsx
│   └── main.jsx
├── netlify/
│   └── functions/
│       ├── lib/                     — código compartido CJS (NO son functions): auth.js (authenticate, corsHeaders, guardScheduled),
│       │                              claude.js (modelos y callClaude), supa.js (REST de Supabase), email.js (Resend, EMAILS_ENABLED),
│       │                              emails-usuario.js (plantillas), fechas.js, plan-efectivo.js, planes.js, captura.js, duraciones.js,
│       │                              salud.js, stripe-eventos.js, volumen.js, wellness.js
│       ├── baja-emails.js           — baja de emails con enlace firmado (GET botón, POST aplica)
│       ├── invitacion.js            — referidos: mi enlace y canje (RPC canjear_invitacion)
│       ├── claude.js                — chat Claude, rate limiting atómico (RPC)
│       ├── analizar-captura.js      — lee la captura del entreno con Claude (imagen no guardada; cuenta como mensaje; tope semanal en Free)
│       ├── generate-plan.js         — genera plan semanal (estructura real, macrociclo, idempotente + forzar)
│       ├── adjust-plan.js           — ajusta plan (lesión/viaje/sobrecarga/sesiones_perdidas + signal)
│       ├── create-cycle.js          — crea macrociclo de entrenamiento (idempotente)
│       ├── recalculate-cycle.js     — recalcula fases del ciclo tras cambio de carrera
│       ├── coach-intro.js           — mensaje de bienvenida del coach
│       ├── auto-plans.js            — plan semanal automático [SCHEDULED: lunes 03:00 UTC — ACTIVO; Pro de pago y prueba Pro]
│       ├── weekly-report.js         — revisión semanal por email [SCHEDULED: domingos 19:00 UTC — ACTIVO; Pro y prueba Pro]
│       ├── trial-reminder.js        — aviso de fin de prueba [SCHEDULED: diario 08:23 UTC — ACTIVO]
│       ├── trial-dia3.js            — email del día 3 de la prueba Pro, un envío por cuenta [SCHEDULED: diario 09:12 UTC — ACTIVO tras aplicar migración 010]
│       ├── trial-reactivacion.js    — email único 3-4 días tras caducar la prueba [SCHEDULED: diario 09:42 UTC — ACTIVO tras aplicar migración 011]
│       ├── session-reminder.js      — recordatorio el día de la sesión pendiente, Free y Pro [SCHEDULED: diario 18:30 UTC — ACTIVO]
│       ├── health-check.js          — prueba los modelos y avisa a ALERT_EMAIL [SCHEDULED: diario 07:13 UTC — ACTIVO]
│       ├── thursday-reminder.js     — recordatorio semanal [jueves 17:00 UTC — PAUSADO, no activar]
│       ├── claude-status.js         — prueba manual del coach (con x-internal-secret)
│       ├── create-checkout.js       — Stripe Checkout Session (monthly | annual)
│       ├── create-portal.js         — portal de cliente de Stripe
│       ├── stripe-webhook.js        — webhook Stripe (activar/revocar Pro, alertas de cobro)
│       ├── delete-account.js        — borrado real de la cuenta (cancela Stripe, revoca Strava)
│       ├── strava-auth.js           — OAuth Strava (la UI ya no ofrece conectar; exige plan Pro de pago; credenciales globales STRAVA_CLIENT_ID/SECRET)
│       ├── strava-activities.js     — actividades Strava + refresh token (solo cuentas ya conectadas)
│       ├── strava-sync.js           — sync Strava → plan; exporta syncUsuario() reutilizable; recalcula volumen_real_min
│       ├── strava-match-activity.js — match actividad Strava con sesión del plan
│       ├── strava-feedback.js       — feedback automático post-entreno (Pro, fire-and-forget)
│       └── intervals.js             — integración Intervals.icu (GET/POST/DELETE; el POST de TriCoach reemplaza, no duplica)
├── index.html
├── netlify.toml
├── vite.config.js, playwright.config.js, eslint.config.js
└── package.json
```

## Schema Supabase

> RLS activado en todas las tablas. Service key solo en Netlify Functions.

### tabla `profiles`
```
id (uuid pk), email, nombre, deporte, nivel, objetivo,
fecha_carrera, plan ('free'|'pro'),
created_at, messages_today, last_message_date,
personalidad ('cercano'|'estricto'|'gracioso'|'motivador'|'cientifico'),
contexto, nombre_coach,
strava_token, strava_refresh_token, strava_token_expires_at,
strava_client_id, strava_client_secret (migración 002 — OBSOLETAS, sin uso; per-user descartado),
stripe_customer_id,
intervals_athlete_id, intervals_api_key,
active_cycle_id (uuid fk → training_cycles),
fc_maxima, pace_5k, ftp_bici, peso, edad,
deportes (jsonb — array multi-deporte),
carreras (jsonb — array de carreras objetivo),
objetivo_nutricional, preferencias_alimentarias, intolerancias,
contexto_proxima_semana (text — nota semanal para el cron; migración 004 aplicada ✅),
deleted_at (timestamptz — soft delete, requiere migración si no existe)
```

### tabla `plans`
```
id (uuid pk), user_id (uuid fk), semana (date — lunes),
sesiones (jsonb — array 7 objetos), created_at,
volumen_planificado_min (int), volumen_real_min (int)
```

Estructura de una sesión en `sesiones`:
```json
{
  "dia": "Lunes",
  "tipo": "Correr|Bici|Nadar|Fuerza|Brick|Descanso",
  "subtipo": "Rodaje Z2",
  "descripcion": "string",
  "duracion_min": 45,
  "intensidad": "suave|moderada|fuerte|descanso",
  "distancia_km": 6,
  "zona_objetivo": "Z1-Z2|Z2-Z3|Z3-Z4|Z4-Z5",
  "estructura": {
    "calentamiento": "string",
    "principal": "string",
    "vuelta_calma": "string",
    "rpe_objetivo": "5-6"
  },
  "completada": false,
  "rpe": null,
  "rpe_usuario": null,
  "tiempo_real_min": null,
  "distancia_real_km": null,
  "fc_media_real": null,
  "notas_usuario": null,
  "via_strava": false
}
```

### tabla `messages`
```
id (uuid pk), user_id (uuid fk), role, content, created_at
```

### tabla `training_cycles`
```
id (uuid pk), user_id (uuid fk),
semanas_totales (int), fecha_inicio (date),
fases (jsonb — array de { nombre, sem_inicio, sem_fin, objetivo }),
carrera_nombre (text), estado ('active'|'completed'),
created_at
```

## Variables de entorno

Frontend (VITE_*):
- VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY
- (VITE_TRICOACH_SECRET — OBSOLETA desde nov-2026, ya no se usa)
- VITE_STRAVA_CLIENT_ID, VITE_STRAVA_REDIRECT_URI  ← credenciales globales TriCoach (no per-user)
- VITE_STRIPE_PUBLISHABLE_KEY

Backend (solo en Netlify Functions):
- SUPABASE_URL, SUPABASE_SERVICE_KEY
- ANTHROPIC_API_KEY
- (TRICOACH_SECRET — OBSOLETA desde nov-2026)
- CLAUDE_MODEL_FREE, CLAUDE_MODEL_PRO (opcionales; por defecto haiku-5-5 / sonnet-5-5)
- ALERT_EMAIL ← destinatario del health-check
- CRONS_ENABLED ← poner a true al reactivar los crons
- STRAVA_CLIENT_ID, STRAVA_CLIENT_SECRET, STRAVA_REDIRECT_URI  ← credenciales globales TriCoach (no per-user)
- STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
- STRIPE_PRICE_MONTHLY, STRIPE_PRICE_ANNUAL
- RESEND_API_KEY
- INTERNAL_API_SECRET  ← camino server-to-server de generate-plan (creada y verificada en producción)

## Diferenciación Free vs Pro

| Feature | Free | Pro (de pago o en prueba de 7 días) |
|---------|------|-----|
| Mensajes/día | 10 | 20 |
| Modelo de IA | Haiku | Sonnet (avanzado) |
| Capturas de entreno | 2 por semana | Sin tope semanal |
| Plan semanal | Lo genera el usuario | Llega solo cada lunes (`auto-plans`) |
| Revisión semanal por email | No | Domingos 19:00 UTC (`weekly-report`) |
| Macrociclo | Sí (genérico) | Sí (con carrera) |
| Ajuste automático | Sí | Sí |
| Recordatorios y emails de aviso | Según el email | Según el email |
| Intervals.icu | No | Sí (solo Pro de pago) |
| Strava (feedback post-entreno; solo cuentas ya conectadas) | No | Sí (solo Pro de pago); no hay conexiones nuevas |

Validación Free/Pro siempre en **backend** (claude.js) — nunca confiar solo en el frontend.

## Flujos críticos

### Completar sesión — función canónica única (unificado junio 2026)
**`completarSesion(planId, dia, campos = {})`** en `src/lib/plans.js` es la ÚNICA vía desde el frontend para completar una sesión. No crear variantes locales.
- Campos opcionales: `rpe`, `tiempo_real_min`, `distancia_real_km`, `fc_media_real`, `notas_usuario`, `via_strava`.
- SIEMPRE recalcula `volumen_real_min` (suma `tiempo_real_min || duracion_min` de completadas no-descanso).
- Lanza `Error('Plan no encontrado')` si el plan no existe.

Call sites:
1. `ModalCompletarSesion.guardar()` → `onComplete(updatedPlan)` en WeeklyPlan, que llama a `checkShouldAdjust` + `autoAdjustPlan` (flujo principal).
2. `Dashboard.handleCompletar()` — picker RPE inline de "Hoy"; también llama a `checkShouldAdjust` + `autoAdjustPlan`.
3. `App.jsx` — `SessionDetail.onComplete(rpe)` (sin auto-adjust).

Historia: antes coexistían `markSessionComplete` (plans.js, no recalculaba volumen) y `patchSesionCompleta` (local del modal) — **eliminadas** en la unificación. La vía server-side de `strava-sync.js` también recalcula `volumen_real_min` desde junio 2026 (vía `netlify/functions/lib/volumen.js`, espejo CJS de `src/lib/volumen.js` con test de paridad) — deuda resuelta. Además exporta `syncUsuario(userId)` para invocarla desde otras functions (Fase 1).

El coach se entera de las sesiones completadas vía `buildSystemPrompt` (etiquetas "✓ completada (manual/Strava)" y sección "SESIONES COMPLETADAS ESTA SEMANA") — no hay notificación explícita, es por diseño.

### Flujo OAuth de Strava (callback)

El callback llega a `app.getricoach.com/?code=XXX&state=strava`. El flujo completo vive en **App.jsx**, no en StravaConnect:

1. `useEffect([], [])` de arranque — lee `?code=&state=strava`, guarda en `stravaCallbackCode`, limpia la URL
2. `useEffect([stravaCallbackCode, session?.user?.id])` — cuando ambos están disponibles:
   - Navega a `setCurrentScreen('profile')` para que el usuario vea la pantalla correcta
   - Llama a `strava-auth` con el código y el `userId`
   - En éxito: `loadOrCreateProfile` recarga el perfil con el nuevo `strava_token`
3. `<StravaConnect key={profile?.strava_token ? 'strava-on' : 'strava-off'} …>` — el `key` fuerza el remonte cuando el token cambia de null a valor, lo que provoca que el `useEffect` interno re-consulte Supabase y muestre "✓ Strava conectado"

**No mover la lógica de intercambio OAuth a StravaConnect** — vive en App.jsx intencionalmente.

### Strava — modelo de credenciales (cerrado junio 2026)
- Strava amplió el límite de la app a **10 atletas conectados** → el modelo per-user queda **DESCARTADO definitivamente**.
- El modelo definitivo es el actual: credenciales globales en env — `STRAVA_CLIENT_ID/SECRET` en backend y `VITE_STRAVA_CLIENT_ID` en frontend.
- ⚠️ Las columnas `strava_client_id`/`strava_client_secret` de `profiles` (migración 002) están **OBSOLETAS y sin uso** — no implementar lógica per-user sobre ellas.

### Auto-ajuste del plan
Señales detectadas por `checkShouldAdjust(plan, profile)`:
1. RPE medio ≥ 8 en las últimas 3 sesiones completadas → `signal: 'sobrecarga'`
2. Volumen Strava > 120% del planificado (últimas 3 sesiones) → `signal: 'sobrecarga'`
3. 2+ sesiones perdidas consecutivas en días pasados → `signal: 'sesiones_perdidas'`

### Consistencia en Progress
`calcularConsistencia` recibe solo `getHistorialPlanes` (semanas pasadas, no la actual en curso).
El `GraficoSemana` usa el prop `plan` de la semana actual pasado directamente desde App.jsx.

### `getRecentPlans` vs `getHistorialPlanes`
| Función | Incluye | Usar para |
|---|---|---|
| `getRecentPlans(userId, n)` | Semana actual + pasadas | Mostrar historial completo |
| `getHistorialPlanes(userId, n)` | Solo semanas pasadas (cutoff: 6 días atrás) | Stats de consistencia/adherencia |

El cutoff de `getHistorialPlanes` es **6 días** (no 7) para cubrir el caso de que hoy sea domingo — la semana empezó el lunes y llevan 6 días completos.

### Fechas de sesiones — `src/lib/fechas.js` (unificado junio 2026)
`plan.semana` es siempre el **lunes de la semana en ISO date** (ej: `"2026-04-28"`).
Helpers canónicos en `src/lib/fechas.js` — usar SIEMPRE estos, no reimplementar el patrón:
- `getFechaSesion(semana, dia)` — fecha real de una sesión (patrón `DIA_OFFSET_MAP` + `T12:00:00`).
- `getHoyMadrid()` — fecha de hoy en Europe/Madrid (`sv-SE`); NUNCA usar `toISOString()` para "hoy" (en la madrugada devuelve el día UTC anterior).

Usados en `WeeklyPlan.jsx` y `autoAdjust.js`. `buildSystemPrompt.js` mantiene su copia interna deliberadamente (cubierto por 32 tests, no tocar sin motivo).
Al abrir `ModalCompletarSesion`, WeeklyPlan adjunta `fecha` a la sesión (`{ ...sesion, fecha: sesionFecha }`) — necesario para el auto-import de Strava del modal.

## Tests — 823 pasando (75 archivos) + 3 specs E2E Playwright

Tests más pesados (referencia rápida):
- `systemPrompt.test.js` — buildSystemPrompt (32 tests)
- `cycles.test.js` — macrociclos (30 tests)
- `reactivacion-coach.test.js` — modelos, auth y reactivación del coach (19 tests)
- `salud-y-stripe.test.js` — health-check y webhook de Stripe (15 tests)
- `completarSesion.test.js` — completarSesion + fechas Europe/Madrid (14 tests)
- `chat.test.js` — Chat.jsx + claude.js integration (14 tests)
- `pro-beneficios.test.js` — coherencia de lo que incluye cada plan (13 tests)
- `captura.test.js` — captura del entreno y Strava cerrado (13 tests)
- `guias-seo.test.js` — cada guía tiene redirects, sitemap, llms.txt, canonical y no cita Strava (16 tests)
- `landing-afirmaciones.test.js` — la landing no afirma Apple Health, descarga directa al reloj ni MTB, y enlaza todas las guías (4 tests)
- `baja-emails.test.js` — enlace de baja firmado, filtro `emails_baja_at` en todos los envíos y pies sin "responde para darte de baja" (8 tests)
- `emails-usuario.test.js` — plantillas y crons de email (11 tests)
- `session-reminder.test.js` — recordatorio de sesión: destinatarios, día en Madrid, una vez al día, baja (25 tests)
- `autoAdjust.test.js` — checkShouldAdjust (11 tests)
- `trial-banner.test.jsx` (10 tests), `plan-efectivo.test.js` (9 tests), `autoRegenPlan.test.js` (8 tests)

## Workflow
1. `netlify dev` para desarrollo local → http://localhost:8888
2. Claude Code implementa → `npm test && npm run build`
3. `git add ... && git commit -m "..." && git push origin main`
4. Netlify despliega automáticamente

## Eficiencia
- Ejecuta directamente sin preámbulos ni explicaciones de lo que vas a hacer
- Al terminar: resumen breve de cambios realizados
- `npm test && npm run build` siempre al final en un solo comando
- No leas archivos que no sean necesarios para la tarea
- No hagas búsquedas globales si sabes el archivo exacto
- No confirmes con el usuario durante la ejecución — completa todo el prompt de una vez

## Git
- Después de cada commit: `git push origin main` inmediatamente
- Nunca dar una tarea por terminada sin confirmar que el push se ha ejecutado
- Formato de commit: `tipo: descripción breve` (feat, fix, refactor, docs, test, chore)

## Bugs conocidos
- El auto-ajuste no dispara en WeeklyPlan cuando se completa desde el histórico de semanas pasadas — comportamiento esperado (no tiene sentido ajustar semanas ya cerradas)

## Skills — invocar automáticamente cuando aplique

| Situación | Skill |
|-----------|-------|
| Tocando `netlify/functions/` | `/netlify-functions-commonjs` — plantilla CommonJS, CORS, withTimeout, x-tricoach-secret |
| Bug difícil de entender | `/systematic-debugging` |
| A punto de decir "listo" | `/verification-before-completion` |
| Feature en múltiples archivos | `/dispatching-parallel-agents` |
| Código que usa `anthropic` SDK | `/claude-api` — prompt caching, token tracking |
| Copy de landing o marketing | `/storybrand-messaging` |

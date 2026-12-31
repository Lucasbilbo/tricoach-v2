# Bitácora de ventas — TriCoach AI

Registro de lo que se hace en cada sesión del plan `tasks/plan-ventas-2026-11-16.md`. Lo más reciente, arriba. Cada entrada: fecha, qué se hizo (con PR), qué quedó a medias y qué toca después. Solo agregados, sin datos personales.

## 2026-12-31 (jueves) — cómo correr más rápido, 2 páginas optimizadas y enlace de la calculadora de zancada
**Hecho**
- Antes de empezar: `git fetch`, bitácora y PRs (ninguno abierto). Sin funciones nuevas en la app (acuerdo del 22-dic), solo contenido.
- Datos (Search Console, 21 a 27-dic, sin semana nueva todavía): 1 clic y 329 impresiones; «entrenamiento para ironman principiantes» 41 (pos. 61), «entrenamiento triatlón en casa» 25 (pos. 60), `escala-rpe-entrenamiento` 17 impresiones en pos. 3,8 sin clics (título poco claro), conversor 29 (pos. 16).
- Guía nueva: `como-correr-mas-rapido` (base aeróbica, calidad, fuerza, técnica, descanso, semana tipo, cómo medir el progreso; 1.500+ palabras, FAQ y JSON-LD). Registrada en `GRUPOS`, `guias.html`, landing, redirects, sitemap y `llms.txt`.
- Optimizadas: `entrenamiento-triatlon-en-casa` (título con «plan semanal», resumen en cinco ideas y 2 FAQ) y `escala-rpe-entrenamiento` (título «tabla del 1 al 10», tabla rápida y 2 FAQ).
- Conversión: la calculadora de zancada enlaza a la guía nueva (test ampliado). 842 tests y build en verde.
- Instagram: cola hasta el 12-mar, sin cambios (hay más de 7 días de margen).

**A medias / pendiente**
- Instagram sin verificar de extremo a extremo. Mitja de Barcelona sin fecha verificada.
- Ampliar la cola de Instagram desde el 15-mar durante enero.
- Revisión del 15-feb: 0 altas hasta ahora.

**Siguiente (martes 5-ene)**
- 2 guías + 1 calculadora + 3 carruseles con Reels (15, 17 y 19-mar), con los datos nuevos de Search Console.

## 2026-12-29 (martes) — buen tiempo en carrera, pulsaciones en reposo, calculadora de zancada y cola de Instagram hasta el 12-mar
**Hecho**
- Antes de empezar: `git fetch`, bitácora y PRs; fusionado #81 (informe del 28-dic, solo bitácora). Sin funciones nuevas en la app (acuerdo del 22-dic), solo contenido.
- Datos (Search Console, 21 a 27-dic): 1 clic (`entrenamiento-series-running`), 329 impresiones. «entrenamiento para ironman principiantes» sube a 41 impresiones y «entrenamiento triatlón en casa» a 25; conversor 29 (pos. 16), series 21 (pos. 24).
- Guías nuevas (1.500+ palabras, FAQ y JSON-LD): `buen-tiempo-5k-10k-media-maraton` (tabla de ritmos y tiempos, cómo valorar la marca y fijar objetivo; sin estadísticas inventadas) y `pulsaciones-en-reposo-corredor` (cifras de referencia, medición, subidas, uso en el entrenamiento y cuándo consultar al médico).
- Herramienta nueva: `calculadora-longitud-zancada` (paso = velocidad ÷ cadencia; lógica pura con test; CTA de resultado a la semana de muestra con UTM y `WebApplication`).
- Registradas en `GRUPOS`, `guias.html`, landing, redirects, sitemap y `llms.txt`; `cta-guias`, `enlazado-guias` y `actualizar-lastmod` ejecutados. 839 tests y build en verde.
- Instagram: 3 carruseles nuevos (recuperar tras maratón 8-mar, buen tiempo 10-mar, zancada 12-mar) con imágenes y Reels; la cola llega al 12-mar.

**A medias / pendiente**
- Instagram sin verificar de extremo a extremo. Mitja de Barcelona sin fecha verificada.
- Ampliar la cola desde el 15-mar durante enero.
- Revisión del 15-feb: 0 altas hasta ahora.

**Siguiente (jueves 31-dic)**
- 1 guía + optimizar 2 páginas (`entrenamiento-triatlon-en-casa` y `entrenamiento-series-running` / `calculadora-conversor-ritmo-velocidad`, según Search Console) + 1 mejora de conversión (solo texto o enlaces).

## 2026-12-28 (lunes) — informe semanal (solo agregados)
- Altas últimos 7 días: 0 (semana anterior: 0). Mes en curso: 0. Total sin coach/atletas: 51 perfiles, 41 onboarding, 38 con plan, 4 con sesión marcada, 1 Pro de pago. Activos en chat 7 días: 0. Cuentas en prueba Pro: 0. Lista de las guías: 0 suscriptores. `profiles.origen`: sin altas que desglosar.
- Search Console (21 a 27-dic): 1 clic (`entrenamiento-series-running`, pos. 24), 173 impresiones (semana anterior: 0 y 197). Más impresiones sin clics: `calculadora-conversor-ritmo-velocidad` (29, pos. 16), `escala-rpe-entrenamiento` (17, pos. 4), `maraton-valencia` (15, pos. 59). GA4: 10 sesiones (5 directo, 2 orgánico, 1 social orgánico, 1 referral, 1 sin asignar), igual que la semana anterior; sin eventos clave. Primera sesión de «Organic Social» desde el 30-nov (posible Instagram; sin utm confirmado).
- Stripe real: 0 cobros, 0 suscripciones vivas, MRR 0.
- Producción (21 a 28-dic): #77 a #80 fusionados (qué comer antes de correr, estiramientos, calculadora de calorías, cola de Instagram hasta el 5-mar, semana de muestra sin registro, entrada con email, pago fiable, guía de recuperación tras maratón, 3 páginas optimizadas). Sin PRs abiertos al empezar.
- Revisión del 15-feb-2027 (acuerdo del 22-dic: menos de 10 altas nuevas y ningún cliente de pago = cerrar): 0 altas en 4 semanas.

## 2026-12-24 (jueves) — recuperación tras maratón, 3 páginas optimizadas y CTA de calculadoras a la semana de muestra
**Hecho**
- Antes de empezar: `git fetch`, bitácora y PRs (ninguno abierto; #79 ya fusionado por Lucas). Siguiendo la decisión del 22-dic: sin funciones nuevas en la app hasta el 15-feb, solo contenido y ajustes de texto.
- Datos (Search Console, 14 a 20-dic): 0 clics, 281 impresiones. Más impresiones: «entrenamiento para ironman principiantes» (29, pos. 61), `calculadora-conversor-ritmo-velocidad` (39, pos. 14), `entrenamiento-series-running` (29, pos. 21); consultas de calculadora de media maratón y tiempo de maratón en pos. 24-72.
- Guía nueva: `recuperar-despues-de-un-maraton` (descanso, plan de vuelta, señales, siguiente carrera; 1.600 palabras, FAQ y JSON-LD). Registrada en `GRUPOS`, `guias.html`, landing, redirects, sitemap y `llms.txt`.
- Optimizadas: `ironman-para-principiantes` (título «Entrenamiento para Ironman principiantes», semana tipo y 5 FAQ), `calculadora-ritmo-media-maraton` (título «Calculadora de media maratón», ritmos por objetivo y 2 FAQ) y `calculadora-ritmo-maraton` (título «tiempo de maratón»).
- Conversión: el CTA de resultado de las 14 calculadoras ahora lleva a la semana de muestra sin registro (con `deporte` y `utm_campaign` por herramienta) en lugar de a /app; test `calculadoras-cta.test.js` ampliado. CLAUDE.md actualizado.
- 826 tests y build en verde. Instagram: cola hasta el 5-mar, sin cambios.

**A medias / pendiente**
- Instagram sin verificar de extremo a extremo. Mitja de Barcelona sin fecha verificada.
- Ampliar la cola de Instagram desde el 8-mar durante enero.
- Mirar en `profiles.origen` / GA4 si el CTA a la semana de muestra (`utm_source=calculadora`) trae `semana_generada`.

**Siguiente (martes 29-dic)**
- 2 guías + 1 herramienta según Search Console del 21 al 27-dic; 3 carruseles más (8, 10 y 12-mar).

## 2026-12-22 (martes) — qué comer antes de correr, estiramientos, calculadora de calorías y cola de Instagram hasta el 5-mar
**Hecho**
- Antes de empezar: `git fetch`, bitácora de main y PRs; fusionado #77 (informe del 21-dic, solo bitácora).
- Datos (informe del 21-dic): las dos páginas optimizadas el 17-dic suben de posición (conversor 52→14, series 35→21), todavía sin clics. 0 altas.
- Guías nuevas (1.500+ palabras, FAQ y JSON-LD): `que-comer-antes-de-correr` (tiempos, ideas, cafeína, ayunas; con aviso de consultar a un profesional) y `estiramientos-despues-de-correr` (qué dice la evidencia, rutina de 7 estiramientos).
- Herramienta nueva: `calculadora-calorias-correr` (≈1,036 × kg × km, rango ±15 %; lógica pura con test; CTA de resultado con UTM y `WebApplication`).
- Registradas en `GRUPOS`, `guias.html`, landing, redirects, sitemap y `llms.txt`; `cta-guias`, `enlazado-guias` y `actualizar-lastmod` ejecutados. 792 tests y build en verde.
- Instagram: 3 carruseles nuevos (cuestas 1-mar, comer antes 3-mar, calorías 5-mar) con imágenes y Reels; la cola llega al 5-mar.

**A medias / pendiente**
- Instagram sin verificar de extremo a extremo. Mitja de Barcelona sin fecha verificada.
- Ampliar la cola desde el 8-mar durante enero.
- Nota: `generar-reels.py` sin ids regenera todos los vídeos (tarda minutos y cambia los MP4 existentes): pasar siempre los ids.

**Siguiente (jueves 24-dic)**
- 1 guía + optimizar 2 páginas con impresiones sin clics (`maraton-valencia`, pos. 66, y la que indique Search Console) + 1 mejora de conversión.

## 2026-12-21 (lunes) — informe semanal (solo agregados)
- Altas últimos 7 días: 0 (semana anterior: 0). Mes en curso: 0. Total sin coach/atletas: 51 perfiles, 41 onboarding, 38 con plan, 4 con sesión marcada, 1 Pro de pago. Activos en chat 7 días: 0. Cuentas en prueba Pro: 0. Lista de las guías: 0 suscriptores. `profiles.origen`: sin altas que desglosar.
- Search Console (14 a 20-dic): 0 clics, 197 impresiones (semana anterior: 3 y 249). Más impresiones sin clics: `calculadora-conversor-ritmo-velocidad` (39, pos. 14, antes 52), `entrenamiento-series-running` (29, pos. 21, antes 35), `maraton-valencia` (20, pos. 66). Las dos optimizadas el 17-dic suben de posición. GA4: 10 sesiones (5 directo, 5 orgánico) frente a 20; sin eventos clave ni tráfico `utm_source=instagram`.
- Stripe real: 0 cobros, 0 suscripciones vivas, MRR 0 toda la semana.
- Instagram: no consta tráfico ni publicación verificada; #75 (17-dic) movió el carrusel a segundo plano porque el scheduler cortaba a los 15 s. Sin acceso a logs.
- Producción (14 a 21-dic): #73 a #76 fusionados (bitácora, guías de triatlón en casa, cinta, calculadora ritmo/tiempo/distancia, cuestas, optimización de 3 páginas, CTA en calculadora de maratón, fix de Instagram). Sin PRs abiertos al empezar.
- Criterio de corte 31-ene (30 altas/mes y 20 % con sesión): ritmo actual 0 altas/semana.

## 2026-12-17 (jueves) — cuestas, tres páginas optimizadas y CTA en la calculadora de maratón
**Hecho**
- Antes de empezar: `git fetch`, bitácora de main y PRs (ninguno abierto).
- Guía nueva: `entrenamiento-cuestas-running` (pendiente, tres tipos de sesión, sesión de ejemplo, progresión; 1.600 palabras, FAQ y JSON-LD). Registrada en `GRUPOS`, `guias.html`, landing, redirects, sitemap y `llms.txt`; `cta-guias.js`, `enlazado-guias.js` y `actualizar-lastmod.js` ejecutados.
- Optimizadas por impresiones sin clics: `entrenamiento-series-running` (título «ritmos, descansos y 4 sesiones», sección de series de 400/800/1.000 m y 4 FAQ), `calculadora-conversor-ritmo-velocidad` (título «Convertir ritmo a velocidad», ejemplos de conversión y 3 FAQ) y `como-elegir-zapatillas-running` (sección «cómo debe ajustar» y 3 FAQ). Enlazadas con la calculadora de ritmo, tiempo y distancia.
- Conversión: `calculadora-ritmo-maraton` era la única calculadora sin CTA de resultado; ahora lo lleva en las dos salidas (UTM `calculadora`/`resultado`/campaña). Test `calculadoras-cta.test.js` exige CTA con UTM y `WebApplication` en todas las `calculadora-*`.
- Instagram: la cola sigue hasta el 26-feb.

**A medias / pendiente**
- Instagram sin verificar de extremo a extremo. Mitja de Barcelona sin fecha verificada.
- Ampliar la cola de Instagram a partir del 1-mar durante enero.

**Siguiente (martes 22-dic)**
- 2 guías + 1 herramienta según Search Console del 14 al 20-dic; revisar si las páginas optimizadas ganan clics.

## 2026-12-15 (martes) — triatlón en casa, correr en cinta y calculadora de ritmo/tiempo/distancia
**Hecho**
- Antes de empezar: `git pull` y bitácora de main. Sin PRs abiertos.
- Datos (Search Console, 7 a 13-dic, agregados): 3 clics, 249 impresiones. Consultas nuevas con impresiones: «8 km en minutos», «3 kilómetros cuántos minutos son», «convertir ritmo a velocidad», «ajuste de zapatillas para correr», «calculadora tiempos triatlón» y, de la semana anterior, «entrenamiento triatlón en casa». GA4: 8 usuarios de España, 7 sesiones de búsqueda orgánica.
- Guías nuevas (1.500+ palabras, FAQ y JSON-LD): `entrenamiento-triatlon-en-casa` (rodillo, cinta, natación en seco, semana tipo) y `correr-en-cinta` (inclinación, de min/km a km/h, 4 sesiones, cuándo salir a la calle).
- Herramienta nueva: `calculadora-ritmo-tiempo-distancia` (tiempo, ritmo o distancia a partir de los otros dos; cubre «8 km en minutos»; lógica pura con test; CTA de resultado con UTM y `WebApplication`). Añadidos también el CTA de resultado y `WebApplication` a `calculadora-progresion-volumen-semanal`.
- Todo registrado en `GRUPOS`, `guias.html`, landing, redirects, sitemap y `llms.txt`; `cta-guias.js`, `enlazado-guias.js` y `actualizar-lastmod.js` ejecutados.
- Instagram: la cola llega al 26-feb, sin cambios.

**A medias / pendiente**
- Jueves 17-dic: 1 guía + optimizar `entrenamiento-series-running` (40 impresiones, pos. 35), `calculadora-conversor-ritmo-velocidad` (33, pos. 52) y la guía de zapatillas («ajuste de zapatillas») + 1 mejora de conversión.
- Instagram sigue sin verificarse de extremo a extremo (informe del 14-dic). Valencia ya se corrió; Mitja de Barcelona sin fecha verificada.
- Ampliar la cola de Instagram a partir del 1-mar a lo largo de enero.

## 2026-12-14 (lunes) — informe semanal (solo agregados)
- Altas últimos 7 días: 0 (semana anterior: 0). Mes en curso: 0. `profiles.origen` sin altas que desglosar. Total sin coach/atletas: 51 perfiles, 41 onboarding, 38 con plan, 4 con sesión marcada. Activos en chat 7 días: 1. Cuentas en prueba Pro: 0. Lista de las guías: 0 suscriptores.
- Search Console (7 a 13-dic): 3 clics, 249 impresiones (semana anterior: 0 y 125). Clics en la home (2) y `plan-triatlon-70-3` (1). Impresiones sin clics: `entrenamiento-series-running` (40, pos. 35), `calculadora-conversor-ritmo-velocidad` (33, pos. 52), `maraton-valencia` (24), `plan-media-maraton` (20). GA4: 20 sesiones (8 directo, 7 orgánico, 4 referral) frente a 10; evento `coach_reply` ×1. Sin `invitacion_compartida` ni tráfico `utm_source=instagram` visible.
- Stripe real: 0 cobros. Las 5 suscripciones de Lucas se cancelaron el 7-dic y la de la clienta/cliente real el 9-dic: 0 vivas y MRR 0 desde el 9-dic. Pro de pago en perfiles: 1.
- Instagram: no consta ninguna publicación; hubo 3 fixes seguidos (#70-72, 10-dic) para localizar la cuenta con el token. Sin acceso a logs, sin verificar.
- Producción (7 a 14-dic): #62 a #72 fusionados (motivo de cancelación, carga diferida, cola IG hasta el 26-feb, guías fartlek/trail/Ironman, calculadora de volumen, CTA con UTM por guía, migración 023). Sin PRs abiertos al empezar.

## 2026-12-10 (jueves) — Ironman, optimización por consultas reales y CTA etiquetados
**Hecho**
- Antes de empezar: `git pull` y bitácora de main (lección del martes). Sin PRs abiertos.
- Datos (Search Console, semana 30-nov, solo agregados): 0 clics. Consultas con impresiones: «entrenamiento para ironman principiantes» (13), «plan de entrenamiento valencia» (8), «preparación para maratón/media maratón en Valencia» (12), «entrenamiento triatlón en casa» (9), «entrenamiento media maratón en Zaragoza» (9). Todas en posiciones 40-80.
- Guía nueva: `ironman-para-principiantes` (distancia completa: requisitos previos, semanas, horas, nutrición, estrategia, errores; 1.600 palabras, FAQ y JSON-LD). Añadida a `GRUPOS`, `guias.html`, landing, redirects, sitemap y `llms.txt`.
- Optimizadas `maraton-valencia` (título «Plan de entrenamiento para el Maratón Valencia: 16 semanas», descripción, párrafo de enlazado y 3 FAQ nuevas con JSON-LD) y `plan-media-maraton` (título con «21 km», párrafo «vale para cualquier ciudad», 3 FAQ nuevas con JSON-LD). Sin fechas nuevas de carrera.
- Conversión: `scripts/cta-guias.js` (idempotente) etiqueta los CTA a /app de 51 guías con `utm_source=guia&utm_medium=nav|inline|fin&utm_campaign=<slug>` (así `profiles.origen` dirá qué guía trae altas) y añade un CTA corto bajo el «Resumen rápido» en 45 guías. Test `cta-guias.test.js`. Guía nueva: ejecutar `node scripts/cta-guias.js` después de crearla.
- Instagram: cola ya cubierta hasta el 26-feb; nada que añadir.

**A medias / pendiente**
- «Entrenamiento triatlón en casa» (9 impresiones): guía pendiente (rodillo, cinta, natación en seco).
- Valencia ya se corrió; Mitja de Barcelona sin fecha verificada.
- Cuando haya altas con `origen`, ver cuáles vienen de qué guía.

**Siguiente (martes 15-dic)**
- 2 guías + 1 herramienta: triatlón en casa, y lo que indiquen las consultas (media maratón/maratón por ciudad sin inventar fechas). Cola de Instagram: dejarla viva más allá del 26-feb en las próximas semanas.

## 2026-12-08 (martes) — fartlek, trail running y planificador de volumen
**Hecho**
- Guías nuevas (1.500+ palabras, FAQ y JSON-LD): `entrenamiento-fartlek` y `trail-running-para-principiantes`. Herramienta nueva: `calculadora-progresion-volumen-semanal` (subida por % con semanas de descarga; lógica pura probada en `calculadora-progresion-volumen.test.js`; sin desbordes a 390 px). Añadidas a `GRUPOS` de `scripts/enlazado-guias.js`, `guias.html`, landing, redirects, sitemap y `llms.txt`; `enlazado-guias.js` y `actualizar-lastmod.js` ejecutados.
- Datos (agregados, semana 30-nov): 0 clics; impresiones sobre todo en `maraton-valencia` (34), `preparar-primer-triatlon` (30), `plan-media-maraton` (23). GA4: 10 usuarios, casi todo directo. `profiles.origen` todavía vacío en los 53 perfiles (columna nueva).
- Instagram: no hizo falta añadir carruseles; la cola ya llega hasta el 26-feb (35 carruseles con Reel).
- **Lección**: empecé el trabajo sobre un clon sin `git fetch` y produje un primer lote (caminar y correr, días de entreno, calculadora FTP y 3 carruseles) que ya existía en main por otras sesiones (`empezar-a-correr-desde-cero`, `entrenar-3-dias-semana-correr`, `calculadora-zonas-potencia-ftp`, cola de Instagram). Se descartó entero. Al empezar una sesión: `git fetch` y leer la bitácora de main antes de elegir temas.

**A medias / pendiente**
- Valencia ya se corrió el 6-dic; Mitja de Barcelona sin fecha verificada.
- Motor C (activación), testimonios y desborde de `landing.html` en móvil: sin empezar.

**Siguiente (jueves 10-dic)**
- 1 guía nueva + optimizar `maraton-valencia` y `plan-media-maraton` (impresiones sin clics: título, descripción, FAQ, enlazado) + 1 mejora de conversión. La cola de Instagram está cubierta hasta el 26-feb.

## 2026-12-07 (lunes) — informe semanal (solo agregados)
- Altas últimos 7 días: 0 (semana anterior: 1, con onboarding y plan, sin sesión marcada). Mes en curso: 0. Total sin coach/atletas: 51 perfiles, 41 onboarding, 38 con plan, 4 con alguna sesión marcada, 2 Pro de pago (3 contando el panel de coach). `profiles.origen`: sin altas que desglosar. Activos en chat 7 días: 0; mensajes 24 h: 0. Cuentas en prueba Pro: 0.
- Search Console (30-nov a 6-dic): 0 clics, 125 impresiones en 15 páginas (semana anterior: 0 clics, 121, 12 páginas). Más impresiones sin clics: maraton-valencia (34, pos. 51), plan-media-maraton (pos. 61), calculadora-ritmo-maraton (9), entrenamiento-series-running (8). GA4: 10 sesiones (7 directo, 2 orgánico, 1 social orgánico) frente a 15. Sin eventos clave esta semana.
- Stripe (modo real): 0 cobros en la semana; 6 suscripciones vivas y MRR 6494 (unidad tal cual en la tabla, probablemente céntimos) según `metricas_stripe`, pero `profiles` solo tiene 2 Pro de pago y 3 `stripe_customer_id`: hay que cuadrar (posible suscripción sin perfil ligado o cuentas de prueba).
- Instagram: primera publicación real programada hoy 17:07 UTC; sin verificar al escribir esto.
- Lista de guías: `suscriptores_plan` sin filas.
- PR abierto sin fusionar: #60 (CI en verde). Fusionados desde el viernes: #50 a #58.
- Criterio de corte 31-ene (30 altas/mes y 20 % con sesión): el ritmo actual (0-1 altas/semana) está muy lejos.

## 2026-12-06 (domingo, noche) — Pico de enero adelantado
- 3 guías nuevas: `empezar-a-correr-desde-cero` (plan camina-corre de 8 semanas), `primer-hyrox` (formato, 8 estaciones, 10 semanas) y `no-abandonar-entrenamiento-febrero` (hábito). Añadidas a `GRUPOS` de `enlazado-guias.js`, redirects, sitemap, llms.txt y landing.
- Fecha verificada en la web oficial: Maratón Madrid 25-abr-2027 (guía `maraton-madrid` y `tasks/carreras-espana.md`). Valencia ya se corrió el 6-dic; la Mitja de Barcelona no se pudo verificar en web oficial: sin fecha.
- 7 carruseles nuevos con su Reel: lunes/miércoles/viernes 14, 16, 18, 21, 23, 28 y 30 dic (el 25 se salta). Reels el día siguiente.
- **Para la ejecución del martes 8-dic**: NO repetir estos temas (correr desde cero, primer Hyrox, hábito, calentamiento, RPE, descarga, triatlón en enero como carrusel). Falta cola de carruseles desde el 1-ene.
- Test `limits.test.js` falla también en main (preexistente).

## 2026-12-05 (sábado) — Instagram en piloto automático
**Hecho**
- Cuenta de Instagram profesional creada por Lucas y app de Meta "Getricoach" (portfolio Getricoach, caso de uso Instagram, token de usuario del sistema sin caducidad en Netlify como `INSTAGRAM_TOKEN`). Acceso de solo lectura a Search Console y GA4 con cuenta de servicio (`GOOGLE_SA_JSON`) y Bing configurado; la función que los lee, pendiente.
- Rama `feat/instagram-autopiloto`: `scripts/instagram/carruseles.json` (3 carruseles de 7 diapositivas sacados de las guías zona 2, brick y transiciones, con fecha L 7, X 9 y V 11 de dic), `scripts/instagram/generar.py` (imágenes 1080x1350 en `static/ig-*.jpg`), función programada `instagram-publicar` (L/X/V 17:07 UTC; no publica dos veces el mismo día; `?modo=diagnostico|simular` con `x-internal-secret`) y 14 tests.
- Plan completo en el Project: `claude/plan-autopiloto-2026-12-04.md`.

- Métricas semanales: función `metricas-semana` (lunes 05:17 UTC) guarda en `metricas_semana` (migración 017, aplicada) los agregados de Search Console y GA4 de la semana anterior. `GOOGLE_SA_JSON` ahora solo lleva `client_email` y `private_key` (el límite de 4 KB de Lambda tumbó dos despliegues; se borraron 5 variables `VITE_*` sin uso). El acceso a las dos APIs no está probado: primer paso, ejecutar con `?modo=diagnostico`.

- Stripe diario: función `stripe-diario` (06:37 UTC) guarda en `metricas_stripe` (migración 018, aplicada) cobros del día, reembolsos, suscripciones por estado, MRR y altas/bajas. Solo agregados. Sin probar contra Stripe: primer paso, `?modo=diagnostico`.

- Origen de las altas: `profiles.origen` (migración 019, aplicada con copia previa en `_backup_profiles_20261205`, 53/53 filas; borrar la copia cuando se compruebe). El navegador guarda utm_* y de dónde vienes mientras dura la pestaña y lo escribe una sola vez al crear la cuenta; el trigger lo protege después. `build-static` añade a las páginas públicas un script que conserva los utm en los enlaces internos, sin cookies. Privacidad actualizada (5-dic). Enlace del Instagram: `https://getricoach.com/?utm_source=instagram&utm_medium=bio`.

**A medias**
- La publicación real no está probada: primer paso tras el despliegue, `?modo=diagnostico` (host y cuenta) y `?modo=simular`. Si el host de la API no es el esperado, fijar `INSTAGRAM_HOST` / `INSTAGRAM_USER_ID`.
- Resto del fin de semana del plan (columna de origen de alta, sincronización de Stripe, informe con Search Console/GA4, captura en calculadoras, activación, IndexNow, invitación visible).

## 2026-12-03 (jueves) — referidos, /clubes y limpieza
**Hecho**
- #35 (fusionado): **referidos en producción**. Cuenta nueva que llega con `/app?inv=` y hace el onboarding: +30 días de Pro; quien invita (si no es Pro de pago) +30 por cada una de las 3 primeras; máx. 30 canjes por enlace. Tarjeta en Perfil, aviso en Login, Términos y Privacidad al día. Migración `016` aplicada (tabla y función nuevas, sin tocar datos; probada en Postgres local y en producción con transacción deshecha; 0 filas).
- **Decisión: no se envía email en frío a clubes.** El art. 21 de la LSSI prohíbe el email comercial no solicitado ni autorizado, también a direcciones profesionales (resumen revisado: https://blog.iqlex.es/correo-comercial-sin-consentimiento-asi-sanciona-la-aepd/; multas de hasta 30.000 € la infracción leve y 150.000 € la grave). No se ha escrito a nadie. Sustituto: página `/clubes` (entrante, autoservicio con el enlace de invitación).
- #35: formulario de captura en las 3 guías que faltaban; tablas de 7 páginas sin desbordar en móvil; borrada `recuperacion-altas` (función, cron, plantilla y tests); `trial-dia3` solo escribe a altas de menos de 6 días (una prueba alargada volvía a caer en su ventana).
- Contenido: la cuota semanal (3 guías + 1 herramienta) ya se publicó el martes; hoy solo `/clubes`.
- 461 tests y build en verde. Sin PRs abiertos al empezar. Deploy de #34 comprobado (`ready`, `secuencia-guias` programada).
- Datos (agregados): 53 perfiles; 1 alta por semana desde el 26-oct; 0 suscriptores en la lista de las guías.

**A medias**
- Referidos: no probado de extremo a extremo con dos cuentas reales de Google. La tarjeta solo está en Perfil (poco visible).
- Desborde en móvil de `landing.html` (515 px a 390) sin revisar.
- Motor C (activación): sin empezar. Testimonios: semana 4.
- Valencia y Madrid sin fecha verificada; IndexNow sin hacer.

**Siguiente (martes 8-dic)**
- 3 guías + 1 herramienta, orientadas a «empezar en enero» (primer 5K/10K ya existen: pensar en caminar-correr, volver en enero con fuerza, calendario de temporada; herramienta: planificador de semanas o ritmo de bici).
- Motor C: primer plan directo tras onboarding y quitar un paso para marcar sesión; enseñar la invitación fuera del Perfil.
- Email de testimonios (contar destinatarios, `cuentasActivas`, baja).
- Revisar el desborde de la landing.

## 2026-12-01 (martes) — secuencia de emails, 3 guías, conversor y formulario en más guías
**Hecho**
- #34 (fusionado): motor B completo. Cron `secuencia-guias` (diario 10:07 UTC): 4 emails a `confirmado` en los días 0, 3, 6 y 10 desde la confirmación, baja firmada en cada uno (`sendEmail` admite `bajaUrl`), reserva atómica por `secuencia_n`, nunca dos el mismo día, respeta `EMAILS_ENABLED`. Al empezar la lista tenía 0 suscriptores, así que hoy no llega a nadie. Contenido solo con páginas propias y funciones reales del producto.
- #34: 3 guías evergreen (`dormir-y-rendimiento-deportivo`, `entrenar-con-frio-y-lluvia`, `como-elegir-zapatillas-running`, 1.500+ palabras, FAQ y JSON-LD) y herramienta `calculadora-conversor-ritmo-velocidad` (probada en navegador: 5:30/km = 10,9 km/h; 12 km/h = 5:00/km). Redirects, sitemap, `llms.txt` y landing al día.
- #34: formulario de captura de email en 18 guías más (ahora en todas salvo `bici-para-triatlon`, `entrenamiento-zona-2` y `recuperacion-entrenamiento`, que tienen otra estructura).
- 451 tests y build en verde. Sin PRs abiertos al empezar.

**A medias**
- Referidos y envío a clubes: sin empezar (semana 3 del plan). Los clubes necesitan lista revisada en el repo y códigos de Pro; los referidos, cambio de producto con código de un mes.
- Motor C (activación): sin cambios; con 1 alta/semana no hay base estadística, el cuello de botella es el tráfico.
- Formulario en las 3 guías con estructura distinta.
- Valencia y Madrid sin fecha verificada; IndexNow sin hacer.
- `recuperacion-altas` sigue desplegada (su ventana caducó el 20-nov): borrar función, bloque de `netlify.toml` y tests.

**Despliegue**: PR #34 fusionado; el deploy de producción visible en Netlify al cerrar la sesión seguía siendo el de 45b0351 (27-nov), a la espera de que terminara el build del merge. Comprobar al inicio de la próxima sesión.

**Siguiente (jueves 3-dic)**
- Comprobar el deploy de #34 y que `secuencia-guias` aparece en las funciones programadas.
- Borrar `recuperacion-altas`.
- Referidos: diseño mínimo (código de un mes de Pro, sin tocar precios) o primer bloque del envío a clubes (lista revisada, máx. 15 por semana).
- 3 guías + 1 herramienta (ideas: entrenar con pulsómetro o sin él, fuerza en casa para corredores, hidratación diaria; herramienta: calculadora de calorías de una sesión o de ritmo de bici).

## 2026-11-27 (viernes; sesión del jueves) — captura de email y 4 páginas nuevas
**Hecho**
- #32: motor B (captura de email). Migración `015` (`suscriptores_plan`, tabla nueva con RLS sin políticas; ya aplicada, no toca datos existentes), functions `suscribir-plan` (público, campo trampa, doble confirmación) y `suscripcion` (confirmar y baja con enlaces firmados), formulario en `plan-entrenamiento-10k` y `preparar-primer-triatlon`, evento GA4 `suscripcion_solicitada`. Tests y sección en `CLAUDE.md`. Ningún cron actual escribe a esta lista.
- #33: 3 guías evergreen (`correr-con-calor`, `escala-rpe-entrenamiento`, `cadencia-al-correr`, ~1.800 palabras, FAQ y JSON-LD) y herramienta `calculadora-hidratos-carrera` (probada en navegador). Redirects, sitemap, `llms.txt` y landing al día.
- 436 tests y build en verde. Sin PRs abiertos al empezar.

**A medias**
- Motor B: falta la secuencia de emails a `confirmado` (usa `secuencia_n`). Al crearla: contar destinatarios, filtrar `estado=eq.confirmado`, enlace de baja `urlAccion('baja', id)`. Hasta entonces quien confirma solo recibe la página de gracias. Además, el formulario está solo en 2 guías: extender al resto cuando la secuencia exista.
- Referidos, envío a clubes y motor C (activación): sin empezar.
- Valencia y Madrid sin fecha verificada; IndexNow sin hacer.

**Siguiente (martes 1-dic)**
- Secuencia de 4 emails en 10 días para `confirmado` (cron con `guardScheduled`) y formulario en más guías.
- Referidos; empezar el envío a clubes (lista revisada en el repo, máx. 15/semana).
- 3 guías + 1 herramienta (ideas: primer 5K en 6 semanas con enfoque de principiante no repetir, dormir y rendimiento, entrenar con lluvia/frío; herramienta: conversor de ritmo y velocidad).

## 2026-11-26 (jueves) — guías, predictor de tiempos y /precios
**Hecho**
- #30: 3 guías evergreen (`maraton-sevilla` con fecha 21-feb-2027 releída en la web oficial y título sin año, `prevenir-lesiones-corredor`, `transiciones-triatlon`; ~2.000 palabras, FAQ y JSON-LD) y herramienta `calculadora-predictor-tiempos-carrera` (Riegel, en el navegador, evento `herramienta_usada`, probada con Playwright). Redirects, sitemap, `llms.txt` y landing al día.
- #31: página `/precios` indexable (Free vs Pro, mensual vs anual, prueba de 7 días, cancelación, FAQ y JSON-LD con ofertas); precios sin tocar; Intervals.icu indicado solo con Pro de pago.
- 425 tests y build en verde. Sin PRs abiertos al empezar.
- Embudo (agregados, desde 26-oct): 3 semanas con 1 alta cada una y 3 la semana del 26-oct; solo 1 de ellas ha marcado una sesión. Con este volumen no hay base estadística para el motor C: el cuello de botella sigue siendo el tráfico.

**A medias**
- Motor B (captura de email + secuencia): no empezado. Necesita tabla nueva en Supabase (migración con copia previa), función `suscribir-plan` con doble confirmación y baja, y contar destinatarios sumando crons.
- Motor C: sin cambios; revisar el recorrido cuando haya más altas o con una prueba manual de extremo a extremo.
- Valencia y Madrid sin fecha verificada; IndexNow sin hacer.
- Despliegue de Netlify: comprobado con la herramienta, deploy actual de `tricoach-v2` en estado `ready`.

**Siguiente (martes 1-dic)**
- Motor B: migración `015` (tabla de suscriptores con token de confirmación y baja), función `suscribir-plan`, formulario en 2 guías y primer email de la secuencia; copia de seguridad antes.
- Referidos (semana 3 del plan).
- 3 guías + 1 herramienta (ideas: primer 10K en 8 semanas con enfoque de principiante, correr con calor, ritmo de recuperación; herramienta: calculadora de calorías/hidratos en carrera).

## 2026-11-24 (martes) — auto-plans, guías y cuenta atrás
**Hecho**
- #29: `auto-plans` genera plan a las Pro de pago y, a las cuentas solo en prueba, únicamente si pasan `cuentasActivas()` (si no se puede leer la actividad, solo Pro de pago); el log añade `dormidas_omitidas`. Decidido y documentado en `CLAUDE.md`.
- #29: 3 guías evergreen (`taper-puesta-a-punto-carrera`, `estrategia-ritmo-carrera`, `calentamiento-antes-de-correr`, 1.500+ palabras, FAQ y JSON-LD) y herramienta `calculadora-cuenta-atras-carrera` (probada en navegador, evento `herramienta_usada`). Redirects, sitemap, `llms.txt` y landing al día; 420 tests y build en verde.
- Sin PRs abiertos al empezar.

**A medias**
- Motor B (captura de email + secuencia): necesita tabla nueva en Supabase (migración con copia previa), función de alta con doble confirmación y baja; no empezado.
- Motor C (revisión del recorrido de activación) y `/precios`: no empezados.
- Valencia y Madrid siguen sin fecha verificada; IndexNow sin hacer.
- No se ha comprobado el despliegue de Netlify desde esta sesión.

**Siguiente (jueves 26)**
- Motor B: diseño y migración de la lista de captura (con copia), función `suscribir-plan` y baja; contar destinatarios antes de la secuencia.
- Motor C: revisar alta → plan → Hoy → marcar sesión y quitar un paso.
- `/precios`; 3 guías + 1 herramienta (ideas: primer 10K en 8 semanas, ritmo de series, predictor de tiempos; Sevilla/Barcelona con fecha de `tasks/carreras-espana.md`).

## 2026-11-19 (jueves) — guías, calculadora y calendario
**Hecho**
- #28: 3 guías evergreen (`entrenamiento-brick-triatlon`, `entrenamiento-series-running`, `semana-de-descarga-entrenamiento`, todas 1.500+ palabras con FAQ y JSON-LD) y herramienta `calculadora-ritmo-natacion-css` (400 m + 200 m, en el navegador, evento `herramienta_usada`, probada en navegador). Redirects, sitemap, `llms.txt` y landing al día; 407 tests y build en verde.
- `tasks/carreras-espana.md`: Sevilla (21-feb-2027) y Barcelona (14-mar-2027) verificadas en su web oficial.
- Sin PRs abiertos al empezar.

**A medias**
- Valencia y Madrid sin fecha verificada (ver `tasks/carreras-espana.md`).
- La tarea del 20-nov (borrar `recuperacion-altas`) sigue programada aparte.
- Aún no hay IndexNow.

**Siguiente (martes 24 / semana 2)**
- Captura de email en guías + secuencia (motor B) y primer arreglo de activación (motor C).
- `/precios`; 3 guías + 1 herramienta (ideas: ritmo de series, cuenta atrás hasta tu carrera; guías de Sevilla y Barcelona con fecha verificada, primer 10K en 8 semanas).
- Decidir `auto-plans` + `cuentasActivas` antes del lunes 23.

## 2026-11-17 (martes) — guías y calculadora
**Hecho**
- #27: 3 guías evergreen (`entrenamiento-fuerza-corredores`, `nutricion-carrera-larga`, `volver-a-entrenar-tras-parar`) y herramienta `calculadora-zonas-pulso` (porcentaje de FC máx. o Karvonen, en el navegador, sin guardar datos). Redirects, sitemap, `llms.txt` y landing al día; 403 tests y build en verde; calculadora probada en navegador.
- Sin PRs abiertos al empezar.

**A medias**
- Calendario de carreras españolas verificado (`tasks/carreras-espana.md`): la búsqueda web solo devolvió listados de terceros, sin fechas de la web oficial. No se apunta ninguna fecha sin verificar; reintentar leyendo las webs oficiales (Valencia, Sevilla, Barcelona, Madrid).
- Borrar `recuperacion-altas` el 20-nov (tarea programada aparte).

**Siguiente (jueves 19)**
- 3 guías evergreen más + 1 herramienta (ideas: ritmo de series, ritmo de natación CSS, cuenta atrás hasta tu carrera; guías: primer Hyrox en pareja/individual no repetir, brick, descarga).
- Calendario de carreras con fechas oficiales.
- Aún no hay IndexNow ni captura de email (semana 2).

## 2026-11-16 (lunes) — arranque
**Hecho**
- Plan de ventas acordado con Lucas y guardado (repo y Project).
- Fusionado #25: los emails de la prueba Pro solo van a cuentas con actividad reciente (corría mañana 17-nov con 27 cuentas dormidas).
- #26: eventos GA4 `session_completed` y `first_session_completed`; contacto de Privacidad → `coach@getricoach.com`; sección del plan en `CLAUDE.md`.
- Tareas programadas: informe semanal (lunes), ejecución del plan (martes y jueves), borrado de `recuperacion-altas` (20-nov).

**Datos del día**
- 51 altas, 7 en 30 días, 1 en 7 días. 3 Pro. 3 activos en chat (7 días).
- Solo 3 usuarios han marcado alguna sesión como hecha. Recuperación: 27 enviados, 0 volvieron.

**Siguiente (martes 17)**
- 3 guías evergreen (vocabulario neutro) + calculadora de zonas de pulso en página propia.
- Empezar el calendario de carreras españolas verificado (`tasks/carreras-espana.md`).

**Pendiente de decidir (se decide en la semana 2)**
- `auto-plans` genera plan a cuentas en prueba que no han vuelto (una generación con el modelo caro por cuenta). Las 27 recuperadas salen de la prueba el 20-nov, así que el lunes 23 ya no entran; aplicar `cuentasActivas` también ahí.

## 2026-12-05 (sábado, noche) — Invitar visible en "Hoy"
- Tarjeta compacta de invitación (variante `hoy` de `InvitarCard`) en Hoy, tras el seguimiento semanal, solo cuando hay al menos una sesión completada que no sea descanso.
- Se puede cerrar (✕) y no reaparece en 14 días (localStorage). La del perfil sigue igual.
- Evento `invitacion_compartida` lleva `desde: 'hoy'` para medir qué sitio convierte.

## 2026-12-05 (sábado, noche) — IndexNow en cada despliegue
- `netlify/functions/deploy-succeeded.js`: tras cada deploy de producción envía a IndexNow solo las URLs del sitemap con `lastmod` de los últimos 7 días. Sin secretos (la clave es el fichero público). Cualquier fallo se ignora para no afectar al deploy.
- Para que Bing/Yandex lo vean: mantener `lastmod` al día en `sitemap.xml` cuando se toque una página.

## 2026-12-05 (sábado, noche) — Lote de triatlón: sprint, olímpico y 70.3
- Tres guías nuevas (1.500-1.700 palabras cada una, FAQ con JSON-LD, tablas, enlazado interno a guías y calculadoras existentes): `plan-triatlon-sprint`, `plan-triatlon-olimpico`, `plan-triatlon-70-3`. Con formulario de captura de serie.
- Registradas en `netlify.toml`, `sitemap.xml`, `static/llms.txt` y landing. Sin fechas de carreras concretas (no verificadas, evergreen); sin Strava.
- Pendiente de este lote: guía de primera prueba en enero y carreras españolas con fecha oficial verificada.

## 2026-12-05 (sábado, noche) — Guía de empezar en triatlón en enero
- `empezar-triatlon-en-enero` (plan de 12 semanas para el primer sprint; evergreen, sin fechas de carreras). Registrada en redirects, sitemap, llms.txt y landing.
- Siguen pendientes las guías de carreras españolas con fecha oficial verificada (búsqueda web en la sesión del martes).

## 2026-12-05 (sábado, noche) — Vigilante y lastmod automático
- `vigilante` (diario 07:43 UTC): email de alerta si Stripe/métricas/Instagram no han hecho su trabajo; `instagram-publicar` avisa además en el momento si falla el día de publicación.
- `scripts/actualizar-lastmod.js` + `scripts/lastmod-hashes.json` + test: el `lastmod` del sitemap sigue a los cambios de contenido, para que IndexNow avise de las páginas realmente modificadas. Tras tocar una página: `node scripts/actualizar-lastmod.js`.
- No verificado: el perfil de Instagram (bio, enlace con UTM) lo comprueba Lucas; primera publicación real lunes 7-dic.

## 2026-12-05 (sábado, noche) — Perfil de Instagram listo
- Cuenta @getricoach (profesional). Lucas puso foto (monograma TC con punto naranja), nombre "TriCoach AI | Entrenador de triatlón y running", bio y enlace `https://getricoach.com/?utm_source=instagram&utm_medium=bio` (comprobado: la landing carga con UTM y sus botones llevan a /app).
- Siguiente verificación: primera publicación real el lunes 7-dic a las 18:07 (Madrid).

## 2026-12-05 (sábado, noche) — Reels automáticos
- Cada carrusel se convierte en un Reel (vídeo vertical con texto, sin música para evitar problemas de derechos, ~33 s) con `scripts/instagram/generar-reels.py`. Se publica el día siguiente al carrusel (martes, jueves y sábado 17:07 UTC) con `instagram-reel` + `instagram-reel-background`. Primeros Reels: 8, 10 y 12 de diciembre.
- Sin verificar en producción: depende del mismo token; el primer Reel real es el martes 8-dic ~18:07 (Madrid). Si Instagram rechaza el vídeo, llega aviso por email.

## 2026-12-06 (domingo, noche) — SEO de lo existente
**Datos (Search Console, semana 23-nov, solo agregados)**: 121 impresiones y 0 clics. Páginas con más impresiones: `maraton-valencia` (33, pos. 54), `plan-media-maraton` (26, pos. 62), `preparar-primer-triatlon` (23, pos. 65), `calculadora-ritmo-maraton` (14, pos. 21), `entrenamiento-series-running` (10, pos. 48). Con posiciones de 20 a 70 el problema no es el CTR sino el posicionamiento y la visibilidad interna; por eso se ataca el enlazado y la cobertura de preguntas, además de títulos.
**Hecho**
- Enlazado interno: las guías nuevas tenían 1-3 enlaces entrantes (las antiguas, 45). `scripts/enlazado-guias.js` sustituye el pie de 14 enlaces por un bloque con las 43 guías y herramientas agrupadas por tema, en las 45 páginas. Idempotente; una guía nueva se añade a `GRUPOS`. Test `enlazado-guias.test.js`.
- FAQPage (JSON-LD) en 5 guías que tenían FAQ visible sin marcar (media maratón, Hyrox, triatlón, primer triatlón, zona 2) y FAQ visible + JSON-LD nueva en Maratón Valencia, Madrid y Barcelona (solo datos que ya estaban en la página).
- Títulos y descripciones alineados con las consultas reales: `maraton-valencia`, `maraton-madrid`, `maraton-barcelona`, `plan-media-maraton`, `calculadora-ritmo-maraton`, `entrenamiento-series-running`, `natacion-para-triatlon`.
- Canibalización Valencia vs media maratón: la FAQ de las páginas de maratón remite a `plan-media-maraton` para quien prepara la media.
- Valencia: la fecha ya no lleva el año (hoy es el primer domingo de diciembre de 2026); confirmar fecha 2027 en la web oficial antes de poner otra.
**Sin resolver**: no hay acceso directo a qué 18 páginas están sin indexar (la tabla solo guarda las 12 con impresiones); el enlazado y IndexNow (lastmod actualizado en 45 páginas) son la palanca disponible. `limits.test.js` falla en main antes de este cambio (dependiente de fecha/entorno).



## 2026-12-06 (domingo, noche) — Activación: del alta a la primera sesión
**Medido (solo agregados, sin coaches ni atletas del dashboard; desde 15-jun):** ~42 altas, ~33 hacen onboarding, ~31 tienen plan, **1 ha marcado alguna sesión**. De las 20 altas con onboarding desde septiembre, solo 4 tenían plan en la primera hora (18 lo tienen algún día), y 3 llegaron a una segunda semana de plan.
**Lectura:** la fuga está entre "onboarding hecho" y "plan visto/primera sesión marcada". La bienvenida exigía escribir "generar" y luego decía "pulsa Plan en el menú" (sin botón).
**Hecho (PR de esta noche):**
- Botón "Crear mi plan ahora" en la bienvenida (un toque, sin teclear).
- Tras generar el plan, botón "Ver mi primera sesión" → pantalla Hoy.
- En Hoy, mientras no haya ninguna sesión completada, texto que explica que marcarla son 10 segundos y para qué sirve.
- Test `activacion-primer-plan.test.js`. Arreglado test `limits.test.js` que fallaba entre 00:00 y 02:00 Madrid (usaba fecha UTC).
**Propuesto sin activar (requiere decisión de Lucas):** un email único "tu primera sesión te espera" a altas con plan y 0 sesiones marcadas a las 48 h (solo `cuentasActivas`, con baja). No se ha creado.
**Medir tras el despliegue:** `scripts/embudo-semanal.sql` (plan en 1 h y marcó sesión); comparar altas desde el 7-dic.

## 2026-12-06 (domingo, noche) — Testimonios reales y referidos
- Testimonios dentro de la app: tarjeta en Hoy/Perfil tras ≥4 sesiones marcadas, consentimiento explícito, estado `pendiente`, aprobación manual con `scripts/testimonios.sql`, sección de la landing oculta hasta que haya uno aprobado. Retirable desde el perfil; Privacidad actualizada. **Falta: aplicar la migración 021** (Lucas, SQL Editor).
- Referidos: el incentivo (30 días Pro para ambos, sin Stripe) ya existía; añadido envío por WhatsApp cuando el navegador no tiene Web Share. Invitaciones canjeadas al empezar: 0.
- Sin emails nuevos ni contacto con usuarios.

## 2026-12-06 (domingo, noche) — 4 calculadoras nuevas
- `calculadora-ritmo-media-maraton` (objetivo → ritmo y parciales 5/10/15/20 km, ritmo constante o salida conservadora ±1 %), `calculadora-tiempo-triatlon` (sprint/olímpico/70.3/Ironman por segmentos + T1/T2), `calculadora-zonas-potencia-ftp` (7 zonas de Coggan desde FTP o test de 20 min, W/kg opcional) y `calculadora-tiempo-hyrox` (suma de 8 km y 8 estaciones, con estación más lenta).
- Mismo diseño y captura de email que las existentes (`#sub-box` → `suscribir-plan`), evento GA4 `herramienta_usada`. Registradas en `netlify.toml`, `sitemap.xml`, `static/llms.txt`, landing y hashes de lastmod. Sin Strava, sin fechas de carreras, sin cifras inventadas (solo distancias estándar y fórmulas conocidas).
- Comprobadas en navegador con Playwright (cálculos y sin errores de consola). `npm test`: 553 de 554; falla `limits.test.js` (también falla en `main` sin estos cambios, no relacionado). Build en verde.
- Pendiente: enlazar las calculadoras desde guías afines (plan-media-maraton, planes de triatlón, bici-para-triatlon, plan-entrenamiento-hyrox) cuando terminen los otros hilos que las tocan, para no chocar.



## 2026-12-06 (domingo, noche) — Email único "tu primera sesión te espera"
- Aprobado por Lucas. `netlify/functions/primera-sesion.js` (cron diario 08:47 UTC): altas de hace 48-72 h (no choca con `trial-dia3`, que va desde las 72 h), con plan y sin ninguna sesión marcada, sin baja, `cuentasActivas`, baja en un clic. Registro anti-repetición en `campanas_email` (tabla de la migración 020, ya existente: sin migración ni variables nuevas). Sin oferta de Pro. Recuento sin enviar: POST con `x-internal-secret` y `?modo=recuento`.


## 2026-12-07 (lunes, madrugada) — Noche de ventas: 20 tareas en una rama
Rama `noche-ventas-2026-12-07`, un PR, un commit por tarea (backlog en `tasks/backlog-noche-2026-12-07.md`).
- **Guías nuevas (9)**, todas con FAQ + JSON-LD, formulario de captura, enlazado de pie y sin fechas de carreras ni Strava: `frecuencia-cardiaca-maxima`, `entrenar-3-dias-semana-correr`, `ftp-ciclismo-como-medirlo`, `tabla-ritmos-running` (tabla calculada, no copiada), `objetivos-running-nuevo-ano`, `calendario-carreras-a-b-c`, `material-primer-triatlon`, `cuanto-correr-por-semana` y la comparativa honesta `entrenador-personal-plan-pdf-o-app-ia` (precios solo los propios: Free, 14,99 €/mes, 119 €/año; sin cifras de otros).
- **Índice `/guias`** (`guias.html`): todas las guías y herramientas agrupadas, enlazada desde el pie de todas las páginas y la landing.
- **Enlaces cruzados**: bloque «Para seguir» en 20 guías/calculadoras afines (calculadoras ↔ guías de distancia, FTP ↔ bici, objetivos ↔ febrero, etc.).
- **CTA a /app** (`utm_source=calculadora&utm_medium=resultado`, evento GA4 `calculadora_cta_app`) bajo el resultado de 10 de las 11 calculadoras (`calculadora-ritmo-maraton` tiene otra estructura y ya tenía CTA general).
- **Schema**: `WebApplication` gratuita (sin valoraciones) en las 11 calculadoras. Landing, `/precios` y `/clubes` ya tenían schema.
- **/clubes**: sección con material gratuito para compartir con el club (sin email en frío).
- **Instagram**: 7 carruseles nuevos (1, 4, 6, 8, 11, 13 y 15 de enero) con imágenes y 7 Reels (publicación el día siguiente). Cola cubierta hasta el 15-ene; el vigilante avisará cuando queden <4 días. `generar.py` y `generar-reels.py` aceptan ids para no reescribir los existentes.
- **Test** `enlaces-internos.test.js`: ningún enlace interno de las páginas apunta a algo que no existe.
- No se tocó nada de precios, Stripe, env, token de Meta ni emails; no se crearon tareas programadas; sin migraciones nuevas.
- **Pendiente tras fusionar**: comprobar en Search Console la indexación de las 10 páginas nuevas (IndexNow avisa solo); la cola de Instagram sigue necesitando carruseles desde el 18-ene.

## 2026-12-07 (lunes, madrugada) — Mejoras de producto en "Hoy" (retención)
- **Semana 2 en un toque**: sin plan de esta semana, "Hoy" crea el plan ahí mismo (`generatePlan`, sin forzar) con el resumen de la semana pasada ("completaste X de Y"). Antes mandaba a otra pantalla; en Free el plan no llega solo.
- **Sesiones pendientes**: tarjeta "¿Hiciste estas sesiones?" (`SesionesPendientes`) para marcar desde Hoy sesiones pasadas olvidadas ("Sí, la hice" con esfuerzo vía `completarSesion`, o "No pude", guardado en localStorage `sesiones_descartadas`).
- **Cierre tras completar**: progreso de la semana y botón "Cuéntale al coach cómo ha ido" (→ coach).
- **Fallos**: si guardar la sesión falla, se avisa y se puede reintentar (antes silencioso). "Hoy" usa el día local del dispositivo (no hay zona horaria en el perfil; Latinoamérica ve su día).
- Aviso de instalar solo en iPhone/iPad (el texto era de iOS); aria-label/aria-pressed en los botones de esfuerzo.
- Lógica pura en `src/lib/hoy.js`, test `hoy.test.js`. Sin emails, Stripe, precios ni migraciones.
- **Medir**: `scripts/embudo-semanal.sql` (sesión marcada, vuelve en 7 días) y GA4 `session_completed`.

## 2026-12-07 (lunes, madrugada) — Segunda tanda de mejoras de producto (PR sobre el 59)
Calidad antes que número: 18 cambios con impacto real, sin relleno.
- **Datos que se perdían en silencio**: guardar una sesión desde el modal, desde Hoy o `completarSesion` ya no cierra sin avisar si falla (el modal se queda abierto con aviso); el onboarding avisa si no puede guardar el perfil y no se guarda dos veces; el login muestra carga y error de Google.
- **Bug de semana**: "Semana X de Y" (Hoy, Progreso y prompt del coach) saltaba a la siguiente de jueves a domingo (`Math.round`); ahora `semanaDelCiclo` (floor). Progreso ya no usa `toISOString` para "hoy".
- **Móvil**: campos a 16 px en móvil (iOS hacía zoom al enfocar; el chat estaba a 15 px), el chat ya no cierra el teclado tras cada mensaje, modales con scroll en pantallas pequeñas, botones del Plan con zona de toque de 40 px, sesiones pendientes de Hoy debajo de la de hoy.
- **Accesibilidad**: `lang="es"` y zoom permitido (antes `user-scalable=no`), anillo de foco con teclado, `prefers-reduced-motion`, navegación inferior con `aria-current`, modales con rol y Escape, etiquetas en botones ✕/chat/micro, etiquetas del perfil asociadas a sus campos, `role="log"` en el chat.
- **Fiabilidad**: el error de conexión del coach ya no se reenvía al modelo como respuesta suya; la suscripción de Supabase ya no recarga perfil y plan cada vez que la pestaña recupera el foco y se desuscribe.
- Probado en navegador a 390 px con datos simulados (Hoy, completar, fallo al guardar, sesiones pendientes, sin plan, Plan, Coach, Progreso, Perfil): sin desbordes ni errores de página.
- Sin emails, Stripe, precios, env ni migraciones.

## 2026-12-07 (lunes) — Cola de Instagram del 18-ene al 26-feb
- 18 carruseles nuevos (lun/mié/vie del 18-ene al 26-feb) con sus 18 Reels (publicación el día siguiente, hasta el 27-feb). Cada uno enlaza a una guía o calculadora existente: cuánto correr, frío y lluvia, ritmo de carrera, fuerza, lesiones, sueño, primer 5K, cadencia, nutrición, recuperación, natación, bici, taper, series, volver tras parar, comparativa entrenador/PDF/app, zonas de pulso y predictor de tiempos.
- Contenido solo de lo que dicen las guías (sin cifras de usuarios, sin fechas de carreras, sin Strava, sin precios ni oferta: la campaña de enero va por email). Las de salud avisan de que no sustituyen a un profesional sanitario.
- Cola cubierta hasta el 26-feb; el vigilante avisará cuando queden <4 días. Falta cola desde el 1-mar.

## 2026-12-22 (martes, noche) — Revisión completa orientada a clientes de pago (pedida por Lucas)
- **Dónde está el atasco**: visitas. Diciembre lleva 0 altas (septiembre 13, octubre 6, noviembre 5). GA4 semana del 14-dic: 10 sesiones. Search Console: 281 impresiones y 0 clics. Instagram publica, pero no trae ninguna visita medida. De las 4 altas con onboarding desde la reactivación (5-nov), las 4 tuvieron plan y 1 pagó (canceló el 9-dic): muestra mínima, pero no apunta al precio ni al pago como primer problema.
- **Competencia**: Runna está en español desde sep-2025 (19,99 €/mes). «En español» ya no diferencia en carrera; sí triatlón/Hyrox, el chat y el precio.
- **Construido**: semana de muestra sin registro (landing + página propia + CTA de 52 guías), entrada con email, 2 páginas de intención de compra, landing más corta en móvil (20.100 → 14.800 px).
- **Arreglado**: `testimonios-publicos` (502 en producción), pago cobrado sin activar Pro en silencio, doble suscripción posible, insignia BETA que tapaba botones y campos, textos del pie montados en todas las guías, onboarding enseñado a quien ya tenía cuenta si fallaba la red.
- **Medir desde ahora**: `semana_generada` → `semana_a_registro` → `sign_up` (GA4) y `profiles.origen`.
- **Comprobar tras fusionar**: pedir un código con un email real, `testimonios-publicos` en 200 y la semana de muestra en el móvil.
- **Pendiente de decidir por Lucas**: si se mantiene 0 € de presupuesto. A este ritmo no se llega a las 25-30 altas al mes del plan.
- **Aviso legal**: landing y guías cargan GA4 sin pedir consentimiento (la app sí lo pide). No se ha tocado: cambiarlo reduce lo que se mide.

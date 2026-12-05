# Plan "TriCoach vende solo" — desde el 4-dic-2026 (ejecuta Claude)

Sustituye al calendario del plan del 16-nov (`tasks/plan-ventas-2026-11-16.md`), pero mantiene sus motores, reglas y criterio de corte. El avance se apunta en `tasks/ventas-bitacora.md`.

## Decisiones de Lucas (4-dic)
- Presupuesto: **0 €**.
- Redes: **solo Instagram, publicando por API** (TikTok fuera).
- **Activación sí**: primer plan nada más acabar el onboarding y recordatorio el día de la sesión.
- Directorios gratuitos: pendiente (sin OK todavía).
- No contactar a usuarios individualmente (p. ej. al primer cliente de pago).
- Todo lo recurrente corre en la nube (funciones de Netlify + tareas programadas de Claude), nunca en el Mac ni el navegador de Lucas.

## Situación de partida (3-4 dic)
- 53 perfiles; ~1 alta/semana; 4 altas en 30 días.
- 3 Pro: 1 cliente externo de pago confirmado, 1 cuenta de Lucas, 1 cuenta del panel de coach.
- Search Console: 10 clics en 3 meses; 21 páginas indexadas, 18 sin indexar.
- Lista de email de las guías: 0 suscriptores. Invitaciones canjeadas: 0.

## Estado a 5-dic-2026 (noche)
| # | Pieza | Estado |
|---|---|---|
| 1 | Origen de cada alta (`profiles.origen`, migración 019, UTM sin cookies) | Hecho, desplegado |
| 2 | Stripe diario → `metricas_stripe` (migración 018) | Hecho, funcionando. Mirar `en_modo_real` para separar prueba de real |
| 3 | Search Console + GA4 semanal → `metricas_semana` (migración 017) | Hecho, funcionando |
| 4 | Informe del lunes ampliado | Prompt actualizado; la tarea del informe está **apagada** porque su modelo (Fable) necesita créditos de uso: hay que decidir modelo |
| 5 | Captura de email en las 7 calculadoras | Hecho |
| 6 | Landing / precios / alta en 390 px | Hecho (tabla de la landing); sin desbordes en las guías nuevas |
| 7 | IndexNow en cada despliegue | Hecho (`deploy-succeeded`, URLs con `lastmod` de 7 días) |
| 8 | Primer plan al acabar el onboarding | Ya existía |
| 9 | Recordatorio del día de la sesión | Ya existía (`session-reminder`) |
| 10 | Instagram: cola + generador + publicador (L/X/V 17:07 UTC) | Hecho. **Sin verificar de extremo a extremo**: primera publicación lunes 7-dic 18:07 Madrid |
| 11 | Lote de triatlón | Sprint, olímpico y 70.3 publicados (5-dic). Faltan: primer triatlón en enero y carreras españolas con fecha oficial verificada |
| 12 | Invitar visible en "Hoy" tras marcar una sesión | Hecho (cerrable 14 días) |
| 13 | Tareas programadas reajustadas | Ejecución martes/jueves actualizada; informe del lunes actualizado pero apagado |

Pendientes menores: borrar `_backup_profiles_20261205` cuando Lucas confirme; comprobar si `coach@getricoach.com` recibe correo; directorios gratuitos sin OK; lote de carruseles posteriores al 11-dic.

## En automático desde el lunes 7-dic
| Cuándo | Quién | Qué |
|---|---|---|
| Diario | Función | Stripe → Supabase, secuencia de emails de la lista, recordatorios a cuentas activas |
| Lun, mié y vie | Función | Post en Instagram (si hay carrusel con la fecha de hoy) |
| Lunes | Función | Search Console + GA4 → Supabase |
| Cada despliegue | Función | Aviso a IndexNow |
| Lunes 08:47 | Claude | Informe semanal (apagado hasta decidir modelo) |
| Martes | Claude | 2 guías + 1 herramienta |
| Jueves | Claude | 1 guía + optimizar 2 páginas + una mejora de conversión |
| 1.er lunes de mes | Claude | Revisión mensual por canal |
| Semanal | Claude | Dejar listos los carruseles de la semana siguiente |

Enero: email de oferta anual a la lista y a Free activos, guías de "empezar en enero" indexadas y doble cadencia.

## Reglas
Sin gasto, sin tocar precios, sin email en frío (LSSI), emails solo a cuentas activas y con baja en un clic, nada inventado, solo agregados en informes, copia antes de tocar datos, tests y build en verde. Claude no maneja claves ni tokens: los pega Lucas en Netlify. No mencionar Strava en nada público.

## Criterio de corte
31-ene: con menos de 30 altas/mes o menos del 20 % de altas que marcan una sesión, se replantea (presupuesto o producto).

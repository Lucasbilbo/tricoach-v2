-- Moderación de testimonios (a mano, en el SQL Editor de Supabase). Nunca se publica nada sin aprobar aquí.
-- 1) Ver los pendientes (no se muestran emails ni ids; solo lo que la persona aceptó publicar):
SELECT id, texto, nombre_publico, deporte, creado_at FROM testimonios WHERE estado = 'pendiente' ORDER BY creado_at;

-- 2) Aprobar (se publica EXACTAMENTE ese texto, sin editarlo) o rechazar:
-- UPDATE testimonios SET estado = 'aprobado', aprobado_at = now() WHERE id = <id>;
-- UPDATE testimonios SET estado = 'rechazado' WHERE id = <id>;

-- 3) Ver qué se muestra ahora en la landing:
-- SELECT id, texto, nombre_publico, deporte FROM testimonios WHERE estado = 'aprobado' ORDER BY aprobado_at DESC LIMIT 6;

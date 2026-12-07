-- Motivos de cancelación (migración 022). Solo lectura. Pega en el SQL Editor de Supabase.
SELECT creado_at::date AS dia, origen, motivo, comentario
FROM motivos_baja
ORDER BY creado_at DESC
LIMIT 50;

-- Recuento por motivo
SELECT coalesce(motivo, 'sin motivo') AS motivo, count(*) FROM motivos_baja GROUP BY 1 ORDER BY 2 DESC;

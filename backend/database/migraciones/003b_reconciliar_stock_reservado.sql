-- Paso de datos posterior a las migraciones 003/004 y a la carga de seed.sql.
-- Estado: NO APLICADO. Requiere revisar las filas y aprobar el resultado.
--
-- Recalcula reservas desde pedidos no anulados ni entregados. No modifica
-- Inventario.cantidad. Ejecutar antes de habilitar reservas, salidas o ventas.
-- Los estados se comparan sin distinguir mayúsculas según los estados de Spec 009.

UPDATE Producto p
LEFT JOIN (
    SELECT dp.Producto_id,
           SUM(dp.cantidad) AS cantidad_reservada
    FROM Pedidos pe
    INNER JOIN Detalle_pedido dp ON dp.Pedidos_id = pe.id
    WHERE LOWER(pe.estado) IN ('pendiente', 'confirmado', 'preparando')
    GROUP BY dp.Producto_id
) reservas ON reservas.Producto_id = p.id
SET p.stock_reservado = COALESCE(reservas.cantidad_reservada, 0);

-- Verificación posterior: no debe devolver filas.
SELECT p.id AS id_producto,
       i.cantidad AS stock_fisico,
       p.stock_reservado
FROM Producto p
INNER JOIN Inventario i ON i.Producto_id = p.id
WHERE p.stock_reservado > i.cantidad;

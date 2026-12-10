# Migraciones oficiales

Esta carpeta contiene la única secuencia oficial de migraciones del proyecto.

No use carpetas duplicadas ni archivos SQL históricos fuera de esta ubicación.
Las operaciones deben revisarse, respaldarse y aprobarse antes de ejecutarse.

Secuencia pendiente:

1. `003_create_historialcambios.sql` — solo si `HistorialCambios` no existe.
2. `004_add_credito_id_pedidos.sql`
3. `005_add_pedido_id_ventas.sql`
4. `006_add_pedido_id_abonos.sql`
5. `008_create_cotizaciones_envio.sql`
6. `010_add_creditos_abonos_cliente_portal.sql`
7. `011_add_pedido_venta_workflow.sql`
8. `012_completar_esquema_operaciones.sql` — habilita las operaciones que antes respondían 501 (productos, proveedores, clientes, compras, categorías, registro y recuperación de contraseña).
9. `013_add_estado_tablas_auxiliares.sql` — agrega `estado` a `Tipo_Cliente`, `Impuestos` y `Devoluciones`; sin ella esas rutas responden `500`.
10. `014_add_estado_rol_y_costo_venta.sql` — agrega `descripcion` y `estado` a `ROL` y `Permisos`, y `costo_unitario` a `Detalle_Venta`.

En una instalación nueva no se ejecuta nada de esta carpeta: `database/schema.sql` ya incluye las migraciones.

Las migraciones `001` y `002` ya fueron aplicadas y no se deben ejecutar nuevamente.

# Migraciones oficiales

Esta carpeta contiene la única secuencia oficial de migraciones del proyecto.

No use carpetas duplicadas ni archivos SQL históricos fuera de esta ubicación.
Las operaciones deben revisarse, respaldarse y aprobarse antes de ejecutarse.

## Instalación nueva

En una base vacía se ejecuta todo, en este orden: `../schema.sql`, **todos** los archivos
de esta carpeta (001 a 013, en orden numérico) y `../seed.sql`. Verificado en MariaDB 10.4.

## Base que ya existía

Secuencia pendiente:

1. `003_create_historialcambios.sql` — solo si `HistorialCambios` no existe.
2. `004_add_credito_id_pedidos.sql`
3. `005_add_pedido_id_ventas.sql`
4. `006_add_pedido_id_abonos.sql`
5. `008_create_cotizaciones_envio.sql`
6. `010_add_creditos_abonos_cliente_portal.sql`
7. `011_add_pedido_venta_workflow.sql`
8. `012_completar_esquema_operaciones.sql` — habilita las operaciones que antes respondían 501 (productos, proveedores, clientes, compras, categorías, registro y recuperación de contraseña).
9. `013_add_descripcion_rol.sql` — guarda la descripción de los roles. **El backend la necesita para listar roles.**

En la base original, las migraciones `001` y `002` ya estaban aplicadas y no se deben ejecutar nuevamente.

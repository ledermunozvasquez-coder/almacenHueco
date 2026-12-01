# Plan — Spec 004 Categorías de productos

## Alcance implementable

Se usan `Categoria` y `Producto` del `schema.sql` vigente. El backend implementa categorías raíz, filtro por estado, búsqueda por id/nombre, detalle con productos asociados, conteo de productos, cambio de estado y eliminación cuando no hay productos. Los permisos se asocian al permiso semilla disponible `Gestionar Productos`.

## Diferencias y bloqueos del esquema

- `Categoria.nombre` y `descripcion` tienen límites físicos de 45 y 100 caracteres, menores que los máximos lógicos de la spec; las validaciones respetan el DDL.
- No existe `id_categoria_padre`; solo se crean categorías raíz y no se simula la jerarquía.
- No existe `HistorialCategoria`; edición y restauración quedan explícitamente en `501 ESQUEMA_CATEGORIAS_PENDIENTE` para no actualizar datos sin cumplir el historial requerido.
- No se crea una relación hija inexistente. La FK física `Producto.Categoria_id` y un conteo previo impiden eliminar categorías con productos.

No se modifica `schema.sql` ni se aprueba ningún cambio de `CAMBIOS.md`.

# Plan — Spec 004 Categorías de productos

## Alcance implementable

Se usan `Categoria` y `Producto` del `schema.sql` vigente. El backend implementa categorías raíz, filtro por estado, búsqueda por id/nombre, detalle con productos asociados, conteo de productos, cambio de estado y eliminación cuando no hay productos. Los permisos se asocian al permiso semilla disponible `Gestionar Productos`.

## Diferencias y bloqueos del esquema

- `Categoria.nombre` y `descripcion` tienen límites físicos de 45 y 100 caracteres, menores que los máximos lógicos de la spec; las validaciones respetan el DDL.
- No existe `id_categoria_padre`; solo se crean categorías raíz y no se simula la jerarquía.
- Edición y restauración usan `HistorialCambios` (migración 003) y la columna `Categoria.Categoria_padre_id` (migración 012); ya no responden `501 ESQUEMA_CATEGORIAS_PENDIENTE`.
- No se crea una relación hija inexistente. La FK física `Producto.Categoria_id` y un conteo previo impiden eliminar categorías con productos.

No se modifica `schema.sql` ni se aprueba ningún cambio de `CAMBIOS.md`.

## Frontend (Atomic Design, vanilla)

- Vista: `FRONTEND/src/pages/categorias/categorias.html` (`.html` + `.css` + `.js`), montada con la plantilla `templates/panel` (o `autenticacion` / `tienda` en vistas públicas).
- Datos: servicio de `FRONTEND/src/services/`; `http.js` es el único punto con `fetch`, añade el Bearer y desempaqueta `{ ok, data, meta, error }`.
- Listados: organismo `tabla-datos` (filas clonadas de `<template>`); filtros con `barra-filtros`; altas y ediciones en `<dialog>` fijos con `formulario-entidad`; confirmaciones con `dialogo`.
- Seguridad: ruta protegida por sesión y rol (`montarPanel({ roles })`), botones restringidos con `data-roles`; el JWT no aparece en el DOM ni en la consola.

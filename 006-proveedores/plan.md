# Plan — Spec 006 Proveedores

## Alcance y fuentes

Se implementan las historias HU-45 a HU-51 con la arquitectura plana de `backend/src/`. Se contrastaron los criterios de `006-proveedores/spec.md`, SRS v1.0 y las tablas `Proveedores`/`Compras` de `backend/database/schema.sql`. `CAMBIOS.md` permanece intacto y no contiene cambios aprobados para completar el modelo de proveedor.

## Esquema físico y decisiones

La tabla física `Proveedores` solo tiene `id`, tipo/documento, campos de nombre y apellido, `nit_proveedor`, `telefono`, `correo_electronico` y fechas. El seed coloca nombres de empresa en `primer_nombre`; el backend los presenta como `nombre_registrado` y no los reasigna a razón social o persona de contacto.

La lectura y búsqueda consultan únicamente columnas físicas. El modelo deja en `null` los atributos lógicos que el esquema no puede verificar, y `meta` enumera las columnas ausentes. Con la columna `estado` de la migración 012 la lista filtra por estado (antes respondía `501`).

La eliminación sí puede implementarse: primero comprueba compras asociadas y devuelve `409` si las hay; la FK `Compras.Proveedores_id` permanece como protección ante una compra concurrente. Se convierten errores de restricción referencial a `409`.

Crear, editar y cambiar estado están habilitados con las columnas de la migración 012. Antes se bloqueaban con `501` cuando la operación requiere razón social, contacto completo, régimen, ubicación, ciudad, dirección, estado u otros atributos que no persisten en el esquema. Si el NIT ya existe, la creación responde `409`; si se intenta cambiar NIT con compras, responde `409`.

Lectura se autoriza a los roles `Administrador` y `Vendedor`, como establece el SRS v1.0. El seed no otorga al Vendedor `Gestionar Compras`, por lo que no se usa un permiso de otra área para cubrir esa lectura. Las mutaciones usan Administrador + el permiso semilla `Gestionar Compras`.

## Cambios SQL propuestos para aprobación

No ejecutar antes de acordar el mapeo/backfill de registros existentes. Un primer paso seguro sería añadir nullable y endurecer restricciones solo después de revisión:

```sql
ALTER TABLE Proveedores
  ADD COLUMN razon_social VARCHAR(100) NULL,
  ADD COLUMN regimen ENUM('responsable_iva', 'no_responsable_iva') NULL,
  ADD COLUMN ciudad VARCHAR(60) NULL,
  ADD COLUMN ubicacion VARCHAR(100) NULL,
  ADD COLUMN direccion VARCHAR(120) NULL,
  ADD COLUMN nombre_contacto VARCHAR(50) NULL,
  ADD COLUMN apellido_contacto VARCHAR(50) NULL,
  ADD COLUMN tipo_documento_contacto ENUM('CC', 'CE') NULL,
  ADD COLUMN documento_contacto VARCHAR(15) NULL,
  ADD COLUMN estado ENUM('activo', 'inactivo') NULL,
  ADD COLUMN categoria_productos VARCHAR(60) NULL,
  ADD UNIQUE KEY uk_proveedor_documento_contacto (documento_contacto);
```

Justificación: Spec 006 requiere estos datos para crear/listar/detallar/editar y mantener estado/identidad de contacto. No se propone migrar `primer_nombre` a `razon_social` sin aprobación, ni asignar `estado='activo'` automáticamente a filas existentes. El caso de compras pendientes también requiere acordar cómo representar ese estado en Spec 007; `Compras.estado` no existe y no se agrega aquí sin definir su ciclo de vida. Si se aprueba la propuesta, debe incorporarse primero a `CAMBIOS.md` y revisarse el plan de backfill; no se ejecutó SQL.

## Pruebas y dependencias

Pruebas unitarias con repositorios simulados cubren consultas parametrizadas, mapeo del modelo, permisos, validación, restricciones de compras y bloqueos del esquema. La integración MySQL queda condicional a `RUN_DB_INTEGRATION=1`. No se añadieron dependencias.

## Frontend (Atomic Design, vanilla)

- Vista: `FRONTEND/src/pages/proveedores/proveedores.html` (`.html` + `.css` + `.js`), montada con la plantilla `templates/panel` (o `autenticacion` / `tienda` en vistas públicas).
- Datos: servicio de `FRONTEND/src/services/`; `http.js` es el único punto con `fetch`, añade el Bearer y desempaqueta `{ ok, data, meta, error }`.
- Listados: organismo `tabla-datos` (filas clonadas de `<template>`); filtros con `barra-filtros`; altas y ediciones en `<dialog>` fijos con `formulario-entidad`; confirmaciones con `dialogo`.
- Seguridad: ruta protegida por sesión y rol (`montarPanel({ roles })`), botones restringidos con `data-roles`; el JWT no aparece en el DOM ni en la consola.

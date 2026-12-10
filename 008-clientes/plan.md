# Plan — Clientes

## Alcance y fuentes

Implementar Spec 008 contra el SRS v1.0 disponible, `008-clientes/spec.md`, `backend/database/schema.sql`, `seed.sql` y `CAMBIOS.md`. El encabezado de la spec alude a SRS v2.0, pero esa versión no está disponible ni reemplaza la v1.0.

El esquema permite consultas, clasificación mediante `Tipo_Cliente`, contacto físico básico, crédito/pedidos relacionados, estado lógico, edición de campos existentes y borrado lógico. No se modificarán SQL, seed ni `CAMBIOS.md`.

## Diseño técnico

- Mantener archivos planos por capa bajo `backend/src/`.
- El modelo transforma filas y expresa como `null` los atributos requeridos por la spec pero ausentes en el esquema.
- El repositorio consulta `Clientes`, `Tipo_Cliente`, `Credito`, `Pedidos` y `Detalle_pedido` con `mysql2/promise` y parámetros.
- El servicio aplica reglas de unicidad para el documento, edición limitada a columnas físicas, bloqueo de borrado con pedidos y confirmación de desactivación cuando existen pedidos abiertos.
- Administrador y Vendedor pueden consultar, registrar (sujeto a bloqueo de esquema) y editar; solo Administrador puede borrar lógicamente y cambiar el estado.
- El alta persiste la ficha completa y el consentimiento (`acepta_tratamiento_datos`, `fecha_autorizacion`) con la migración 012; ya no responde `501`.
- El estado de cliente inactivo deberá ser verificado por las operaciones de creación de pedidos/ventas al implementarse Specs 009 y 011; ese cumplimiento transversal aún no se afirma.

## Cambios de base de datos pendientes de aprobación

`CAMBIOS.md` ya propone `Clientes.id_vendedor_asignado` para coordinación con Spec 010. La ficha requerida por Spec 008 necesita además decidir y aprobar, al menos:

- Persistencia de autorización de tratamiento de datos y su fecha.
- Dirección y ciudad.
- Separación inequívoca de razón social/NIT frente a nombre y documento personal, con unicidad apropiada.
- Nombre/apellido de contacto de persona jurídica, si no deben reutilizarse las columnas de nombre actuales.
- Relación opcional del cliente con una cuenta `Usuario`, necesaria para enlazar de forma verificable clientes autenticados.

La columna `estado_cliente` y la relación `Tipo_Cliente_id` ya existen; no se propone duplicarlas. Esta lista no autoriza migraciones.

## Pruebas y dependencias

Pruebas unitarias con repositorios dobles y una prueba de integración opcional condicionada a `RUN_DB_INTEGRATION=1`. No se añade ninguna dependencia.

## Frontend (Atomic Design, vanilla)

- Vista: `FRONTEND/src/pages/clientes/clientes.html` (`.html` + `.css` + `.js`), montada con la plantilla `templates/panel` (o `autenticacion` / `tienda` en vistas públicas).
- Datos: servicio de `FRONTEND/src/services/`; `http.js` es el único punto con `fetch`, añade el Bearer y desempaqueta `{ ok, data, meta, error }`.
- Listados: organismo `tabla-datos` (filas clonadas de `<template>`); filtros con `barra-filtros`; altas y ediciones en `<dialog>` fijos con `formulario-entidad`; confirmaciones con `dialogo`.
- Seguridad: ruta protegida por sesión y rol (`montarPanel({ roles })`), botones restringidos con `data-roles`; el JWT no aparece en el DOM ni en la consola.

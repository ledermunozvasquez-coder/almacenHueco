# Plan — Compras

## Alcance y fuentes

Implementar la parte de Spec 007 que puede respaldarse con el esquema físico disponible: consultas, búsqueda, detalle y generación de PDF individual y mensual. La fuente normativa de requisitos es el SRS v1.0 disponible, junto con `spec.md`, `backend/database/schema.sql`, `seed.sql` y `CAMBIOS.md`. La referencia a SRS v2.0 dentro del encabezado de la spec no cambia la versión disponible ni autoriza a inventar requisitos o campos.

No se modifican tablas ni datos. Alta, anulación y cualquier operación de inventario que dependa de campos ausentes permanecen explícitamente pendientes de aprobación SQL.

## Diseño técnico

- Mantener las capas planas de `backend/src/`: `models`, `repositories`, `services`, `controllers`, `middlewares`, `routes` y `utils`.
- El modelo transforma filas y normaliza tipos, sin consultas ni validaciones HTTP.
- El repositorio consulta `Compras`, `Detalle_Compra`, `Proveedores` y `Producto` exclusivamente mediante `mysql2/promise` y parámetros SQL.
- El servicio coordina filtros, reglas de disponibilidad del esquema, errores, totales del reporte y la delegación a utilidades PDF.
- Los controladores usan el sobre HTTP uniforme para JSON y transmiten PDFs como adjuntos.
- Las rutas aplican autenticación JWT, rol Administrador/Vendedor para consulta y el permiso `Gestionar Compras` para funciones administrativas.
- Las fechas de filtro y periodo mensual se basan en `Compras.fecha_creacion`; no se confunde fecha de registro con fecha de compra.
- Los generadores usan PDFKit ya declarado como dependencia y limitan la respuesta PDF a 10 MiB.

## Cambios de esquema requeridos para completar HU-52/53/57

Revisar y aprobar antes de modificar SQL:

- `Compras.metodo_pago`, `estado`, `Usuario_id`, `motivo_anulacion` y `fecha_compra`.
- `Producto.costo_promedio`, `precio_mayorista`, `precio_detal` y `stock_reservado`, además de decidir cómo se registra la actualización de precios.
- `Proveedores.estado` para validar proveedores activos.
- Relaciones, restricciones e historial de movimiento/auditoría suficientes para registrar/anular la compra atómicamente e impedir existencias disponibles negativas.

Esta lista identifica dependencias, no constituye una migración aprobada ni inventario de SQL final. Confirmar contra `CAMBIOS.md` y no aplicar automáticamente.

## Dependencia

| Dependencia | Justificación |
|---|---|
| `pdfkit` (ya presente en `package.json`) | Generar los documentos PDF requeridos por HU-58 y HU-59. No se agrega una dependencia nueva. |

## Verificación

Probar transformaciones de modelo, parametrización de repositorio, reglas y errores de servicio, rutas/roles/validaciones, estructura/tamaño de PDFs y una integración opcional condicionada a base de pruebas. No afirmar conexión real a MySQL sin ejecutar dicha integración.

## Frontend (Atomic Design, vanilla)

- Vista: `FRONTEND/src/pages/compras/compras.html` (`.html` + `.css` + `.js`), montada con la plantilla `templates/panel` (o `autenticacion` / `tienda` en vistas públicas).
- Datos: servicio de `FRONTEND/src/services/`; `http.js` es el único punto con `fetch`, añade el Bearer y desempaqueta `{ ok, data, meta, error }`.
- Listados: organismo `tabla-datos` (filas clonadas de `<template>`); filtros con `barra-filtros`; altas y ediciones en `<dialog>` fijos con `formulario-entidad`; confirmaciones con `dialogo`.
- Seguridad: ruta protegida por sesión y rol (`montarPanel({ roles })`), botones restringidos con `data-roles`; el JWT no aparece en el DOM ni en la consola.

# Plan complementario — Reporte de usuarios

## Alcance

Completar HU-21 mediante `GET /api/v1/reportes/usuarios?rol&estado&formato`, conservando las capas `routes → controllers → services → repositories` y el esquema físico actual de `Usuario` y `ROL`.

## Diseño

- El repositorio consulta los campos de usuario no sensibles, filtrando por rol y estado.
- El servicio genera PDF o Excel y agrega totales de usuarios, activos e inactivos.
- El controlador entrega el archivo con `Content-Type` y `Content-Disposition`.
- `formato` se valida como `pdf` o `excel`; las pruebas cubren ambos formatos y el rechazo de formatos no admitidos.

## Complexity Tracking

| Dependencia | Justificación |
|---|---|
| `pdfkit@0.14.0` | Generar el PDF requerido por HU-21; la versión CommonJS funciona con Node.js 20 y el proyecto CommonJS. |
| `exceljs` | Generar el archivo Excel requerido por HU-21. |

El reporte usa exclusivamente columnas que existen en el `schema.sql`. No requiere migraciones.

# Plan complementario — PDF de compras

## Alcance

Completar HU-58 mediante `GET /api/v1/compras/:id/pdf`. HU-59 permanece bloqueada porque la tabla física `Compras` no registra estado ni motivo de anulación.

## Diseño

- El servicio obtiene el detalle mediante el repositorio y construye un PDF con número, fecha, proveedor, productos y total.
- La ruta requiere autenticación y permiso de creación de compras, conforme al actor Administrador de HU-58.
- La respuesta es un archivo PDF y se rechazan documentos superiores a 10 MB.
- El reporte mensual continúa devolviendo 501; no se infiere qué compras deben excluirse del total.

## Complexity Tracking

| Dependencia | Justificación |
|---|---|
| `pdfkit@0.14.0` | Generar el PDF requerido por HU-58; la versión CommonJS funciona con Node.js 20 y el proyecto CommonJS. |

No se ejecutan migraciones ni se modifican datos.

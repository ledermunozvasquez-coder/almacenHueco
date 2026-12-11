# Compras — Spec 007

> **Actualización 2026-12-10 (migración 012):** registrar y anular compras está implementado con `Compras.estado` y `Compras.Usuario_id` (migración 012): transacción con entrada de inventario y costo; la anulación revierte existencias (409 `STOCK_INSUFICIENTE_PARA_ANULAR`, 409 `COMPRA_YA_ANULADA`). Las menciones a `501` que queden más abajo describen el estado anterior a la migración 012; el código actual ya no responde `501`.

Base URL: `/api/v1`. JSON responses use `{ ok, data, meta, error }`. PDF endpoints return `application/pdf` attachments. Authenticated read operations accept Administrador or Vendedor; registration, cancellation, and individual purchase PDFs require Administrador with `Gestionar Compras`.

## Endpoints

| Method and route | Access | Behavior |
|---|---|---|
| `GET /compras?page&limit&q&proveedor&desde&hasta` | Administrador or Vendedor | Paginated list/search by physical purchase code, total, supplier name/NIT, and registration date. |
| `GET /compras/:id` | Administrador or Vendedor | Physical purchase details and product lines. |
| `POST /compras` | Administrador + `Gestionar Compras` | Registers header (`COMP-NNN`), lines, inventory entry and cost update in one transaction; 422 `PRODUCTO_REPETIDO`. |
| `PATCH /compras/:id/anulacion` | Administrador + `Gestionar Compras` | Cancels with reason and reverts inventory; 409 `STOCK_INSUFICIENTE_PARA_ANULAR` / `COMPRA_YA_ANULADA`. |
| `GET /compras/:id/pdf` | Administrador + `Gestionar Compras` | Generates an individual purchase PDF using physical data. |
| `GET /reportes/compras?mes=YYYY-MM&formato=pdf` | Administrador or Vendedor | Generates the monthly PDF based on `Compras.fecha_creacion`. |

Validation errors return `422`, missing purchases return `404`, unauthenticated/unauthorized requests return `401`/`403`. SQL-dependent integration tests are skipped unless `RUN_DB_INTEGRATION=1` is set.

## Schema boundaries

The implementation uses only the existing `Compras`, `Detalle_Compra`, `Proveedores`, and `Producto` columns. Purchase date filters and monthly reports use `Compras.fecha_creacion` (registration date); `Detalle_Compra.fecha_compra` is returned per line but is not treated as the purchase header date.

The schema does not contain `Compras.metodo_pago`, `Compras.estado`, `Compras.Usuario_id`, `Compras.motivo_anulacion`, or a header `fecha_compra`. It also lacks `Producto.costo_promedio`, `Producto.precio_mayorista`, `Producto.precio_detal`, `Producto.stock_reservado`, and `Proveedores.estado`. Accordingly, the model exposes unavailable header values as `null`, PDFs label them unavailable, and create/cancel operations are not simulated.

The monthly report includes the physical purchases found in the selected registration-date interval. It cannot exclude cancelled purchases because the schema has no cancellation status. This limitation appears in each report PDF.

Do not treat schema proposals as approved. `schema.sql` and `seed.sql` remain
unchanged; the pending schema proposals and their traceability are recorded in
`database/CAMBIOS.md`.

## Examples

Successful listing (`200`):

```json
{
  "ok": true,
  "data": [{
    "id_compra": 1,
    "codigo": "COMP-001",
    "id_proveedor": 2,
    "proveedor": "Textiles del Sur",
    "nit_proveedor": "812345678",
    "total": 120000,
    "fecha_registro": "2026-09-10 10:00:00",
    "fecha_compra": null,
    "metodo_pago": null,
    "estado": null
  }],
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "campos_no_disponibles": [
      "Compras.estado",
      "Compras.metodo_pago",
      "Compras.Usuario_id",
      "Compras.motivo_anulacion",
      "Compras.fecha_compra",
      "Producto.costo_promedio",
      "Producto.precio_mayorista",
      "Producto.precio_detal",
      "Proveedores.estado"
    ],
    "fecha_usada": "Compras.fecha_creacion (registro)"
  },
  "error": null
}
```

Historical example — schema-dependent operation (`501`, no longer produced after migration 012):

```json
{
  "ok": false,
  "data": null,
  "meta": null,
  "error": {
    "code": "ESQUEMA_COMPRAS_PENDIENTE",
    "message": "La operación requiere columnas o reglas que no existen en schema.sql",
    "details": {
      "operacion": "crear_compra",
      "pendientes": ["Compras.estado", "Compras.metodo_pago"]
    }
  }
}
```

Invalid input (`422`) follows the common validation error envelope and identifies each invalid field.

## Tests

From `backend/`, run `npm test`. Unit tests use repository doubles; the integration test requires an explicitly configured test database and `RUN_DB_INTEGRATION=1`. The real MySQL connection has not been verified.

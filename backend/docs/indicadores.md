# Indicadores de desempeño — Spec 012

> **Actualización 2026-12-10 (migración 012):** el filtro `vendedor` está implementado en comparativo y Pareto, y los totales de compras excluyen las anuladas (`Compras.estado`). Ganancia bruta y rotación siguen sin calcularse por falta de datos y se informan en `meta.campos_no_disponibles`. Las menciones a `501` que queden más abajo describen el estado anterior a la migración 012; el código actual ya no responde `501`.

Base `/api/v1`. Todos los endpoints requieren JWT de Administrador con permiso
`Gestionar Ventas` (RN-24). Las consultas usan agregaciones SQL parametrizadas y
excluyen ventas cuyo estado físico sea `ANULADA`.

## Endpoints

| Ruta | Parámetros | Datos devueltos |
|---|---|---|
| `GET /indicadores/ventas-comparativo` | `periodos` con dos o más valores separados por coma | Total de ventas por periodo, variación respecto al anterior y detalle semanal. |
| `GET /indicadores/pareto-productos` | `desde`, `hasta`; opcional `formato=pdf` | Productos hasta el 80% acumulado por valor; rotación indicada como no disponible. |
| `GET /indicadores/ventas-categoria` | `desde`, `hasta` | Unidades y valor vendidos por categoría. |
| `GET /indicadores/compras-ganancias` | `mes=YYYY-MM` | Compras/ventas de ese mes y tres meses previos, ganancia bruta no disponible, existencias actuales por categoría. |

`periodos` acepta `YYYY-MM`, `YYYY-Www`, `YYYY-Qn` o `YYYY`; ejemplo:
`/indicadores/ventas-comparativo?periodos=2026-10,2026-11`. Si el total del
periodo anterior es cero, `variacion_porcentual` es `"N/A"` en lugar de dividir
por cero. El parametro `vendedor` filtra por `Ventas.id_vendedor` (migracion 011).

Ejemplo de uso:

```text
GET /api/v1/indicadores/ventas-categoria?desde=2026-10-01&hasta=2026-10-31
Authorization: Bearer <token>
```

Los reportes de Pareto PDF son documentos internos de hasta 10 MiB, sin logo
incorporado; incluyen la limitación de rotación.

## Tablas y límites

- Ventas por periodo: `Ventas.fecha_creacion`, `valor_total`, `estado`.
- Pareto: `Ventas` → `Detalle_Venta` → `Producto`.
- Categorías: `Ventas` → `Detalle_Venta` → `Producto` → `Categoria`.
- Compras: `Compras.fecha_creacion`, `valor_total`.
- Existencias: `Categoria` → `Producto` → `Inventario.cantidad`.

Los filtros por vendedor usan `Ventas.id_vendedor` (migracion 011). El esquema/migraciones propuestas no
aportan `Detalle_Venta.costo_unitario` ni historial de existencias, de modo que
no se calcula ganancia bruta historica ni rotacion con stock promedio.
Las sumas mensuales excluyen las compras anuladas (`Compras.estado`, migracion 012).
Las existencias informadas son el inventario físico actual.

Las brechas y propuestas SQL constan en `backend/database/CAMBIOS.md`; no se
han aprobado ni aplicado. `schema.sql` y `seed.sql` no se modificaron.

## Errores

- `401`: JWT ausente o inválido.
- `403`: el usuario no es Administrador con permiso.
- `413`: PDF superior a 10 MiB.
- `422`: periodo, formato o fechas inválidas.

Pruebas dirigidas desde `backend/`: `node --test tests\\indicadores.*.test.js`.
La integración real depende de `RUN_DB_INTEGRATION=1` y configuración de la
base de pruebas; MySQL no se ha comprobado.

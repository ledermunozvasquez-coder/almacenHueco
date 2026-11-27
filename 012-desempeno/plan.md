# Plan Técnico — Spec 012: Desempeño organizacional

**Rama**: `012-desempeno`  
**SRS**: §4.12 Desempeño organizacional (HU-104 – HU-107)  
**Constitución**: Principios I–VII aplicables  
**Estado**: Plan para revisión

## 1. Alcance

Implementar los indicadores clave del negocio: ventas comparativas por periodo y vendedor, productos destacados (pareto), ventas por categoría, compras, ganancias y existencias por categoría. Solo accesible por Administrador (RN-24).

## 2. Endpoints (4 únicos)

| # | Método | Ruta | HU | Prioridad |
|---|--------|------|----|-----------|
| 1 | GET | `/api/v1/indicadores/ventas-comparativo?periodos&vendedor` | HU-104 | P2 |
| 2 | GET | `/api/v1/indicadores/pareto-productos?desde&hasta&vendedor&formato` | HU-105 | P2 |
| 3 | GET | `/api/v1/indicadores/ventas-categoria?desde&hasta` | HU-106 | P2 |
| 4 | GET | `/api/v1/indicadores/compras-ganancias?mes` | HU-107 | P2 |

## 3. Dependencias de módulos compañeros (no implementar)

| Módulo | Contrato necesario | Estado |
|--------|-------------------|--------|
| 007-compras | `GET /api/v1/compras` (fecha, valor_total, estado) | Pendiente |
| 011-ventas | `GET /api/v1/ventas` (fecha, valor_total, estado, id_vendedor, detalles con Producto_id, cantidad, precio_total) | Disponible |
| 005-productos | `GET /api/v1/productos` (nombre, Categoria_id, Inventario.cantidad) | Pendiente |
| 003-gestion-acceso | `authenticateToken`, `requirePermission`, `req.usuario` | Pendiente |

## 4. Cambios de base de datos (`backend/database/CAMBIOS.md`)

No se requieren columnas nuevas. Se reutilizan tablas existentes:
- `Ventas` (estado, fecha_creacion, valor_total, id_vendedor)
- `Detalle_Venta` (Producto_id, cantidad, precio_total)
- `Producto` (id, nombre, Categoria_id)
- `Categoria` (id, nombre)
- `Inventario` (Producto_id, cantidad)
- `Compras` (fecha_creacion, valor_total, estado) — pendiente módulo 007

## 5. Reglas de negocio (RN-)

- **RN-24**: Solo el Administrador accede al tablero y a sus reportes; los indicadores excluyen ventas y compras anuladas.

## 6. TBD pendientes (no inventar valores)

| ID | Qué falta | Impacto |
|----|-----------|---------|
| TBD-02 | Mecanismo de notificaciones al correo | No aplica a indicadores (solo lectura) |
| TBD-03 / TBD-04 | Régimen tributario e IVA aplicable | Los valores de ventas ya incluyen IVA; no se recalcula |

## 7. Transacciones

Todos los endpoints de indicadores son de solo lectura (SELECT). No requieren transacciones de escritura.

## 8. Cálculos de indicadores

- **Ventas comparativas**: Suma de `valor_total` de ventas confirmadas por periodo, variación porcentual entre periodos.
- **Pareto productos**: Productos ordenados por `SUM(precio_total)` descendente; acumulación hasta el 80% del total.
- **Ventas por categoría**: Agrupación por `Categoria.nombre` con `SUM(cantidad)` y `SUM(precio_total)`.
- **Compras y ganancias**: Compras del mes vs 3 meses anteriores; ganancia bruta = ventas confirmadas − costo de lo vendido; categorías con más existencias por `Inventario.cantidad`.
# Feature Specification: Desempeño organizacional

**Feature Branch**: `012-desempeno`  
**Created**: 2026-11-21  
**Status**: Clarified — implementado (backend + frontend); pendiente verificación de integración con MySQL.  
**Proyecto**: Sistema de Gestión de Compras, Inventario y Ventas (Almacén El Hueco (Medellín)) · **SRS**: `SRS-Almacen_El_hueco-v2.0.md` §4.12 · **Historias**: HU-104 – HU-107  
**Input**: "Centraliza y muestra los indicadores clave del negocio: ventas comparativas por periodo y vendedor, productos destacados, ventas por categoría, compras, ganancias frente a otros meses y categorías con más existencias. Actores: Administrador."

> Spec generada a partir del SRS v2.0 y de las historias de usuario del proyecto. Respeta la estructura de `spec-template.md` de spec-kit; los encabezados van en español con su equivalente en inglés. Antes de `/speckit.plan`, ejecute `/speckit.clarify` si hay marcas `[NEEDS CLARIFICATION]`.

## Clarifications

### Session 2026-12-10

- Q: ¿Los indicadores se pueden filtrar por vendedor? → A: Sí: `vendedor` en el comparativo y en Pareto (`Ventas.id_vendedor`, migración 011). Ya no responden 501.
- Q: ¿Se excluyen las compras anuladas? → A: Sí: con `Compras.estado` (migración 012) los totales de compras omiten las anuladas (`meta.compras_excluidas`).
- Q: ¿Cómo se calculan la ganancia bruta y la rotación? → A: Ganancia bruta = ventas − costo de lo vendido, con `Detalle_Venta.costo_unitario` guardado al vender (migración 014; las ventas anteriores usan el precio de compra vigente al migrar). Rotación = unidades vendidas / existencia promedio estimada (existencia actual + unidades vendidas / 2).

## Escenarios de usuario y pruebas (User Scenarios & Testing) *(obligatorio)*

### Historia 1 — Consultar el reporte comparativo de ventas (Prioridad: P2) · HU-104

**Como** Administrador, **quiero** comparar las ventas de dos o más periodos y por vendedor, **para** evaluar el desempeño comercial.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite evaluar el desempeño comercial.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/indicadores/ventas-comparativo?periodos&vendedor` y en la pantalla «Inicio › Tablero (Ventas comparativas)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** que selecciono noviembre y octubre de 2026 y un vendedor, **cuando** genero el reporte, **entonces** veo las ventas de cada periodo, la variación porcentual destacada en un gráfico y el detalle por semana.
2. **Dado** periodos de semanas, meses, trimestres o años, **cuando** los selecciono, **entonces** el reporte se recalcula.

### Historia 2 — Consultar los productos destacados (Prioridad: P2) · HU-105

**Como** Administrador, **quiero** ver el pareto de los productos más vendidos y su rotación, **para** identificar los de mayor rotación.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite identificar los de mayor rotación.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/indicadores/pareto-productos?desde&hasta&vendedor&formato` y en la pantalla «Inicio › Tablero (Productos destacados)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un periodo, **cuando** abro Productos destacados, **entonces** veo el pareto (productos que suman el 80 % de las ventas) y la rotación de cada uno en gráfico de columnas, líneas o dispersión.
2. **Dado** el pareto, **cuando** lo exporto, **entonces** descargo un PDF discriminado por periodo y vendedor.

### Historia 3 — Consultar las ventas por categoría (Prioridad: P2) · HU-106

**Como** Administrador, **quiero** ver las ventas agrupadas por categoría, **para** identificar cuáles tienen mayor demanda.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite identificar cuáles tienen mayor demanda.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/indicadores/ventas-categoria?desde&hasta` y en la pantalla «Inicio › Tablero (Ventas por categoría)», con los datos semilla, verificando los escenarios 1 a 1.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** un rango de fechas, **cuando** abro Ventas por categoría, **entonces** veo un gráfico con cada categoría, las unidades vendidas y el valor, y puedo exportarlo.

### Historia 4 — Consultar compras, ganancias y existencias (Prioridad: P2) · HU-107

**Como** Administrador, **quiero** ver las compras del periodo, la ganancia frente a meses anteriores y las categorías con más existencias, **para** decidir qué comprar y cómo va la rentabilidad.

**Por qué esta prioridad (Why this priority)**: Prioridad Media en el backlog del proyecto. Aporta valor porque permite decidir qué comprar y cómo va la rentabilidad.

**Prueba independiente (Independent Test)**: Se prueba de forma aislada invocando `GET /api/v1/indicadores/compras-ganancias?mes` y en la pantalla «Inicio › Tablero (Compras y ganancias)», con los datos semilla, verificando los escenarios 1 a 2.

**Escenarios de aceptación (Acceptance Scenarios)**:

1. **Dado** el mes actual, **cuando** abro el tablero, **entonces** veo compras del mes, ganancia bruta (ventas − costo de lo vendido) comparada con los 3 meses anteriores y las categorías ordenadas por unidades en existencia.
2. **Dado** un mes sin datos, **cuando** lo consulto, **entonces** los indicadores muestran 0.

### Casos límite (Edge Cases)

- Periodos sin ventas: la variación porcentual se muestra como «N/A» en lugar de dividir por cero.

## Requerimientos (Requirements) *(obligatorio)*

### Requerimientos funcionales (Functional Requirements)

- **FR-001**: El sistema DEBE comparar las ventas de dos o más periodos (semana, mes, trimestre o año), opcionalmente por vendedor, mostrando la variación porcentual en un gráfico. *(RF-DES-01 · HU-104)*
- **FR-002**: El sistema DEBE mostrar el pareto de productos más vendidos y su índice de rotación (unidades vendidas / existencia promedio) en el periodo, con gráficos de columnas, líneas o dispersión. *(RF-DES-02 · HU-105)*
- **FR-003**: El sistema DEBE exportar el pareto en PDF por periodo y vendedor. *(RF-DES-03 · HU-105)*
- **FR-004**: El sistema DEBE mostrar las ventas agrupadas por categoría con unidades y valor en un gráfico filtrable por rango de fechas. *(RF-DES-04 · HU-106)*
- **FR-005**: El sistema DEBE mostrar las compras del periodo, la ganancia bruta comparada con los meses anteriores y las categorías con más existencias. *(RF-DES-05 · HU-107)*

### Requerimientos no funcionales aplicables

Aplican todos los principios de `constitution.md` y los RNF transversales del SRS §5.

## Criterios de éxito (Success Criteria) *(obligatorio)*

### Resultados medibles (Measurable Outcomes)

- **SC-001**: El tablero carga en menos de 3 segundos con un año de datos.
- **SC-002**: Las ventas del tablero coinciden con el listado de ventas confirmadas en el 100 % de las pruebas.

## Supuestos (Assumptions)

- Se implementa después de (o junto con) las specs: 007-compras, 011-ventas.
- La autenticación JWT y la autorización por permisos están disponibles (spec de acceso); mientras no lo estén, los endpoints se prueban con un usuario semilla.

## Insumos para `/speckit.plan` (no normativo)

Detalle orientativo para el plan técnico. No reemplaza las decisiones del plan, pero cualquier desviación debe quedar justificada en `plan.md`.

**API REST sugerida** (base `/api/v1`, sobre `{ ok, data, meta, error }`):

| Método | Ruta | Propósito | HU |
|---|---|---|---|
| GET | `/api/v1/indicadores/ventas-comparativo?periodos&vendedor` | Consultar el reporte comparativo de ventas | HU-104 |
| GET | `/api/v1/indicadores/pareto-productos?desde&hasta&vendedor&formato` | Consultar los productos destacados | HU-105 |
| GET | `/api/v1/indicadores/ventas-categoria?desde&hasta` | Consultar las ventas por categoría | HU-106 |
| GET | `/api/v1/indicadores/compras-ganancias?mes` | Consultar compras, ganancias y existencias | HU-107 |

**Pantallas (frontend vanilla):**

- Inicio › Tablero (Ventas comparativas) — HU-104
- Inicio › Tablero (Productos destacados) — HU-105
- Inicio › Tablero (Ventas por categoría) — HU-106
- Inicio › Tablero (Compras y ganancias) — HU-107

**Reglas de negocio:**

- **RN-24**: Solo el Administrador accede al tablero y a sus reportes; los indicadores excluyen ventas y compras anuladas.

## Pantallas (UI) — Frontend *(Atomic Design, vanilla)*

| Vista | Archivo | Roles |
|-------|---------|-------|
| Panel de desempeño | `FRONTEND/src/pages/desempeno/desempeno.html` | Administrador |

**Endpoints consumidos** (solo desde `FRONTEND/src/services/*.js`): `GET /indicadores/compras-ganancias`, `GET /indicadores/ventas-comparativo`, `GET /indicadores/pareto-productos`, `GET /indicadores/ventas-categoria`.

**Componentes**: tarjeta-indicador (KPI del mes), tabla-datos por sección, formularios de filtro por sección; las proporciones se muestran con `<progress>` (sin gráficos construidos en JS).

**Interacciones**:
- Ganancia bruta del mes frente a los meses anteriores (HU-107) y rotación de cada producto del Pareto (HU-105).
- Valores iniciales: mes actual, comparativo del mes anterior y el actual, y últimos 30 días.
- Cada sección se consulta por separado y muestra su propio error (por ejemplo 422 `PERIODOS_INVALIDOS`).

**Estados de pantalla**: cargando (bloque `data-estado="cargando"`), vacío, error (mensaje y código de la API) y datos; paginación con `meta.page/limit/total`.

**Errores**: 401 → cierre de sesión y redirección a `login.html?motivo=sesion-expirada`; 403 → alerta «No tiene permisos…» o bloque 403 si el rol no puede ver la vista; 422 → error junto a cada campo (`details[].campo`) y alerta del formulario; 404/409 → alerta con el mensaje y el código de la API; 5xx → alerta con el código.

**Pruebas de UI**: checklist en `FRONTEND/docs/pruebas-ui.md` (éxito, error, responsive) y capturas en `FRONTEND/docs/capturas/`.

## Trazabilidad

| Historia spec | HU | RF | Excel |
|---|---|---|---|
| 1 | HU-104 | RF-DES-01 | HU_133 |
| 2 | HU-105 | RF-DES-02, RF-DES-03 | HU_134 |
| 3 | HU-106 | RF-DES-04 | HU_133 |
| 4 | HU-107 | RF-DES-05 | Inferida (ficha) |


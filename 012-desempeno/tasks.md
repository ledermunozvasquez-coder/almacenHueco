# Tareas — Spec 012: Desempeño organizacional

**Rama**: `012-desempeno`  
**Instrucción**: Marcar `[X]` solo cuando la tarea esté implementada y comprobada.

## HU-104 — Consultar el reporte comparativo de ventas · P2

- [ ] T104-1: Crear repositorio de indicadores (`indicadores.repository.js`) con consultas SQL parametrizadas
- [ ] T104-2: Crear servicio de indicadores (`indicadores.service.js`) con lógica de comparativo de ventas
- [ ] T104-3: Crear controlador de indicadores (`indicadores.controller.js`) con formato `{ok,data,meta,error}`
- [ ] T104-4: Crear validador de indicadores (`indicadores.validator.js`) con express-validator
- [ ] T104-5: Crear rutas de indicadores (`indicadores.routes.js`) con GET /api/v1/indicadores/ventas-comparativo
- [ ] T104-6: Probar reporte comparativo por dos periodos
- [ ] T104-7: Probar reporte comparativo por vendedor
- [ ] T104-8: Probar variación porcentual (evitar división por cero → "N/A")

## HU-105 — Consultar los productos destacados · P2

- [ ] T105-1: Implementar GET /api/v1/indicadores/pareto-productos con desde/hasta/vendedor/formato
- [ ] T105-2: Probar pareto (productos que suman el 80% de las ventas)
- [ ] T105-3: Probar rotación de productos (unidades vendidas / existencia promedio)
- [ ] T105-4: Probar exportación en PDF por periodo y vendedor (501 pendiente TBD-02)

## HU-106 — Consultar las ventas por categoría · P2

- [ ] T106-1: Implementar GET /api/v1/indicadores/ventas-categoria con desde/hasta
- [ ] T106-2: Probar agrupación por categoría con unidades y valor
- [ ] T106-3: Probar filtro por rango de fechas

## HU-107 — Consultar compras, ganancias y existencias · P2

- [ ] T107-1: Implementar GET /api/v1/indicadores/compras-ganancias con mes
- [ ] T107-2: Probar compras del mes y ganancia bruta comparada con 3 meses anteriores
- [ ] T107-3: Probar categorías ordenadas por unidades en existencia
- [ ] T107-4: Probar mes sin datos (indicadores en 0)

## Transversales

- [ ] T12-1: Crear modelo de datos (`indicadores.model.js`)
- [ ] T12-2: Wire-up de rutas en `backend/src/app.js`
- [ ] T12-3: Probar que solo Administrador accede (RN-24, 403 para otros roles)
- [ ] T12-4: Documentar endpoints en README
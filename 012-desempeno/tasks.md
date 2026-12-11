# Tareas — Spec 012: Desempeño organizacional

Marcar `[X]` únicamente cuando se implementó y verificó. Las métricas sin
soporte físico se informan como pendientes, no se aproximan con columnas de
significado diferente.

## HU-104 — Ventas comparativas

- [X] Crear consultas SQL parametrizadas para ventas agregadas por rango y semana.
- [X] Aceptar periodos semanales, mensuales, trimestrales y anuales.
- [X] Calcular variación entre periodos y devolver `N/A` cuando el periodo previo es cero.
- [X] Validar Administrador, JWT y filtros.
- [X] Filtrar comparativo por vendedor (implementado con `Ventas.id_vendedor`); antes el servicio respondía 501 aunque la
  migración 011 propone `Ventas.id_vendedor`; implementar el filtro después de
  validar el esquema.

## HU-105 — Pareto de productos

- [X] Agregar unidades/valor vendidos por producto y calcular el umbral acumulado 80%.
- [X] Exportar el Pareto filtrado a PDF con límite de 10 MiB.
- [X] Devolver metadatos de rotación no disponible.
- [X] Filtrar Pareto por vendedor (implementado con `Ventas.id_vendedor`); antes el servicio respondía 501 aunque la
  migración 011 propone `Ventas.id_vendedor`; implementar el filtro después de
  validar el esquema.
- [x] Calcular rotación (unidades vendidas / existencia promedio estimada). (verificado 2026-12-10 en base de pruebas)

## HU-106 — Ventas por categoría

- [X] Agrupar ventas físicas por categoría, unidades y valor dentro de fechas.
- [X] Excluir ventas con estado físico `ANULADA`.

## HU-107 — Compras, ganancias y existencias

- [X] Consultar compras y ventas físicas del mes y los tres meses previos.
- [X] Listar existencias actuales agregadas por categoría.
- [x] Calcular ganancia bruta con `Detalle_Venta.costo_unitario` (migración 014). (verificado 2026-12-10 en base de pruebas)
- [X] Excluir compras anuladas con `Compras.estado` (migración 012).

## Transversales

- [X] Crear servicio, controlador, validador, rutas y repositorio planos.
- [X] Registrar las rutas en `src/routes/index.js`.
- [X] Probar repositorio, servicio, permisos y validaciones con dobles.
- [X] Preparar integración MySQL opcional, documentación y colección Postman.
- [x] Ejecutar integración real al configurar base de pruebas y credenciales. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/desempeno/desempeno.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Tarjetas KPI y barras `<progress>` por sección.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Revisión de integración frontend–backend

- [X] Mostrar la ganancia bruta del mes (HU-107) y la rotación en el Pareto (HU-105).
- [X] Prueba en Chrome contra la API real con MariaDB.

## Fuera del alcance de v1

No son tareas de esta entrega: dependen de un servicio de correo o de una aprobación externa.

- Añadir exportación adicional si se decide formato en la especificación; la ruta sugerida no define formato.

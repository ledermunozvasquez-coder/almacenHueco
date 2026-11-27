# Backend — Almacén El Hueco (Medellín)

Monolito Node.js + Express + MySQL 8 para el Sistema de Gestión de Compras, Inventario y Ventas.

## Módulos implementados (Specs 009, 010, 011, 012)

| Spec | Módulo | Endpoints | Historias |
|------|--------|-----------|-----------|
| 009 | Pedidos | 13 + 1 tarea programada | HU-67 a HU-79 |
| 010 | Créditos y abonos | 16 | HU-80 a HU-94 |
| 011 | Ventas | 10 | HU-95 a HU-103 |
| 012 | Desempeño organizacional | 4 | HU-104 a HU-107 |

**Total: 43 endpoints únicos**

## Estructura del repositorio

```
backend/
├── src/
│   ├── app.js              # Configuración Express, rutas y middleware de errores
│   ├── server.js           # Punto de entrada, conexión DB e inicio del servidor
│   ├── config/
│   │   └── db.js           # Pool de conexiones MySQL (mysql2/promise)
│   ├── middlewares/
│   │   ├── auth.js         # Autenticación JWT (contrato con Spec 003)
│   │   ├── permisos.js     # Autorización por permisos (requirePermission)
│   │   ├── validacion.js   # Validación con express-validator
│   │   └── errorHandler.js # Manejo centralizado de errores
│   ├── modules/
│   │   ├── pedidos/        # Spec 009 (13 endpoints)
│   │   ├── creditos-abonos/# Spec 010 (16 endpoints)
│   │   ├── ventas/         # Spec 011 (10 endpoints)
│   │   └── desempeño/      # Spec 012 (4 endpoints)
│   └── utils/
│       ├── response.js     # Formato { ok, data, meta, error }
│       └── codigo.js       # Generación de códigos consecutivos
├── database/
│   ├── schema.sql          # Esquema original (23 tablas, 31 RF)
│   ├── seed.sql            # Datos de prueba
│   └── CAMBIOS.md          # Documento único de cambios de esquema
├── tests/
│   ├── pedidos.test.js
│   ├── ventas.test.js
│   ├── creditos-abonos.test.js
│   └── desempeño.test.js
├── docs/postman/
│   └── coleccion-almacen-el-hueco.postman_collection.json
├── .env.example
├── package.json
└── README.md
```

## Formato de respuesta

Todas las respuestas siguen el sobre uniforme:

```json
{
  "ok": true,
  "data": { ... },
  "meta": { "page": 1, "limit": 10, "total": 100 },
  "error": null
}
```

Códigos HTTP: 200, 201, 204, 400, 401, 403, 404, 409, 422, 500.

## Endpoints por módulo

### 009 — Pedidos (HU-67 a HU-79)

| Método | Ruta | Historia |
|--------|------|----------|
| POST | `/api/v1/pedidos` | HU-67 |
| POST | `/api/v1/clientes/me/pedidos` | HU-68 |
| POST | `/api/v1/pedidos/:id/productos` | HU-69 |
| DELETE | `/api/v1/pedidos/:id/productos/:idProducto` | HU-70 |
| PATCH | `/api/v1/pedidos/:id/estado` | HU-71 |
| GET | `/api/v1/pedidos` | HU-72, HU-73 |
| GET | `/api/v1/clientes/me/pedidos` | HU-72 |
| GET | `/api/v1/pedidos/:id` | HU-74 |
| PATCH | `/api/v1/pedidos/:id/anulacion` | HU-75 |
| GET | `/api/v1/pedidos/:id/pdf` | HU-76 (501) |
| GET | `/api/v1/pedidos/por-vencer?horas=2` | HU-77 |
| PATCH | `/api/v1/pedidos/:id/envio` | HU-78 |
| GET | `/api/v1/reportes/pedidos` | HU-79 (501) |
| POST | `/api/v1/pedidos/vencidos/ejecutar-anulacion` | HU-77 (tarea) |

### 010 — Créditos y abonos (HU-80 a HU-94)

| Método | Ruta | Historia |
|--------|------|----------|
| POST | `/api/v1/creditos` | HU-80 |
| GET | `/api/v1/creditos` | HU-81, HU-82 |
| GET | `/api/v1/creditos/:id` | HU-83 |
| PATCH | `/api/v1/creditos/:id/estado` | HU-84 |
| PATCH | `/api/v1/creditos/:id/anulacion` | HU-85 |
| GET | `/api/v1/clientes/me/creditos` | HU-86 |
| POST | `/api/v1/pedidos/:id/abonos` | HU-87 |
| POST | `/api/v1/clientes/me/pedidos/:id/abonos` | HU-88 |
| PATCH | `/api/v1/abonos/:id/verificacion` | HU-88 |
| GET | `/api/v1/abonos` | HU-89, HU-90 |
| GET | `/api/v1/clientes/me/abonos` | HU-89 |
| GET | `/api/v1/abonos/:id` | HU-91 |
| PATCH | `/api/v1/abonos/:id/anulacion` | HU-92 |
| GET | `/api/v1/abonos/:id/pdf` | HU-93 (501) |
| GET | `/api/v1/creditos/por-vencer?dias=5` | HU-94 |
| POST | `/api/v1/creditos/:id/recordatorio` | HU-94 |

### 011 — Ventas (HU-95 a HU-103)

| Método | Ruta | Historia |
|--------|------|----------|
| POST | `/api/v1/ventas` | HU-95 |
| PATCH | `/api/v1/ventas/:id/confirmacion` | HU-95 |
| GET | `/api/v1/ventas/:id/comprobante.pdf` | HU-95 (501) |
| POST | `/api/v1/ventas/:id/productos` | HU-96 |
| DELETE | `/api/v1/ventas/:id/productos/:idProducto` | HU-97 |
| GET | `/api/v1/ventas` | HU-98, HU-99 |
| GET | `/api/v1/reportes/ventas` | HU-100, HU-102 (501) |
| PATCH | `/api/v1/ventas/:id/anulacion` | HU-101 |
| GET | `/api/v1/ventas/:id` | HU-102 |
| POST | `/api/v1/pedidos/:id/venta` | HU-103 |

### 012 — Desempeño organizacional (HU-104 a HU-107)

| Método | Ruta | Historia |
|--------|------|----------|
| GET | `/api/v1/indicadores/ventas-comparativo` | HU-104 |
| GET | `/api/v1/indicadores/pareto-productos` | HU-105 |
| GET | `/api/v1/indicadores/ventas-categoria` | HU-106 |
| GET | `/api/v1/indicadores/compras-ganancias` | HU-107 |

## Decisiones pendientes (TBD)

| ID | Qué falta | Impacto |
|----|-----------|---------|
| TBD-02 | Mecanismo de notificaciones al correo | PDF, notificaciones y recordatorios no se envían por correo real |
| TBD-03 / TBD-04 | Régimen tributario e IVA aplicable | `iva` calculado con 19% fijo pendiente de definición |
| TBD-07 | Cupo máximo, intereses de mora | `tasa_interes_mora` sin lógica de cálculo |
| FR-026 | Tiempo máximo pedido pagado sin recoger; quién paga el flete | Afecta lógica de envío y anulación automática |

## Instalación y ejecución

```bash
cd backend
cp .env.example .env
# Editar .env con credenciales de MySQL
npm install
npm start
```

## Pruebas

```bash
npm test
```

Requiere Jest + Supertest (pendiente de instalar como devDependencies) y base de datos MySQL con seed ejecutado.

## Integración con módulos compañeros

Los módulos 003 (acceso), 005 (productos), 007 (compras) y 008 (clientes) son dependencias externas. Sus contratos están documentados en cada `plan.md`. No se implementan en este backend.
# Spec 001 — Roles y permisos

Base API: `/api/v1`. Todas las rutas de esta spec requieren `Authorization: Bearer <JWT>`.
El token debe contener el id de usuario numérico en el claim estándar `sub`. El usuario
debe estar activo, tener el rol `Administrador` y contar con el permiso físico
`Gestionar Roles`. La autorización consulta MySQL en cada petición para reflejar los
cambios de permisos inmediatamente.

## Endpoints

| Método y ruta | Historia | Estado de implementación |
|---|---|---|
| `POST /roles` | HU-01 | Implementado; transacción de rol, permisos e historial |
| `PUT /roles/:id` | HU-02 | Implementado; impide renombrar roles con usuarios y audita la edición |
| `GET /roles?page&limit` | HU-03 | Implementado con descripción, estado y usuario creador |
| `GET /roles?q&page&limit` | HU-04 | Busca por nombre o descripción |
| `GET /roles/:id` | HU-05 | Devuelve rol, permisos, fechas y usuario creador |
| `PATCH /roles/:id/estado` | HU-06 | Activa o inactiva un rol (`{ "estado": "inactivo" }`). `409` si es un rol base o tiene usuarios activos |
| `DELETE /roles/:id` | HU-07 | Implementado; impide eliminar roles con usuarios asociados |
| `GET /permisos?page&limit&q` | HU-08 | Devuelve permisos activos para nuevas asociaciones |
| `POST /roles/:id/permisos` | HU-08 | Implementado de forma idempotente y transaccional |
| `GET /roles/:id/permisos?page&limit` | HU-09 | Devuelve descripción y estado |
| `GET /roles/:id/permisos?q&page&limit` | HU-10 | Busca por id o nombre |
| `DELETE /roles/:id/permisos/:idPermiso` | HU-11 | Implementado; no permite retirar el último permiso |

Las respuestas siguen `{ ok, data, meta, error }`. Las validaciones de entrada
responden `422`; las peticiones sin JWT responden `401` y los usuarios no
autorizados `403`.

Las escrituras son atómicas y registran acción, actor y valores anterior/nuevo.
La autorización consulta el estado de usuario, rol y permiso en cada petición.

## Ejemplos HTTP

Crear rol:

```http
POST /api/v1/roles
Authorization: Bearer <JWT>
Content-Type: application/json

{"nombre":"Bodeguero","descripcion":"Acceso para bodega","permisos":[1]}
```

Respuesta `201` (las fechas dependen de MySQL):

```json
{
  "ok": true,
  "data": {
    "id_rol": 14,
    "nombre": "Bodeguero",
    "descripcion": "Acceso para bodega",
    "estado": "activo",
    "fecha_creacion": "2026-09-01T00:00:00.000Z",
    "fecha_actualizacion": "2026-09-01T00:00:00.000Z",
    "id_usuario_creador": 3,
    "usuario_creador": "Ana Pérez",
    "permisos": [
      {
        "id_permiso": 1,
        "nombre": "Gestionar Inventario",
        "descripcion": "Consulta y edición de inventario",
        "estado": "activo",
        "fecha_creacion": "2026-09-01T00:00:00.000Z",
        "fecha_actualizacion": null
      }
    ]
  },
  "meta": null,
  "error": null
}
```

Conflicto al eliminar un rol con usuarios (`409`):

```json
{
  "ok": false,
  "data": null,
  "meta": null,
  "error": {
    "code": "ROL_CON_USUARIOS",
    "message": "No se puede eliminar un rol con usuarios asociados",
    "details": null
  }
}
```

Estos ejemplos describen el contrato; el resultado con MySQL no se ha verificado
hasta ejecutar la migración aprobada.

## Bloqueos físicos

El `schema.sql` vigente no contiene `ROL.descripcion`, `ROL.estado`,
`ROL.id_usuario_creador`, `Permisos.descripcion`, `Permisos.estado` ni
`HistorialCambios`. La migración propuesta en
La migración legada de roles fue retirada; no se ejecuta desde
`database/migraciones/` y no se ha
aplicado y requiere aprobación del diseño de auditoría, valores iniciales y
conversión de fechas. Hasta que se apruebe y aplique, **no se ha verificado el
funcionamiento de estas rutas contra MySQL**; las consultas de la implementación
requieren ese esquema.

La HU-08 menciona rechazar la creación de un permiso con caracteres inválidos,
pero la Spec no define endpoint ni payload para crear permisos. No se inventó
esa ruta; el catálogo se consulta y se asocian permisos existentes.

La Spec 001 referencia SRS v2.0, pero la fuente disponible indicada por el proyecto
es SRS v1.0. La implementación conserva la spec como fuente funcional y registra esta
discrepancia; no incorpora contenidos de un SRS v2.0.

## Ejecución de pruebas

- `npm test`: pruebas unitarias; las pruebas MySQL se omiten.
- PowerShell: `$env:RUN_DB_INTEGRATION='1'; npm test` ejecuta además la prueba de
  integración contra una base con la migración 001 aprobada/aplicada y datos semilla.
  La integración crea y elimina un rol temporal. Al terminar, limpie la variable
  con `Remove-Item Env:RUN_DB_INTEGRATION`.
- Configure `JWT_SECRET` con al menos 32 caracteres antes de iniciar la API.

## Colección Postman

Importar [`roles-permisos.postman_collection.json`](./postman/roles-permisos.postman_collection.json).
Defina `baseUrl` y un `token` JWT de un Administrador activo.

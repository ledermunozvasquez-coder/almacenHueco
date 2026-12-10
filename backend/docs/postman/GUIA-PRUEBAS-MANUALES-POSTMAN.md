# Guía de pruebas manuales en Postman — API Almacén El Hueco

Esta guía lista **los 159 endpoints** de la API (`/api/v1`) para probarlos uno por uno en Postman. Para cada uno indica el método, la ruta, el rol que lo puede usar, el cuerpo JSON que hay que enviar y la respuesta esperada.

Las colecciones automáticas de `docs/postman/` (Newman) cubren los casos principales. Esta guía es para la prueba manual completa.

---

## 1. Preparación

### 1.1 Antes de empezar

1. MySQL debe tener aplicados, en este orden, `schema.sql`, las migraciones 001–013 y `seed.sql` (ver `backend/README.md`).
2. En `backend/`, inicia la API con `npm run dev`. Comprueba que responde con `GET http://localhost:3000/api/v1/health`.
3. En Postman, crea un **entorno** llamado `El Hueco local` con estas variables:

| Variable | Valor inicial | Para qué sirve |
|---|---|---|
| `baseUrl` | `http://localhost:3000/api/v1` | Opcional: prefijo común si prefieres escribir `{{baseUrl}}/ruta` |
| `token` | *(vacío)* | Token del Administrador |
| `tokenVendedor` | *(vacío)* | Token del Vendedor |
| `tokenCliente` | *(vacío)* | Token de un Cliente registrado |
| `idRol`, `idUsuario`, `idCategoria`, `idSubcategoria`, `idProducto`, `idProveedor`, `idCompra`, `idCliente`, `idPedido`, `idCredito`, `idAbono`, `idVenta`, `idHistorial`, `idPermiso`, `idTipoCliente`, `idImpuesto`, `idMetodoPago`, `idDevolucion`, `idDetalle`, `idMovimiento` | *(vacío)* | Ids que irás copiando de las respuestas |

### 1.2 Cómo enviar cada petición

- **URL:** cada endpoint aparece con la URL completa (`http://localhost:3000/api/v1/...`), lista para copiar en Postman. Si la API corre en otro puerto o servidor, cambia solo esa primera parte. Los `{{idX}}` dentro de la URL son las variables del entorno: reemplázalas por el id real o guárdalo en la variable.
- **Autenticación:** pestaña **Authorization** → *Bearer Token* → `{{token}}`. Para el Vendedor usa `{{tokenVendedor}}` y para el Cliente `{{tokenCliente}}`. Las rutas marcadas como **Pública** van con *No Auth*.
- **Cuerpo:** pestaña **Body** → *raw* → *JSON*. Postman agrega la cabecera `Content-Type: application/json`.
- **Variables en el JSON:** `{{idProducto}}` sin comillas funciona en Postman. El editor lo marca en rojo, pero Postman reemplaza el valor antes de enviar.
- **Guardar ids:** después de cada creación, copia el id que viene en `data` (por ejemplo `data.id_producto`) a la variable correspondiente del entorno.

### 1.3 Formato de todas las respuestas

```json
{ "ok": true,  "data": { }, "meta": null, "error": null }
{ "ok": false, "data": null, "meta": null, "error": { "code": "CODIGO", "message": "Texto", "details": [ ] } }
```

- En los listados, `meta` trae `{ "page": 1, "limit": 10, "total": 25 }`. Todos aceptan `?page=1&limit=10` (`limit` máximo 100).
- Los PDF y Excel no usan este formato: en Postman usa **Send and Download**.

| Código | Significado |
|---|---|
| 200 / 201 | Éxito / recurso creado |
| 400 | JSON mal formado o token de recuperación inválido |
| 401 | Sin token, token inválido, vencido o revocado |
| 403 | El rol o permiso no alcanza |
| 404 | El recurso no existe |
| 409 | Conflicto con una regla de negocio (duplicado, estado no válido, stock) |
| 422 | Validación fallida: `error.details` lista `{ campo, ubicacion, mensaje }` |
| 502 / 503 / 504 | Fallo del servicio externo de mapas (solo envíos) |

### 1.4 Orden recomendado

Sigue las secciones en orden: Acceso → Roles → Usuarios → Categorías → Productos → Proveedores → Compras → Clientes → Pedidos → Créditos y abonos → Ventas → Indicadores → Envíos → Tablas auxiliares → Cierre de sesión. Cada sección usa ids creados en las anteriores.

---

## 2. Salud del servicio

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/health` | Pública | 200 |

---

## 3. Acceso — Spec 003 (5 endpoints)

### 3.1 `POST http://localhost:3000/api/v1/auth/login` — Pública

Inicia sesión como Administrador:

```json
{
  "correo": "clara.benavidez12@gmail.com",
  "contrasena": "admin123"
}
```

**Esperado:** 200. Copia `data.token` a la variable `token`.

Repite con el Vendedor y guarda el token en `tokenVendedor`:

```json
{
  "correo": "vendedor@elhueco.com",
  "contrasena": "vendedor123"
}
```

**Errores para probar:**
- Contraseña incorrecta → 401 `CREDENCIALES_INVALIDAS`.
- Sin `contrasena` → 422 `VALIDACION_FALLIDA`.
- Cuerpo `{"correo": ` (JSON roto) → 400 `JSON_INVALIDO`.

### 3.2 `POST http://localhost:3000/api/v1/auth/registro` — Pública

Crea un cliente en línea. Queda activo, con rol Cliente y tipo «Al Detal».

```json
{
  "nombre": "Lucía",
  "apellido": "Gómez",
  "tipo_documento": "CC",
  "documento": "1035123456",
  "correo": "lucia.gomez@correo.test",
  "celular": "3001112233",
  "direccion": "Calle 10 # 20-30",
  "ciudad": "Medellín",
  "contrasena": "Clave.Segura1",
  "confirmar_contrasena": "Clave.Segura1",
  "autorizacion_datos": true
}
```

**Esperado:** 201. Después haz `POST http://localhost:3000/api/v1/auth/login` con ese correo y contraseña, y guarda el token en `tokenCliente`.

**Reglas:**
- `tipo_documento`: `CC`, `CE`, `NIT` o `PAS`.
- `celular`: 10 dígitos.
- Contraseña: 8 a 72 caracteres, con mayúscula, minúscula y un signo.

**Errores para probar:**
- Contraseña `"123"` → 422.
- Correo o documento ya registrado → 409.

### 3.3 `POST http://localhost:3000/api/v1/auth/recuperar` — Pública

```json
{ "correo": "lucia.gomez@correo.test" }
```

**Esperado:** 200 con un mensaje genérico. Fuera de producción, `data.token_desarrollo` trae el token para el paso siguiente.

### 3.4 `POST http://localhost:3000/api/v1/auth/restablecer` — Pública

```json
{
  "token": "PEGAR_AQUI_token_desarrollo",
  "contrasena": "Clave.Nueva2",
  "confirmar_contrasena": "Clave.Nueva2"
}
```

**Esperado:** 200. El token vale 30 minutos y solo se puede usar una vez.

**Errores para probar:**
- Token inválido o ya usado → 400 `TOKEN_RECUPERACION_INVALIDO`.
- Confirmación distinta → 422.

### 3.5 `POST http://localhost:3000/api/v1/auth/logout` — Cualquier usuario autenticado

Sin cuerpo. **Esperado:** 200. Ese token queda revocado y cualquier petición posterior con él responde 401 `TOKEN_REVOCADO`. Hazlo al final de la prueba (sección 17).

---

## 4. Roles y permisos — Spec 001 (9 endpoints)

Todas estas rutas son solo para el **Administrador**.

| # | Método | Ruta | Cuerpo | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/permisos?page=1&limit=50` | — | 200. Copia un id a `idPermiso` |
| 2 | GET | `http://localhost:3000/api/v1/roles?page=1&limit=10&q=` | — | 200 |
| 3 | POST | `http://localhost:3000/api/v1/roles` | ver abajo | 201. Guarda `data.id_rol` en `idRol` |
| 4 | GET | `http://localhost:3000/api/v1/roles/{{idRol}}` | — | 200 |
| 5 | PUT | `http://localhost:3000/api/v1/roles/{{idRol}}` | ver abajo | 200 |
| 6 | GET | `http://localhost:3000/api/v1/roles/{{idRol}}/permisos?page=1&limit=50` | — | 200 |
| 7 | POST | `http://localhost:3000/api/v1/roles/{{idRol}}/permisos` | ver abajo | 200 / 201 |
| 8 | DELETE | `http://localhost:3000/api/v1/roles/{{idRol}}/permisos/{{idPermiso}}` | — | 200 |
| 9 | DELETE | `http://localhost:3000/api/v1/roles/{{idRol}}` | — | 200. Con usuarios asignados → 409 |

**POST `http://localhost:3000/api/v1/roles`** (al menos un permiso):

```json
{
  "nombre": "Auditor",
  "descripcion": "Consulta de reportes y compras",
  "permisos": [1, 2]
}
```

**PUT `http://localhost:3000/api/v1/roles/{{idRol}}`** (solo `nombre` y/o `descripcion`):

```json
{ "descripcion": "Consulta y auditoría de reportes" }
```

**POST `http://localhost:3000/api/v1/roles/{{idRol}}/permisos`:**

```json
{ "permisos": [3] }
```

**Errores para probar:**
- `"nombre": "A"` → 422.
- `"permisos": []` → 422.
- Sin token → 401 `TOKEN_REQUERIDO`.
- Con `{{tokenVendedor}}` → 403 `ACCESO_DENEGADO`.
- `GET http://localhost:3000/api/v1/roles/999999` → 404 `ROL_NO_ENCONTRADO`.

---

## 5. Usuarios — Spec 002 (9 endpoints)

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/usuarios/me` | Cualquier usuario autenticado | 200 |
| 2 | PUT | `http://localhost:3000/api/v1/usuarios/me` | Cualquier usuario autenticado | 200 |
| 3 | GET | `http://localhost:3000/api/v1/usuarios?page=1&limit=10&rol=2&estado=activo&q=` | Administrador | 200 |
| 4 | POST | `http://localhost:3000/api/v1/usuarios` | Administrador | 201. Guarda `data.id_usuario` |
| 5 | GET | `http://localhost:3000/api/v1/usuarios/{{idUsuario}}` | Administrador | 200 |
| 6 | PUT | `http://localhost:3000/api/v1/usuarios/{{idUsuario}}` | Administrador | 200 |
| 7 | PATCH | `http://localhost:3000/api/v1/usuarios/{{idUsuario}}/estado` | Administrador | 200 |
| 8 | GET | `http://localhost:3000/api/v1/reportes/usuarios?formato=pdf` | Administrador | 200, PDF (`formato=excel` → Excel) |
| 9 | DELETE | `http://localhost:3000/api/v1/usuarios/{{idUsuario}}` | Administrador | 200 si no tiene operaciones |

**PUT `http://localhost:3000/api/v1/usuarios/me`.** Solo datos propios: no puede cambiar el rol ni el estado.

```json
{
  "celular": "3009998877",
  "direccion": "Carrera 43A # 1-50"
}
```

**POST `http://localhost:3000/api/v1/usuarios`:**

```json
{
  "nombre": "Pedro",
  "apellido": "Ruiz",
  "segundo_apellido": "Mejía",
  "tipo_documento": "CC",
  "documento": "71234567",
  "correo": "pedro.ruiz@elhueco.test",
  "celular": "3104445566",
  "direccion": "Carrera 50 # 10-20",
  "contrasena": "Vendedor.2026",
  "id_rol": 2,
  "autorizacion_datos": true
}
```

**PUT `http://localhost:3000/api/v1/usuarios/{{idUsuario}}`.** Cualquier subconjunto de los campos anteriores, además de `estado`:

```json
{
  "celular": "3105556677",
  "estado": "activo"
}
```

**PATCH `http://localhost:3000/api/v1/usuarios/{{idUsuario}}/estado`:**

```json
{ "estado": "inactivo" }
```

**Errores para probar:**
- `"celular": "12"` → 422.
- Campo no permitido (`"rol": "x"`) → 422.
- Correo o documento duplicado → 409.
- Eliminar un usuario con ventas, compras o pedidos → 409 `USUARIO_CON_OPERACIONES`.
- Eliminarse a sí mismo → 409 `AUTOELIMINACION_NO_PERMITIDA`.
- `GET http://localhost:3000/api/v1/usuarios` con `{{tokenVendedor}}` → 403.

---

## 6. Categorías — Spec 004 (9 endpoints)

Rol: **Administrador** con el permiso «Gestionar Productos».

| # | Método | Ruta | Esperado |
|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/categorias?page=1&limit=10&estado=activa&q=` | 200 |
| 2 | POST | `http://localhost:3000/api/v1/categorias` (principal) | 201. Guarda `data.id_categoria` en `idCategoria` |
| 3 | POST | `http://localhost:3000/api/v1/categorias` (subcategoría) | 201. Guarda el id en `idSubcategoria` |
| 4 | GET | `http://localhost:3000/api/v1/categorias/{{idCategoria}}` | 200 |
| 5 | PUT | `http://localhost:3000/api/v1/categorias/{{idCategoria}}` | 200 |
| 6 | PATCH | `http://localhost:3000/api/v1/categorias/{{idCategoria}}` | 200 (mismo cuerpo que PUT) |
| 7 | GET | `http://localhost:3000/api/v1/categorias/{{idCategoria}}/historial` | 200. Copia `data[0].id_historial` |
| 8 | POST | `http://localhost:3000/api/v1/categorias/{{idCategoria}}/historial/{{idHistorial}}/restauracion` | 200, sin cuerpo |
| 9 | PATCH | `http://localhost:3000/api/v1/categorias/{{idSubcategoria}}/estado` | 200 |
| 10 | DELETE | `http://localhost:3000/api/v1/categorias/{{idSubcategoria}}` | 200 si no tiene productos |

**POST `http://localhost:3000/api/v1/categorias`, categoría principal:**

```json
{
  "nombre": "Accesorios",
  "descripcion": "Gorras, correas y bolsos"
}
```

**POST `http://localhost:3000/api/v1/categorias`, subcategoría:**

```json
{
  "nombre": "Gorras",
  "descripcion": "Gorras planas y curvas",
  "id_categoria_padre": {{idCategoria}}
}
```

**PUT / PATCH `http://localhost:3000/api/v1/categorias/{{idCategoria}}`.** Solo `nombre` y/o `descripcion`; el padre no se cambia al editar.

```json
{ "descripcion": "Accesorios de moda" }
```

**PATCH `http://localhost:3000/api/v1/categorias/{{idSubcategoria}}/estado`:**

```json
{ "estado": "inactiva" }
```

**Errores para probar:**
- Nombre repetido → 409 `CATEGORIA_DUPLICADA`.
- Sin `descripcion` → 422.
- Subcategoría con `id_categoria_padre` = `{{idSubcategoria}}` → 422 `JERARQUIA_MAXIMA`.
- Padre inactivo → 409 `CATEGORIA_PADRE_INACTIVA`.
- Eliminar una categoría con productos → 409 `CATEGORIA_CON_PRODUCTOS`.
- `GET http://localhost:3000/api/v1/categorias/999999` → 404.

---

## 7. Productos e inventario — Spec 005 (13 endpoints)

Roles: las rutas de productos requieren el permiso «Gestionar Productos». Los ajustes, existencias bajas e imágenes son solo del Administrador. El catálogo es público.

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/catalogo?categoria=1&talla=M&color=negro&q=camiseta` | Pública | 200 |
| 2 | GET | `http://localhost:3000/api/v1/productos?page=1&limit=10&categoria=1&estado=activo&q=` | Gestionar Productos | 200 |
| 3 | POST | `http://localhost:3000/api/v1/productos` | Gestionar Productos | 201. Guarda `data.id_producto` |
| 4 | GET | `http://localhost:3000/api/v1/productos/{{idProducto}}` | Gestionar Productos | 200 |
| 5 | PUT | `http://localhost:3000/api/v1/productos/{{idProducto}}` | Gestionar Productos | 200 |
| 6 | POST | `http://localhost:3000/api/v1/productos/{{idProducto}}/imagenes` | Administrador | 201 |
| 7 | POST | `http://localhost:3000/api/v1/productos/{{idProducto}}/ajustes` | Administrador (Gestionar Inventario) | 201 |
| 8 | GET | `http://localhost:3000/api/v1/productos/{{idProducto}}/movimientos?page=1&limit=10&desde=2026-01-01&hasta=2026-12-31` | Gestionar Productos | 200 |
| 9 | GET | `http://localhost:3000/api/v1/productos/{{idProducto}}/comportamiento?desde=2026-01-01&hasta=2026-12-31` | Gestionar Productos | 200 (`desde` y `hasta` obligatorios) |
| 10 | GET | `http://localhost:3000/api/v1/productos/existencias-bajas` | Administrador (Gestionar Inventario) | 200 |
| 11 | GET | `http://localhost:3000/api/v1/productos/sin-ventas?meses=3` | Gestionar Productos | 200 (`meses` de 1 a 60) |
| 12 | PATCH | `http://localhost:3000/api/v1/productos/{{idProducto}}/estado` | Gestionar Productos | 200 |
| 13 | DELETE | `http://localhost:3000/api/v1/productos/{{idProducto}}` | Gestionar Productos | 200 si no tiene movimientos |

**POST `http://localhost:3000/api/v1/productos`.** Si no envías `precio_venta`, se calcula como costo × (1 + margen Al Detal), redondeado a la centena superior.

```json
{
  "codigo": "JEAN-0001",
  "referencia": "JS-30-AZ",
  "nombre": "Jean slim dama",
  "descripcion": "Jean tiro alto, tela rígida",
  "id_categoria": {{idCategoria}},
  "talla": "30",
  "color": "azul",
  "costo": 40000,
  "existencia_inicial": 12,
  "stock_minimo": 2
}
```

Campos opcionales: `"precio_venta": 75000` (no puede ser menor que el costo) y `"estado": "activo"`.

**PUT `http://localhost:3000/api/v1/productos/{{idProducto}}`.** Cualquier subconjunto de: `codigo`, `referencia`, `nombre`, `descripcion`, `id_categoria`, `talla`, `color`, `costo`, `precio_venta`, `precio_detal`, `stock_minimo`.

```json
{
  "costo": 42000,
  "stock_minimo": 3
}
```

**POST `http://localhost:3000/api/v1/productos/{{idProducto}}/imagenes`.** De 1 a 5 URL http o https por producto:

```json
{
  "imagenes": [
    "https://picsum.photos/seed/jean1/600/600",
    "https://picsum.photos/seed/jean2/600/600"
  ]
}
```

**POST `http://localhost:3000/api/v1/productos/{{idProducto}}/ajustes`.** `cantidad_fisica` es el conteo real; la API calcula la diferencia.

```json
{
  "cantidad_fisica": 10,
  "motivo": "Conteo físico mensual"
}
```

**PATCH `http://localhost:3000/api/v1/productos/{{idProducto}}/estado`:**

```json
{
  "estado": "inactivo",
  "motivo": "Fin de temporada"
}
```

**Errores para probar:**
- `"costo": -1` → 422.
- Código repetido → 409 `CODIGO_PRODUCTO_DUPLICADO`.
- `precio_venta` menor que el costo → 422 `PRECIO_MENOR_COSTO`.
- Seis imágenes → 422 `LIMITE_IMAGENES`.
- Ajuste por debajo de lo reservado → 409 `AJUSTE_MENOR_A_RESERVADO`.
- Inactivar un producto con reservas → 409 `PRODUCTO_CON_RESERVAS`.
- Eliminar un producto con ventas → 409 `PRODUCTO_CON_MOVIMIENTOS`.
- Ajuste con `cantidad_fisica` igual a la actual → 422.

---

## 8. Proveedores — Spec 006 (6 endpoints)

Roles: el Administrador y el Vendedor pueden leer. La escritura es solo del Administrador con el permiso «Gestionar Compras».

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/proveedores?page=1&limit=10&estado=activo&q=` | Administrador, Vendedor | 200 |
| 2 | POST | `http://localhost:3000/api/v1/proveedores` | Administrador | 201. Guarda `data.id_proveedor` |
| 3 | GET | `http://localhost:3000/api/v1/proveedores/{{idProveedor}}` | Administrador, Vendedor | 200 |
| 4 | PUT | `http://localhost:3000/api/v1/proveedores/{{idProveedor}}` | Administrador | 200 |
| 5 | PATCH | `http://localhost:3000/api/v1/proveedores/{{idProveedor}}/estado` | Administrador | 200 |
| 6 | DELETE | `http://localhost:3000/api/v1/proveedores/{{idProveedor}}` | Administrador | 200 si no tiene compras |

**POST `http://localhost:3000/api/v1/proveedores`:**

```json
{
  "nit": "900123456",
  "razon_social": "Telas Andinas SAS",
  "regimen": "responsable_iva",
  "ciudad": "Medellín",
  "ubicacion": "El Hueco",
  "direccion": "Calle 45 # 52-10",
  "nombre_contacto": "Marta",
  "apellido_contacto": "López",
  "tipo_documento_contacto": "CC",
  "documento_contacto": "43123456",
  "correo": "ventas@telasandinas.test",
  "telefono": "6045551234",
  "categoria_productos": "Telas y jeans"
}
```

**Reglas:**
- `regimen`: `responsable_iva` o `no_responsable_iva`.
- `tipo_documento_contacto`: `CC` o `CE`.
- `telefono`: de 5 a 10 caracteres.

**PUT `http://localhost:3000/api/v1/proveedores/{{idProveedor}}`.** Cualquier subconjunto de los campos anteriores, sin `estado`:

```json
{ "telefono": "6045559999" }
```

**PATCH `http://localhost:3000/api/v1/proveedores/{{idProveedor}}/estado`:**

```json
{ "estado": "inactivo" }
```

**Errores para probar:**
- `"correo": "x"` → 422.
- NIT repetido → 409 `NIT_DUPLICADO`.
- Cambiar el NIT de un proveedor con compras → 409 `NIT_PROVEEDOR_CON_COMPRAS`.
- Editar un proveedor inactivo → 409 `PROVEEDOR_INACTIVO`.
- Eliminar un proveedor con compras → 409 `PROVEEDOR_CON_COMPRAS`.
- `POST` con `{{tokenVendedor}}` → 403.

> Reactiva el proveedor (`"estado": "activo"`) antes de seguir con Compras.

---

## 9. Compras — Spec 007 (6 endpoints)

Roles: el Administrador y el Vendedor consultan. Registrar, anular y descargar el PDF son solo del Administrador con «Gestionar Compras».

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/compras?page=1&limit=10&estado=registrada&q=&proveedor=&desde=2026-01-01&hasta=2026-12-31` | Administrador, Vendedor | 200 |
| 2 | POST | `http://localhost:3000/api/v1/compras` | Administrador | 201. Guarda `data.id_compra` |
| 3 | GET | `http://localhost:3000/api/v1/compras/{{idCompra}}` | Administrador, Vendedor | 200 |
| 4 | GET | `http://localhost:3000/api/v1/compras/{{idCompra}}/pdf` | Administrador | 200, PDF |
| 5 | GET | `http://localhost:3000/api/v1/reportes/compras?mes=2026-12&formato=pdf` | Administrador, Vendedor | 200, PDF |
| 6 | PATCH | `http://localhost:3000/api/v1/compras/{{idCompra}}/anulacion` | Administrador | 200 |

**POST `http://localhost:3000/api/v1/compras`.** Suma existencias y actualiza el costo del producto. `fecha_compra` no puede ser futura.

```json
{
  "id_proveedor": {{idProveedor}},
  "metodo_pago": "transferencia",
  "fecha_compra": "2026-12-10",
  "productos": [
    { "id_producto": {{idProducto}}, "cantidad": 5, "costo_unitario": 40000 }
  ]
}
```

`metodo_pago` acepta `efectivo`, `transferencia` o `credito_proveedor`.

**PATCH `http://localhost:3000/api/v1/compras/{{idCompra}}/anulacion`.** Revierte la entrada de inventario.

```json
{ "motivo": "Registrada por error" }
```

**Errores para probar:**
- `"productos": []` → 422.
- `"fecha_compra": "2999-01-01"` → 422.
- El mismo producto dos veces → 422 `PRODUCTO_REPETIDO`.
- Proveedor inactivo → 409.
- Anular dos veces → 409 `COMPRA_YA_ANULADA`.
- Anular cuando las unidades ya se vendieron → 409 `STOCK_INSUFICIENTE_PARA_ANULAR`.
- `GET http://localhost:3000/api/v1/compras/999999` → 404 `COMPRA_NO_ENCONTRADA`.

---

## 10. Clientes — Spec 008 (6 endpoints)

Roles: el Administrador y el Vendedor consultan, crean y editan. Cambiar el estado y eliminar son solo del Administrador.

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/clientes?page=1&limit=10&tipo=detal&estado=activo&q=` | Administrador, Vendedor | 200 |
| 2 | POST | `http://localhost:3000/api/v1/clientes` | Administrador, Vendedor | 201. Guarda `data.id_cliente` |
| 3 | GET | `http://localhost:3000/api/v1/clientes/{{idCliente}}` | Administrador, Vendedor | 200 |
| 4 | PUT | `http://localhost:3000/api/v1/clientes/{{idCliente}}` | Administrador, Vendedor | 200 |
| 5 | PATCH | `http://localhost:3000/api/v1/clientes/{{idCliente}}/estado` | Administrador | 200 |
| 6 | DELETE | `http://localhost:3000/api/v1/clientes/{{idCliente}}` | Administrador | 200 si no tiene pedidos |

**POST `http://localhost:3000/api/v1/clientes`, cliente al detal:**

```json
{
  "tipo_cliente": "detal",
  "nombre_contacto": "Camila",
  "apellido": "Torres",
  "tipo_documento": "CC",
  "numero_documento": "1036654321",
  "correo": "camila.torres@correo.test",
  "telefono": "3157778899",
  "direccion": "Calle 30 # 65-12",
  "ciudad": "Medellín",
  "acepta_tratamiento_datos": true
}
```

**POST `http://localhost:3000/api/v1/clientes`, cliente mayorista.** Exige `nit` y `razon_social`; `id_vendedor_asignado` solo lo puede enviar el Administrador.

```json
{
  "tipo_cliente": "mayorista",
  "nit": "901555444",
  "razon_social": "Boutique La 70 SAS",
  "nombre_contacto": "Andrés",
  "apellido": "Gil",
  "tipo_documento": "NIT",
  "numero_documento": "901555444",
  "correo": "compras@boutique70.test",
  "telefono": "3201234567",
  "direccion": "Carrera 70 # 44-01",
  "ciudad": "Medellín",
  "id_vendedor_asignado": 2,
  "acepta_tratamiento_datos": true
}
```

**PUT `http://localhost:3000/api/v1/clientes/{{idCliente}}`.** En la edición, el documento se llama `documento` (no `numero_documento`).

```json
{
  "direccion": "Carrera 70 # 44-01",
  "telefono": "3159990000"
}
```

**PATCH `http://localhost:3000/api/v1/clientes/{{idCliente}}/estado`.** Si el cliente tiene pedidos pendientes, la API responde 409; repite la petición con `"confirmar_pedidos_pendientes": true`.

```json
{
  "estado": "inactivo",
  "confirmar_pedidos_pendientes": false
}
```

**Errores para probar:**
- `"acepta_tratamiento_datos": false` → 422.
- `"telefono": "123"` → 422.
- Mayorista sin razón social → 422 `MAYORISTA_SIN_RAZON_SOCIAL`.
- Documento repetido → 409 `DOCUMENTO_CLIENTE_DUPLICADO`.
- `id_vendedor_asignado` que no es un Vendedor activo → 422 `VENDEDOR_NO_VALIDO`.
- `GET http://localhost:3000/api/v1/clientes/999999` → 404.

> Deja `idCliente` activo para Pedidos, Créditos y Ventas.

---

## 11. Pedidos — Spec 009 (13 endpoints + conversión a venta)

Roles:
- Las rutas `/pedidos` son de bodega: Administrador y Vendedor. El Vendedor solo ve y opera los pedidos de sus clientes asignados.
- Las rutas `/clientes/me/...` son del rol Cliente (`{{tokenCliente}}`).

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/pedidos?page=1&limit=10&estado=pendiente&q=&cliente=&desde=2026-01-01&hasta=2026-12-31` | Administrador, Vendedor | 200 |
| 2 | POST | `http://localhost:3000/api/v1/pedidos` | Administrador, Vendedor | 201. Guarda `data.id_pedido` |
| 3 | GET | `http://localhost:3000/api/v1/pedidos/{{idPedido}}` | Administrador, Vendedor, Cliente dueño | 200 |
| 4 | POST | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/productos` | Administrador, Vendedor | 201 |
| 5 | DELETE | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/productos/{{idProducto}}` | Administrador, Vendedor | 200 |
| 6 | PATCH | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/estado` | Administrador, Vendedor | 200 |
| 7 | PATCH | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/envio` | Administrador, Vendedor | 200 (pedido confirmado o en preparación) |
| 8 | GET | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/pdf` | Administrador, Vendedor, Cliente dueño | 200, PDF |
| 9 | GET | `http://localhost:3000/api/v1/pedidos/por-vencer?horas=24` | Administrador, Vendedor | 200 (`horas` de 1 a 24) |
| 10 | GET | `http://localhost:3000/api/v1/reportes/pedidos?desde=2026-01-01&hasta=2026-12-31&formato=pdf&estado=confirmado` | Administrador | 200, PDF o Excel |
| 11 | PATCH | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/anulacion` | Administrador, Vendedor | 200 |
| 12 | POST | `http://localhost:3000/api/v1/clientes/me/pedidos` | Cliente | 201 |
| 13 | GET | `http://localhost:3000/api/v1/clientes/me/pedidos?page=1&limit=10` | Cliente | 200 |
| 14 | POST | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/venta` | Administrador, Vendedor | 201 con el pedido confirmado o en preparación (ver Ventas, sección 13) |

**POST `http://localhost:3000/api/v1/pedidos`:**

```json
{
  "id_cliente": {{idCliente}},
  "metodo_pago": "efectivo",
  "productos": [
    { "id_producto": {{idProducto}}, "cantidad": 2 }
  ],
  "observaciones": "Recoge en tienda"
}
```

`metodo_pago` acepta `efectivo`, `transferencia` o `credito`. Con `credito`, el cliente necesita un crédito habilitado y cupo suficiente.

**POST `http://localhost:3000/api/v1/pedidos/{{idPedido}}/productos`.** Solo con el pedido pendiente.

```json
{
  "id_producto": {{idProducto}},
  "cantidad": 1
}
```

**PATCH `http://localhost:3000/api/v1/pedidos/{{idPedido}}/estado`.** El flujo es `pendiente` → `confirmado` → `preparando` → `entregado`. Al confirmar, el pedido reserva las existencias por 24 horas.

```json
{ "estado": "confirmado" }
```

**PATCH `http://localhost:3000/api/v1/pedidos/{{idPedido}}/envio`.** Registra transportadora, guía y flete; el flete lo paga el cliente.

```json
{
  "transportadora": "Servientrega",
  "numero_guia": "SRV-123456789",
  "valor_flete": 15000
}
```

**PATCH `http://localhost:3000/api/v1/pedidos/{{idPedido}}/anulacion`.** `confirmar` debe ser `true`.

```json
{
  "motivo": "El cliente desistió de la compra",
  "confirmar": true
}
```

**POST `http://localhost:3000/api/v1/clientes/me/pedidos`.** Con `{{tokenCliente}}`, sin `id_cliente`:

```json
{
  "metodo_pago": "transferencia",
  "productos": [
    { "id_producto": {{idProducto}}, "cantidad": 1 }
  ],
  "observaciones": "Enviar a Envigado"
}
```

**Errores para probar:**
- `"productos": []` → 422.
- Cantidad mayor que la existencia → 409 `STOCK_INSUFICIENTE`.
- Transición inválida (por ejemplo, de `pendiente` a `entregado`) → 409 `TRANSICION_ESTADO_INVALIDA`.
- Registrar el envío de un pedido pendiente → 409 `ESTADO_PEDIDO_NO_PERMITE_ENVIO`.
- Pedido a crédito que supera el cupo → 409 `CUPO_CREDITO_INSUFICIENTE`.
- Anular sin `"confirmar": true` → 422.
- Cliente inactivo → 404.
- Vendedor operando un pedido de un cliente no asignado → 403.
- `GET http://localhost:3000/api/v1/pedidos/999999` → 404 `PEDIDO_NO_ENCONTRADO`.

> Para la sección siguiente, crea otro pedido y guárdalo en `idPedido`. Para abonar, déjalo pendiente o confirmado.

---

## 12. Créditos y abonos — Spec 010 (16 endpoints)

### 12.1 Créditos

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/creditos?page=1&limit=10&estado=habilitado&sort=fecha&order=desc&criterio=cliente&q=` | Administrador, Vendedor | 200 |
| 2 | POST | `http://localhost:3000/api/v1/creditos` | Administrador | 201. Guarda `data.id_credito` |
| 3 | GET | `http://localhost:3000/api/v1/creditos/{{idCredito}}` | Administrador, Vendedor | 200 |
| 4 | GET | `http://localhost:3000/api/v1/creditos/por-vencer?dias=30` | Administrador, Vendedor | 200 (`dias` de 1 a 30) |
| 5 | PATCH | `http://localhost:3000/api/v1/creditos/{{idCredito}}/estado` | Administrador | 200 |
| 6 | POST | `http://localhost:3000/api/v1/creditos/{{idCredito}}/recordatorio` | Administrador, Vendedor | 200, sin cuerpo |
| 7 | PATCH | `http://localhost:3000/api/v1/creditos/{{idCredito}}/anulacion` | Administrador | 200 |
| 8 | GET | `http://localhost:3000/api/v1/clientes/me/creditos?q=` | Cliente | 200 (`formato=pdf` o `formato=excel` descarga) |

**POST `http://localhost:3000/api/v1/creditos`.** Solo para clientes **mayoristas**: crea antes un cliente mayorista (sección 10) y usa su id. No se cobran intereses de mora; el cupo se fija para cada cliente.

```json
{
  "id_cliente": {{idCliente}},
  "cupo_maximo": 500000,
  "dia_pago": 15,
  "fecha_inicio": "2026-12-10",
  "cuotas": 6,
  "condiciones": "Pago mensual; documentos verificados en tienda"
}
```

**Reglas:** `dia_pago` de 1 a 28; `cuotas` de 1 a 24.

**PATCH `http://localhost:3000/api/v1/creditos/{{idCredito}}/estado`:**

```json
{ "estado": "vencido" }
```

Acepta `habilitado`, `vencido` o `finalizado`.

**PATCH `http://localhost:3000/api/v1/creditos/{{idCredito}}/anulacion`:**

```json
{
  "motivo": "Crédito creado por error",
  "confirmar": true
}
```

**Errores para probar:**
- `"cuotas": 50` → 422.
- `"dia_pago": 31` → 422.
- Cliente al detal → 409 `CLIENTE_NO_MAYORISTA`.
- El cliente ya tiene un crédito vigente → 409 `CREDITO_ACTIVO_EXISTENTE`.
- Anular un crédito ya anulado → 409 `CREDITO_YA_ANULADO`.
- `GET http://localhost:3000/api/v1/creditos/999999` → 404.

### 12.2 Abonos

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | POST | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/abonos` | Administrador, Vendedor | 201. Guarda `data.id_abono` |
| 2 | POST | `http://localhost:3000/api/v1/clientes/me/pedidos/{{idPedido}}/abonos` | Cliente dueño del pedido | 201 |
| 3 | GET | `http://localhost:3000/api/v1/abonos?page=1&limit=10&estado=pendiente&cliente=&q=&desde=2026-01-01&hasta=2026-12-31` | Administrador, Vendedor | 200 |
| 4 | GET | `http://localhost:3000/api/v1/clientes/me/abonos?page=1&limit=10&estado=pendiente` | Cliente | 200 |
| 5 | GET | `http://localhost:3000/api/v1/abonos/{{idAbono}}` | Administrador, Vendedor, Cliente dueño | 200 |
| 6 | PATCH | `http://localhost:3000/api/v1/abonos/{{idAbono}}/verificacion` | Administrador | 200 |
| 7 | GET | `http://localhost:3000/api/v1/abonos/{{idAbono}}/pdf` | Administrador, Vendedor, Cliente dueño | 200, PDF |
| 8 | PATCH | `http://localhost:3000/api/v1/abonos/{{idAbono}}/anulacion` | Administrador | 200 |

**POST `http://localhost:3000/api/v1/pedidos/{{idPedido}}/abonos`, en efectivo:**

```json
{
  "metodo_pago": "efectivo",
  "monto": 20000,
  "nota_credito": "Primer abono"
}
```

**POST, por transferencia.** `soporte_url` es obligatorio y debe ser una URL http o https.

```json
{
  "metodo_pago": "transferencia",
  "monto": 25000.50,
  "soporte_url": "https://drive.example.com/soporte-transferencia.png"
}
```

**PATCH `http://localhost:3000/api/v1/abonos/{{idAbono}}/verificacion`, aprobar:**

```json
{ "accion": "aprobar" }
```

**Rechazar** (el motivo es obligatorio):

```json
{
  "accion": "rechazar",
  "motivo": "El soporte no corresponde al pago"
}
```

**PATCH `http://localhost:3000/api/v1/abonos/{{idAbono}}/anulacion`:**

```json
{
  "motivo": "Abono duplicado",
  "confirmar": true
}
```

**Errores para probar:**
- `"metodo_pago": "bitcoin"` → 422.
- `"monto": 10.555` → 422 (máximo dos decimales).
- Transferencia sin `soporte_url` → 422.
- Monto mayor que el saldo del pedido → 409 `MONTO_EXCEDE_SALDO_PEDIDO`.
- Verificar un abono que ya fue verificado → 409 `ABONO_NO_PENDIENTE`.
- Abonar a un pedido anulado → 409 `PEDIDO_ANULADO`.
- Abonar al pedido de otro cliente con `{{tokenCliente}}` → 403 o 404.

---

## 13. Ventas — Spec 011 (10 endpoints)

Roles: Administrador y Vendedor. Anular la venta y el reporte de ventas son solo del Administrador con «Gestionar Ventas».

| # | Método | Ruta | Rol | Esperado |
|---|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/ventas?page=1&limit=10&q=&cliente=&estado=ACTIVA&desde=2026-01-01&hasta=2026-12-31` | Administrador, Vendedor | 200 |
| 2 | POST | `http://localhost:3000/api/v1/ventas` | Administrador, Vendedor | 201. Guarda `data.id_venta` |
| 3 | GET | `http://localhost:3000/api/v1/ventas/{{idVenta}}` | Administrador, Vendedor | 200 |
| 4 | PATCH | `http://localhost:3000/api/v1/ventas/{{idVenta}}/confirmacion` | Administrador, Vendedor | 200, sin cuerpo |
| 5 | POST | `http://localhost:3000/api/v1/ventas/{{idVenta}}/productos` | Administrador, Vendedor | 201 |
| 6 | DELETE | `http://localhost:3000/api/v1/ventas/{{idVenta}}/productos/{{idProducto}}` | Administrador, Vendedor | 200 |
| 7 | GET | `http://localhost:3000/api/v1/ventas/{{idVenta}}/comprobante.pdf` | Administrador, Vendedor | 200, PDF (comprobante interno, no es factura) |
| 8 | GET | `http://localhost:3000/api/v1/reportes/ventas?formato=pdf&desde=2026-01-01&hasta=2026-12-31&estado=ACTIVA&campos=codigo,cliente,total` | Administrador | 200, PDF (`formato=xlsx` → Excel) |
| 9 | POST | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/venta` | Administrador, Vendedor | 201, sin cuerpo (convierte el pedido en venta una sola vez) |
| 10 | PATCH | `http://localhost:3000/api/v1/ventas/{{idVenta}}/anulacion` | Administrador | 200 |

**POST `http://localhost:3000/api/v1/ventas`.** Venta directa; los precios incluyen IVA.

```json
{
  "id_cliente": {{idCliente}},
  "metodo_pago": "efectivo",
  "productos": [
    { "id_producto": {{idProducto}}, "cantidad": 1 }
  ]
}
```

`metodo_pago` acepta `efectivo` o `transferencia`.

**POST `http://localhost:3000/api/v1/ventas/{{idVenta}}/productos`.** Solo con la venta activa.

```json
{
  "id_producto": {{idProducto}},
  "cantidad": 1
}
```

**PATCH `http://localhost:3000/api/v1/ventas/{{idVenta}}/anulacion`.** Devuelve las unidades al inventario.

```json
{
  "motivo": "El cliente devolvió la mercancía",
  "confirmar": true
}
```

**Errores para probar:**
- `"metodo_pago": "bitcoin"` → 422.
- Anular sin `confirmar` → 422.
- Cliente inactivo → 409 `CLIENTE_INACTIVO`.
- Existencia insuficiente → 409 `STOCK_INSUFICIENTE`.
- Convertir dos veces el mismo pedido → 409 `PEDIDO_YA_FACTURADO`.
- Convertir un pedido pendiente → 409 `ESTADO_PEDIDO_NO_FACTURABLE`.
- Editar una venta anulada → 409 `VENTA_NO_ACTIVA`.
- `GET http://localhost:3000/api/v1/ventas/999999` → 404.

---

## 14. Indicadores de desempeño — Spec 012 (4 endpoints)

Rol: **Administrador** con «Gestionar Ventas». Todas son GET sin cuerpo.

| # | Ruta | Parámetros | Esperado |
|---|---|---|---|
| 1 | `http://localhost:3000/api/v1/indicadores/ventas-comparativo?periodos=2026-11,2026-12&vendedor=2` | `periodos`: 2 o más, con formato `YYYY-MM`, `YYYY-Www`, `YYYY-Qn` o `YYYY`; `vendedor` es opcional | 200 |
| 2 | `http://localhost:3000/api/v1/indicadores/pareto-productos?desde=2026-01-01&hasta=2026-12-31&vendedor=2` | `desde` y `hasta` obligatorios; `formato=pdf` es opcional | 200 (PDF con `formato=pdf`) |
| 3 | `http://localhost:3000/api/v1/indicadores/ventas-categoria?desde=2026-01-01&hasta=2026-12-31` | `desde` y `hasta` obligatorios | 200 |
| 4 | `http://localhost:3000/api/v1/indicadores/compras-ganancias?mes=2026-12` | `mes` con formato `YYYY-MM` | 200; las compras anuladas no cuentan |

**Errores para probar:**
- `periodos=2026-11` (un solo periodo) → 422 `PERIODOS_INVALIDOS`.
- `desde` posterior a `hasta` → 422.
- `mes=2026-13` → 422.
- Con `{{tokenVendedor}}` → 403.

---

## 15. Envíos — API externa, Spec 013 (4 endpoints)

Roles: Administrador y Vendedor. Usa Nominatim (sin clave) y OpenRouteService si existe `OPENROUTESERVICE_API_KEY`. Sin esa clave, la distancia se estima en línea recta y la respuesta trae `proveedor_ruta: "haversine"` y un `aviso`.

| # | Método | Ruta | Esperado |
|---|---|---|---|
| 1 | GET | `http://localhost:3000/api/v1/envio/geocodificar?direccion=Carrera 52 45-10, Medellín` | 200 (o 502/503/504 si falla el servicio externo) |
| 2 | GET | `http://localhost:3000/api/v1/envio/cotizar?origen=El Hueco, Medellín&destino=Envigado, Antioquia` | 200: distancia, tiempo, flete y `desde_cache` |
| 3 | GET | `http://localhost:3000/api/v1/envio/cotizaciones?page=1&limit=10` | 200 |
| 4 | POST | `http://localhost:3000/api/v1/pedidos/{{idPedido}}/cotizacion` | 201: cotiza y asocia la cotización al pedido |

**POST `http://localhost:3000/api/v1/pedidos/{{idPedido}}/cotizacion`:**

```json
{
  "origen": "Carrera 52 # 45-10, Medellín",
  "destino": "Calle 30 Sur # 43A-50, Envigado"
}
```

**Pruebas a realizar:**
- Repite la misma cotización: la segunda respuesta debe traer `desde_cache: true`.
- `direccion=` vacía → 422.
- Cotizar sin `destino` → 422.
- Sin token → 401.
- Desconecta internet y cotiza → 503 o 504 con su código.

---

## 16. Tablas auxiliares (48 endpoints)

Todas son solo para el **Administrador**. Cada tabla tiene el mismo patrón: listar, ver, crear, actualizar y eliminar (algunas también cambian estado). Los listados aceptan `?page=1&limit=10`.

### 16.1 Tipos de cliente — `/tipo-clientes`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/tipo-clientes?page=1&limit=10&q=&estado=activa` | — |
| GET | `http://localhost:3000/api/v1/tipo-clientes/{{idTipoCliente}}` | — |
| POST | `http://localhost:3000/api/v1/tipo-clientes` | `{ "nombre": "Distribuidor", "descripcion": "Compras de alto volumen", "porcentaje": 15 }` |
| PUT | `http://localhost:3000/api/v1/tipo-clientes/{{idTipoCliente}}` | `{ "porcentaje": 18 }` |
| PATCH | `http://localhost:3000/api/v1/tipo-clientes/{{idTipoCliente}}/estado` | `{ "estado": "inactiva" }` (`activa` / `inactiva`) |
| DELETE | `http://localhost:3000/api/v1/tipo-clientes/{{idTipoCliente}}` | — |

`porcentaje` es el margen sobre el costo (0–100). Al crear, guarda `data.id_tipo_cliente`.

### 16.2 Impuestos — `/impuestos`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/impuestos?page=1&limit=10&q=&estado=activo` | — |
| GET | `http://localhost:3000/api/v1/impuestos/{{idImpuesto}}` | — |
| POST | `http://localhost:3000/api/v1/impuestos` | `{ "nombre": "IVA 19", "porcentaje": 19, "descripcion": "IVA general" }` |
| PUT | `http://localhost:3000/api/v1/impuestos/{{idImpuesto}}` | `{ "descripcion": "IVA tarifa general" }` |
| PATCH | `http://localhost:3000/api/v1/impuestos/{{idImpuesto}}/estado` | `{ "estado": "inactivo" }` (`activo` / `inactivo`) |
| DELETE | `http://localhost:3000/api/v1/impuestos/{{idImpuesto}}` | — |

### 16.3 Métodos de pago — `/metodos-pago`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/metodos-pago?page=1&limit=10&q=` | — |
| GET | `http://localhost:3000/api/v1/metodos-pago/{{idMetodoPago}}` | — |
| POST | `http://localhost:3000/api/v1/metodos-pago` | `{ "nombre": "nequi", "descripcion": "Pago por billetera digital" }` |
| PUT | `http://localhost:3000/api/v1/metodos-pago/{{idMetodoPago}}` | `{ "descripcion": "Billetera Nequi" }` |
| DELETE | `http://localhost:3000/api/v1/metodos-pago/{{idMetodoPago}}` | — |

### 16.4 Detalle de compras — `/detalle-compras`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/detalle-compras?page=1&limit=10&id_compra={{idCompra}}&id_producto={{idProducto}}` | — |
| GET | `http://localhost:3000/api/v1/detalle-compras/{{idDetalle}}` | — |
| POST | `http://localhost:3000/api/v1/detalle-compras` | ver abajo |
| PUT | `http://localhost:3000/api/v1/detalle-compras/{{idDetalle}}` | `{ "cantidad": 3, "precio_unitario": 40000, "precio_total": 120000 }` |
| DELETE | `http://localhost:3000/api/v1/detalle-compras/{{idDetalle}}` | — |

```json
{
  "id_compra": {{idCompra}},
  "id_producto": {{idProducto}},
  "cantidad": 2,
  "precio_unitario": 40000,
  "precio_total": 80000,
  "fecha_compra": "2026-12-10"
}
```

### 16.5 Detalle de pedidos — `/detalle-pedidos`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/detalle-pedidos?page=1&limit=10&id_pedido={{idPedido}}&id_producto={{idProducto}}` | — |
| GET | `http://localhost:3000/api/v1/detalle-pedidos/{{idDetalle}}` | — |
| POST | `http://localhost:3000/api/v1/detalle-pedidos` | ver abajo |
| PUT | `http://localhost:3000/api/v1/detalle-pedidos/{{idDetalle}}` | `{ "cantidad": 2, "precio_unitario": 60000, "precio_total": 120000 }` |
| DELETE | `http://localhost:3000/api/v1/detalle-pedidos/{{idDetalle}}` | — |

```json
{
  "id_pedido": {{idPedido}},
  "id_producto": {{idProducto}},
  "cantidad": 1,
  "precio_unitario": 60000,
  "precio_total": 60000
}
```

### 16.6 Detalle de ventas — `/detalle-ventas`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/detalle-ventas?page=1&limit=10&id_venta={{idVenta}}&id_producto={{idProducto}}` | — |
| GET | `http://localhost:3000/api/v1/detalle-ventas/{{idDetalle}}` | — |
| POST | `http://localhost:3000/api/v1/detalle-ventas` | ver abajo |
| PUT | `http://localhost:3000/api/v1/detalle-ventas/{{idDetalle}}` | `{ "cantidad": 2, "precio_unitario": 60000, "precio_total": 120000 }` |
| DELETE | `http://localhost:3000/api/v1/detalle-ventas/{{idDetalle}}` | — |

```json
{
  "id_venta": {{idVenta}},
  "id_producto": {{idProducto}},
  "cantidad": 1,
  "precio_unitario": 60000,
  "precio_total": 60000
}
```

### 16.7 Devoluciones — `/devoluciones`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/devoluciones?page=1&limit=10&id_venta={{idVenta}}&id_cliente={{idCliente}}&estado=activo` | — |
| GET | `http://localhost:3000/api/v1/devoluciones/{{idDevolucion}}` | — |
| POST | `http://localhost:3000/api/v1/devoluciones` | ver abajo |
| PUT | `http://localhost:3000/api/v1/devoluciones/{{idDevolucion}}` | `{ "motivo": "Talla incorrecta, cambio aprobado" }` |
| PATCH | `http://localhost:3000/api/v1/devoluciones/{{idDevolucion}}/estado` | `{ "estado": "inactivo" }` |
| DELETE | `http://localhost:3000/api/v1/devoluciones/{{idDevolucion}}` | — |

```json
{
  "id_venta": {{idVenta}},
  "id_cliente": {{idCliente}},
  "fecha": "2026-12-10",
  "motivo": "Talla incorrecta"
}
```

### 16.8 Detalle de devoluciones — `/detalle-devoluciones`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/detalle-devoluciones?page=1&limit=10&id_devolucion={{idDevolucion}}&id_producto={{idProducto}}` | — |
| GET | `http://localhost:3000/api/v1/detalle-devoluciones/{{idDetalle}}` | — |
| POST | `http://localhost:3000/api/v1/detalle-devoluciones` | ver abajo |
| PUT | `http://localhost:3000/api/v1/detalle-devoluciones/{{idDetalle}}` | `{ "cantidad": 1, "precio_unitario": 60000, "precio_total": 60000 }` |
| DELETE | `http://localhost:3000/api/v1/detalle-devoluciones/{{idDetalle}}` | — |

```json
{
  "id_devolucion": {{idDevolucion}},
  "id_producto": {{idProducto}},
  "cantidad": 1,
  "precio_unitario": 60000,
  "precio_total": 60000
}
```

### 16.9 Movimientos de inventario — `/movimientos-inventario`

| Método | Ruta | Cuerpo |
|---|---|---|
| GET | `http://localhost:3000/api/v1/movimientos-inventario?page=1&limit=10&id_inventario=1&id_usuario=1&tipo_movimiento=ENTRADA` | — |
| GET | `http://localhost:3000/api/v1/movimientos-inventario/{{idMovimiento}}` | — |
| POST | `http://localhost:3000/api/v1/movimientos-inventario` | ver abajo |
| PUT | `http://localhost:3000/api/v1/movimientos-inventario/{{idMovimiento}}` | `{ "motivo": "Corrección de nota" }` (solo el motivo) |
| DELETE | `http://localhost:3000/api/v1/movimientos-inventario/{{idMovimiento}}` | — |

`tipo_movimiento` acepta `ENTRADA`, `SALIDA` o `REINGRESO`.

```json
{
  "tipo_movimiento": "ENTRADA",
  "cantidad": 3,
  "motivo": "Reingreso por devolución",
  "id_inventario": 1
}
```

**Errores para probar en las tablas auxiliares:**
- Campo no permitido → 422.
- `porcentaje` 150 → 422.
- `tipo_movimiento` `"OTRO"` → 422.
- Id inexistente → 404.
- Con `{{tokenVendedor}}` → 403.

---

## 17. Cierre de sesión

1. `POST http://localhost:3000/api/v1/auth/logout` con `{{token}}` → 200.
2. `GET http://localhost:3000/api/v1/usuarios/me` con el mismo token → 401 `TOKEN_REVOCADO`.

---

## 18. Resumen de cobertura

| Sección | Endpoints |
|---|---|
| Salud | 1 |
| Acceso (003) | 5 |
| Roles y permisos (001) | 9 |
| Usuarios (002) | 9 |
| Categorías (004) | 9 |
| Productos (005) | 13 |
| Proveedores (006) | 6 |
| Compras (007) | 6 |
| Clientes (008) | 6 |
| Pedidos (009) | 13 |
| Créditos y abonos (010) | 16 |
| Ventas (011, incluye `POST http://localhost:3000/api/v1/pedidos/:id/venta`) | 10 |
| Indicadores (012) | 4 |
| Envíos (013) | 4 |
| Tablas auxiliares | 48 |
| **Total** | **159** |

El listado de rutas se tomó del router de Express registrado (`src/routes/index.js`) y los cuerpos de los validadores de `src/middlewares/*.validator.js`. Si se agrega una ruta, actualiza esta guía.

# Checklist de pruebas de UI por pantalla

Estados posibles:
- **✔ verificado**: se ejecutó con la prueba de humo (`docs/herramientas/prueba-humo-ui.js`, Chrome headless, API real **sin MySQL**). Hay captura en `docs/capturas/`.
- **☐ pendiente BD**: requiere la base MySQL con datos. Hay que ejecutarlo a mano con el backend conectado y guardar la captura con el nombre indicado.

Entorno de la prueba de humo:
- Escritorio a 1366×900 y móvil a 390×844.
- Sin MySQL, la API responde 500 `ERROR_INTERNO` en toda consulta de datos. Por eso los casos de éxito con datos quedan como «pendiente BD».
- Resultado de la última ejecución: **30/30 escenarios sin errores de JavaScript y sin JWT en el DOM**.

## Transversales (todas las vistas)

| Caso | Pasos | Resultado esperado | Estado | Captura |
|------|-------|--------------------|--------|---------|
| Ruta protegida sin sesión | Abrir `usuarios.html` sin iniciar sesión | Redirige a `login.html?motivo=requiere-sesion&volver=…` y muestra «Inicie sesión para continuar» | ✔ verificado | `sin-sesion-redirige.png` |
| Rol sin acceso (403 en el cliente) | Vendedor abre `usuarios.html` | Bloque «403 · Su rol no tiene acceso a esta vista»; el menú oculta Usuarios, Roles, Categorías y Desempeño | ✔ verificado | `usuarios-403-vendedor.png` |
| Token inválido o vencido (401) | Sesión con un token firmado con otra clave → abrir `ventas.html` | La API responde 401; se borra la sesión y se redirige a `login.html?motivo=sesion-expirada` con su alerta | ✔ verificado | `token-invalido-401.png` |
| 403 de la API | Vendedor sin el permiso «Gestionar Productos» abre Productos | Alerta «No tiene permisos para realizar esta acción (ACCESO_DENEGADO)» | ☐ pendiente BD | `productos-403-api.png` |
| Error del servidor | Cualquier listado con la API sin BD | Bloque de error de la tabla con «Error interno del servidor (código 500 · ERROR_INTERNO)» | ✔ verificado | `productos.png`, `ventas.png`… |
| API caída | Detener el backend y enviar el login | «No fue posible conectar con el servidor…» | ✔ verificado (primera ejecución, antes de que la API escuchara) | — |
| JWT no visible | Revisar el HTML y la consola | El HTML no contiene `eyJ…`; no hay `console.*` | ✔ verificado | — |
| Cerrar sesión | Menú de usuario → Cerrar sesión | `POST /auth/logout`, se limpia `sessionStorage` y se va a `login.html?motivo=sesion-cerrada` | ☐ pendiente BD | `logout.png` |
| Responsive | Ancho 390 px | El menú lateral se oculta (botón ☰), los filtros se apilan y las tablas se desplazan horizontalmente | ✔ verificado | `productos-movil.png`, `catalogo-movil.png`, `login-movil.png` |

## Por pantalla

| Spec | Pantalla | Caso de éxito | Estado | Caso de error | Estado | Capturas |
|------|----------|---------------|--------|---------------|--------|----------|
| 003 | Login | Credenciales válidas → redirige al inicio del rol (Admin → Desempeño, Vendedor → Ventas, Cliente → Catálogo) | ☐ pendiente BD | Error del servidor o credenciales inválidas → alerta con código (401 `CREDENCIALES_INVALIDAS`, 429 `CUENTA_BLOQUEADA`, 500) | ✔ (500) | `acceso-login.png`, `acceso-login-error-servidor.png` |
| 003 | Registro | Datos completos → `login.html?motivo=registro-exitoso` | ☐ pendiente BD | Contraseñas distintas → «Las contraseñas no coinciden»; correo repetido → 409 `CORREO_DUPLICADO` | ✔ (local) | `acceso-registro.png`, `acceso-registro-validacion.png` |
| 003 | Recuperar | Correo → mensaje genérico; fuera de producción, enlace de restablecimiento | ☐ pendiente BD | Correo inválido → error del campo | ☐ | `acceso-recuperar.png` |
| 003 | Restablecer | Token + contraseña → `login.html?motivo=contrasena-restablecida` | ☐ pendiente BD | Token vencido → 400 `TOKEN_RECUPERACION_INVALIDO` | ☐ | `acceso-restablecer.png` |
| 001 | Roles | Crear rol con permisos, editar, cambiar permisos, eliminar | ☐ pendiente BD | Sin permisos marcados → validación local; nombre repetido → 409 | ☐ | `roles.png` |
| 002 | Usuarios | Listar, filtrar por rol y estado, crear, editar, activar o inactivar, reporte PDF | ☐ pendiente BD | Autoeliminación → 409 `AUTOELIMINACION_NO_PERMITIDA`; correo duplicado → 409 | ☐ | `usuarios.png` |
| 002 | Mi perfil | Ver y actualizar datos; la contraseña es opcional | ☐ pendiente BD | Celular inválido → error del campo (422) | ☐ | `perfil.png` |
| 004 | Categorías | Crear subcategoría, editar, historial y restaurar | ☐ pendiente BD | Tercer nivel → 422 `JERARQUIA_MAXIMA`; padre inactivo → 409 | ☐ | `categorias.png` |
| 005 | Productos | Crear (precio calculado), editar, ajustar, imágenes, movimientos, alertas | ☐ pendiente BD | Código duplicado → 409; 6.ª imagen → 422 `LIMITE_IMAGENES`; inactivar con reservas → 409 | ☐ | `productos.png`, `productos-movil.png` |
| 005 | Catálogo | Tarjetas con precio, talla, color e insignia «Agotado» | ☐ pendiente BD | Error de la API → bloque de error | ✔ | `catalogo-publico.png`, `catalogo-movil.png` |
| 006 | Proveedores | Crear, editar, activar o inactivar | ☐ pendiente BD | Campos inválidos → **422 de la API pintado por campo** | ✔ | `proveedores.png`, `proveedores-formulario-api-422.png` |
| 007 | Compras | Registrar con líneas, ver detalle, PDF, anular | ☐ pendiente BD | Producto repetido → validación local; proveedor inactivo → 409 | ☐ | `compras.png` |
| 008 | Clientes | Crear mayorista y detal, editar, asignar vendedor | ☐ pendiente BD | Mayorista sin NIT ni razón social → validación local | ✔ | `clientes.png`, `clientes-formulario-validacion.png` |
| 009 | Pedidos | Crear (bodega y cliente), estado, envío, convertir en venta, PDF, anular | ☐ pendiente BD | Sin existencias → 409; anular sin motivo → validación del diálogo | ☐ | `pedidos.png`, `pedidos-cliente.png` |
| 010 | Créditos y abonos | Crear crédito, registrar abono, aprobar o rechazar, PDF | ☐ pendiente BD | Transferencia sin soporte → validación local; abono mayor que el saldo → 422 | ☐ | `creditos.png` |
| 011 | Ventas | Crear con líneas, confirmar, comprobante, anular | ☐ pendiente BD | Cantidad mayor que la disponible → 409 | ☐ | `ventas.png` |
| 012 | Desempeño | KPI del mes, comparativo, Pareto y ventas por categoría con barras | ☐ pendiente BD | Periodos repetidos → 422 `PERIODOS_INVALIDOS` | ☐ | `desempeno.png` |
| 013 | Envíos | Cotizar origen y destino (distancia, tiempo, flete), registrar en el pedido | ☐ pendiente BD + API externa | Origen corto → **422 de la API**; 502, 503 y 504 del servicio de mapas → mensaje específico | ✔ (422) | `envios.png`, `envios-validacion.png` |

## Cómo completar los pendientes

1. Aplique las migraciones (incluida la `012`) y arranque el backend con MySQL.
2. Sirva el frontend (`npx serve -l 5500 .`) y declare `CORS_ORIGIN=http://localhost:5500` en el backend.
3. Recorra cada fila «☐» con los usuarios de la colección Postman (administrador y vendedor) y guarde la captura en `docs/capturas/` con el nombre indicado.
4. Cambie el estado a ✔ e indique la fecha.

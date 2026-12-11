# Checklist de pruebas de UI por pantalla

## Entorno y resultado

- Fecha de ejecución: 2026-12-10.
- Chrome headless contra la API real y MariaDB 10.4 (`schema.sql` + `seed.sql`). Para probar el portal del cliente se enlazó a mano el usuario `ana.garcia@email.com` con su registro de `Clientes`, porque los datos semilla no lo hacen.
- Frontend servido en `http://localhost:5500`; API en `http://localhost:3000/api/v1`.
- Escritorio a 1366×900 y móvil a 390×844.
- **Recorrido funcional: 123/123 pasos sin errores de JavaScript ni respuestas inesperadas de la API.**
- **Casos de error: 18/18 muestran el mensaje al usuario.**

Todas las capturas están en `docs/capturas/`.

## Transversales

| Caso | Pasos | Resultado esperado | Estado | Captura |
|------|-------|--------------------|--------|---------|
| Ruta protegida sin sesión | Abrir `usuarios.html` sin iniciar sesión | Redirige a `login.html?motivo=requiere-sesion` | ✔ | `sin-sesion-redirige.png` |
| Rol sin acceso | Vendedor abre `usuarios.html` | Bloque «403 · Su rol no tiene acceso a esta vista» | ✔ | `usuarios-403-vendedor.png` |
| Token inválido o vencido (401) | Alterar el token y abrir `ventas.html` | Se borra la sesión y redirige a `login.html?motivo=sesion-expirada` | ✔ | `token-invalido-401.png` |
| Cerrar sesión | Menú de usuario → Cerrar sesión | `POST /auth/logout`, `sessionStorage` vacío, vuelve al login | ✔ | — |
| Menú por rol | Iniciar sesión como Cliente | Solo se ven las secciones y enlaces permitidos | ✔ | `pedidos-cliente.png` |
| Responsive | Recorrer 14 vistas a 390 px | Sin desbordamiento horizontal; las tablas se desplazan dentro de su contenedor | ✔ | `movil-pedidos.png`, `movil-productos.png`, `movil-creditos.png`, `movil-detalle.png`, `login-movil.png` |

## Por pantalla

| Spec | Pantalla | Caso de éxito (✔) | Caso de error (✔) y mensaje | Capturas |
|------|----------|-------------------|------------------------------|----------|
| 003 | Login | Entra cada rol y llega a su inicio | Contraseña errónea → `CREDENCIALES_INVALIDAS` | `acceso-login.png`, `error-login.png` |
| 003 | Registro | Cuenta creada → `motivo=registro-exitoso` | Correo repetido → `CORREO_DUPLICADO` | `acceso-registro.png`, `error-registro.png` |
| 003 | Recuperar y restablecer | Se pide el enlace, se cambia la contraseña y se inicia sesión con ella | Correo inválido; token inválido → `TOKEN_RECUPERACION_INVALIDO` | `acceso-recuperar.png`, `error-recuperar.png`, `acceso-restablecer.png`, `error-restablecer.png` |
| 001 | Roles | Crear, ver detalle, buscar y retirar permisos, editar, eliminar | Nombre repetido → `ROL_DUPLICADO` | `roles.png`, `error-roles.png` |
| 002 | Usuarios | Crear, ver detalle, editar, cambiar estado, reporte PDF y Excel, eliminar | Correo repetido → `USUARIO_DUPLICADO` | `usuarios.png`, `error-usuarios.png` |
| 002 | Mi perfil | Ver y guardar datos | Celular inválido → validación del campo | `perfil.png`, `error-perfil.png` |
| 004 | Categorías | Crear, editar, ver detalle con sus productos, historial, restaurar, cambiar estado | Nombre repetido → `CATEGORIA_DUPLICADA` | `categorias.png`, `error-categorias.png` |
| 005 | Productos | Crear, ver detalle (imágenes y ventas por semana), editar, ajustar, imágenes, movimientos, inactivar | Código repetido → `CODIGO_PRODUCTO_DUPLICADO` | `productos.png`, `productos-detalle.png`, `error-productos.png` |
| 005 | Catálogo | Productos reales con precio y disponibilidad | — | `catalogo-publico.png` |
| 006 | Proveedores | Crear, ver detalle con últimas compras, editar, cambiar estado | Datos incompletos → validación por campo | `proveedores.png`, `error-proveedores.png` |
| 007 | Compras | Registrar, ver detalle, PDF, reporte mensual, anular | Formulario vacío → validación por campo | `compras.png`, `error-compras.png` |
| 008 | Clientes | Crear mayorista, ver detalle con créditos y pedidos, editar, cambiar estado | Mayorista sin NIT → `VALIDACION_LOCAL` | `clientes.png`, `error-clientes.png` |
| 009 | Pedidos | Crear (bodega y cliente), agregar y quitar productos, estado, envío, convertir en venta, PDF, informe PDF y Excel, anular | Sin existencias → `STOCK_INSUFICIENTE` | `pedidos.png`, `pedidos-detalle.png`, `pedidos-cliente.png`, `error-pedidos.png` |
| 010 | Créditos y abonos | Crear crédito (solo mayoristas), estado de cuenta, cartera por vencer, cambiar estado, anular; abono: registrar, ver, aprobar, PDF, anular | Datos inválidos → validación por campo | `creditos.png`, `creditos-detalle.png`, `error-creditos.png` |
| 011 | Ventas | Crear, ver detalle, confirmar, comprobante, anular, exportar PDF y Excel | Sin existencias → `STOCK_INSUFICIENTE`; total fuera de rango → `TOTAL_EXCEDE_LIMITE` | `ventas.png`, `error-ventas-stock.png`, `error-ventas.png` |
| 012 | Desempeño | Indicadores del mes con datos reales | Periodos repetidos → `PERIODOS_INVALIDOS` | `desempeno.png`, `error-desempeno.png` |
| 013 | Envíos | Cotización con la API externa y registro en el pedido | Direcciones cortas → 422 de la API por campo | `envios.png`, `error-envios.png` |

## Cómo repetir las pruebas a mano

1. Instalación nueva de la base: `schema.sql` y después `seed.sql`. Para el rol Cliente, enlace su usuario: `UPDATE Clientes SET Usuario_id = (SELECT id FROM Usuario WHERE correo = 'ana.garcia@email.com') WHERE documento = '3344556677';`
2. En `backend/.env` declare `CORS_ORIGIN=http://localhost:5500` y arranque con `npm start`.
3. Desde `FRONTEND/`: `npx serve -l 5500 .`
4. Recorra cada fila con los tres roles. Usuarios de prueba (solo datos semilla locales):

| Rol | Correo | Contraseña |
|-----|--------|------------|
| Administrador | `clara.benavidez12@gmail.com` | `admin123` |
| Vendedor | `vendedor@elhueco.com` | `vendedor123` |
| Cliente | `ana.garcia@email.com` | `cliente123` |

`docs/herramientas/prueba-humo-ui.js` es una comprobación rápida adicional que no necesita base de datos.

## Limitaciones conocidas

- El backend permite activar o inactivar roles (`PATCH /roles/:id/estado`), pero la pantalla de roles todavía no ofrece ese botón.
- Las notificaciones por correo y la anulación automática de pedidos vencidos no están implementadas en el backend.

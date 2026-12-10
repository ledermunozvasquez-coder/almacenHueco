/*
 * Genera la colección Postman oficial (una carpeta por spec, casos de éxito y de error,
 * con scripts de prueba) y una colección por spec en docs/postman/.
 * Uso: node scripts/generar-postman.js
 * Ejecución automatizada: npm run test:api (Newman).
 */
const fs = require('node:fs');
const path = require('node:path');

const SALIDA = path.join(__dirname, '..', 'docs', 'postman');
const HOY = '2026-12-09';

/**
 * Cada caso: [nombre, método, ruta, opciones]
 * opciones: { body, auth: 'admin'|'vendedor'|'ninguna'|'invalida', esperado: number|number[],
 *             codigo: 'ERROR_CODE', guardar: { variable: 'campo' }, pdf: true, script: '...' }
 */
const SPECS = [
  {
    carpeta: '003 - Gestión de acceso',
    archivo: 'acceso',
    casos: [
      ['Éxito - Login administrador', 'POST', '/auth/login', {
        auth: 'ninguna',
        body: { correo: '{{correoAdmin}}', contrasena: '{{claveAdmin}}' },
        esperado: 200,
        script: "pm.collectionVariables.set('token', pm.response.json().data.token);",
      }],
      ['Éxito - Login vendedor', 'POST', '/auth/login', {
        auth: 'ninguna',
        body: { correo: '{{correoVendedor}}', contrasena: '{{claveVendedor}}' },
        esperado: 200,
        script: "pm.collectionVariables.set('tokenVendedor', pm.response.json().data.token);",
      }],
      ['Éxito - Registro de cliente en línea', 'POST', '/auth/registro', {
        auth: 'ninguna',
        body: {
          nombre: 'Lucía', apellido: 'Gómez', tipo_documento: 'CC', documento: '{{$timestamp}}',
          correo: 'lucia{{$timestamp}}@correo.test', celular: '3001112233', direccion: 'Calle 10 # 20-30',
          ciudad: 'Medellín', contrasena: 'Clave.Segura1', confirmar_contrasena: 'Clave.Segura1', autorizacion_datos: true,
        },
        esperado: 201,
      }],
      ['Éxito - Solicitar recuperación de contraseña', 'POST', '/auth/recuperar', {
        auth: 'ninguna', body: { correo: '{{correoVendedor}}' }, esperado: 200,
      }],
      ['Error 422 - Login sin contraseña', 'POST', '/auth/login', {
        auth: 'ninguna', body: { correo: '{{correoAdmin}}' }, esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 401 - Credenciales incorrectas', 'POST', '/auth/login', {
        auth: 'ninguna', body: { correo: '{{correoAdmin}}', contrasena: 'Incorrecta!1' }, esperado: 401, codigo: 'CREDENCIALES_INVALIDAS',
      }],
      ['Error 422 - Registro con contraseña débil', 'POST', '/auth/registro', {
        auth: 'ninguna',
        body: {
          nombre: 'Lucía', apellido: 'Gómez', tipo_documento: 'CC', documento: '55555', correo: 'debil@correo.test',
          celular: '3001112233', direccion: 'Calle 1', ciudad: 'Medellín', contrasena: '123', confirmar_contrasena: '123', autorizacion_datos: true,
        },
        esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 400 - Restablecer con token inválido', 'POST', '/auth/restablecer', {
        auth: 'ninguna', body: { token: 'token-inexistente', contrasena: 'Clave.Nueva1', confirmar_contrasena: 'Clave.Nueva1' },
        esperado: 400, codigo: 'TOKEN_RECUPERACION_INVALIDO',
      }],
      ['Error 400 - JSON malformado', 'POST', '/auth/login', {
        auth: 'ninguna', raw: '{"correo": ', esperado: 400, codigo: 'JSON_INVALIDO',
      }],
    ],
  },
  {
    carpeta: '001 - Roles y permisos',
    archivo: 'roles-permisos',
    casos: [
      ['Éxito - Listar roles', 'GET', '/roles?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Listar permisos', 'GET', '/permisos?page=1&limit=20', { esperado: 200 }],
      ['Éxito - Crear rol', 'POST', '/roles', {
        body: { nombre: 'Auditor {{$randomInt}}', descripcion: 'Consulta de reportes', permisos: [1] },
        esperado: 201, guardar: { idRolNuevo: 'id_rol' },
      }],
      ['Éxito - Detalle del rol creado', 'GET', '/roles/{{idRolNuevo}}', { esperado: 200 }],
      ['Éxito - Editar rol', 'PUT', '/roles/{{idRolNuevo}}', { body: { descripcion: 'Consulta y auditoría' }, esperado: 200 }],
      ['Éxito - Inactivar rol sin usuarios', 'PATCH', '/roles/{{idRolNuevo}}/estado', { body: { estado: 'inactivo' }, esperado: 200 }],
      ['Éxito - Activar rol', 'PATCH', '/roles/{{idRolNuevo}}/estado', { body: { estado: 'activo' }, esperado: 200 }],
      ['Error 409 - Inactivar un rol base', 'PATCH', '/roles/1/estado', { body: { estado: 'inactivo' }, esperado: 409, codigo: 'ROL_BASE' }],
      ['Error 422 - Estado de rol inválido', 'PATCH', '/roles/{{idRolNuevo}}/estado', { body: { estado: 'borrado' }, esperado: 422, codigo: 'VALIDACION_FALLIDA' }],
      ['Error 422 - Crear rol con nombre corto', 'POST', '/roles', {
        body: { nombre: 'A', descripcion: 'x', permisos: [] }, esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 401 - Sin token', 'GET', '/roles', { auth: 'ninguna', esperado: 401, codigo: 'TOKEN_REQUERIDO' }],
      ['Error 401 - Token inválido', 'GET', '/roles', { auth: 'invalida', esperado: 401, codigo: 'TOKEN_INVALIDO' }],
      ['Error 403 - Vendedor sin permiso', 'GET', '/roles', { auth: 'vendedor', esperado: 403, codigo: 'ACCESO_DENEGADO' }],
      ['Error 404 - Rol inexistente', 'GET', '/roles/999999', { esperado: 404, codigo: 'ROL_NO_ENCONTRADO' }],
      ['Éxito - Eliminar rol creado', 'DELETE', '/roles/{{idRolNuevo}}', { esperado: 200 }],
    ],
  },
  {
    carpeta: '002 - Gestión de usuarios',
    archivo: 'usuarios',
    casos: [
      ['Éxito - Mi perfil', 'GET', '/usuarios/me', { esperado: 200 }],
      ['Éxito - Listar usuarios', 'GET', '/usuarios?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Crear usuario vendedor', 'POST', '/usuarios', {
        body: {
          nombre: 'Pedro', apellido: 'Ruiz', tipo_documento: 'CC', documento: '7{{$timestamp}}',
          correo: 'pedro{{$timestamp}}@elhueco.test', celular: '3104445566', direccion: 'Carrera 50 # 10-20',
          contrasena: 'Vendedor.2026', id_rol: 2, autorizacion_datos: true,
        },
        esperado: 201, guardar: { idUsuarioNuevo: 'id_usuario' },
      }],
      ['Éxito - Detalle del usuario', 'GET', '/usuarios/{{idUsuarioNuevo}}', { esperado: 200 }],
      ['Éxito - Inactivar usuario', 'PATCH', '/usuarios/{{idUsuarioNuevo}}/estado', { body: { estado: 'inactivo' }, esperado: 200 }],
      ['Error 422 - Celular inválido', 'POST', '/usuarios', {
        body: { nombre: 'X', apellido: 'Y', tipo_documento: 'CC', documento: '123', correo: 'malo', celular: '12', direccion: 'C', contrasena: 'x', id_rol: 0 },
        esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 404 - Usuario inexistente', 'GET', '/usuarios/999999', { esperado: 404, codigo: 'USUARIO_NO_ENCONTRADO' }],
      ['Error 403 - Vendedor no administra usuarios', 'GET', '/usuarios', { auth: 'vendedor', esperado: 403 }],
      ['Éxito - Eliminar usuario sin operaciones', 'DELETE', '/usuarios/{{idUsuarioNuevo}}', { esperado: 200 }],
    ],
  },
  {
    carpeta: '004 - Categorías',
    archivo: 'categorias',
    casos: [
      ['Éxito - Listar categorías', 'GET', '/categorias?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Crear categoría', 'POST', '/categorias', {
        body: { nombre: 'Accesorios {{$randomInt}}', descripcion: 'Gorras, correas y bolsos' },
        esperado: 201, guardar: { idCategoriaNueva: 'id_categoria' },
      }],
      ['Éxito - Crear subcategoría', 'POST', '/categorias', {
        body: { nombre: 'Gorras {{$randomInt}}', descripcion: 'Gorras planas', id_categoria_padre: '{{idCategoriaNueva}}' },
        esperado: 201, guardar: { idSubcategoria: 'id_categoria' },
      }],
      ['Éxito - Editar categoría', 'PUT', '/categorias/{{idCategoriaNueva}}', { body: { descripcion: 'Accesorios de moda' }, esperado: 200 }],
      ['Éxito - Historial de la categoría', 'GET', '/categorias/{{idCategoriaNueva}}/historial', {
        esperado: 200,
        script: "const h = pm.response.json().data; if (h.length) pm.collectionVariables.set('idHistorial', h[0].id_historial);",
      }],
      ['Éxito - Restaurar versión anterior', 'POST', '/categorias/{{idCategoriaNueva}}/historial/{{idHistorial}}/restauracion', { esperado: 200 }],
      ['Error 409 - Nombre duplicado', 'POST', '/categorias', {
        body: { nombre: 'Camisetas', descripcion: 'Duplicada' }, esperado: 409, codigo: 'CATEGORIA_DUPLICADA',
      }],
      ['Error 422 - Descripción vacía', 'POST', '/categorias', { body: { nombre: 'Sin desc' }, esperado: 422, codigo: 'VALIDACION_FALLIDA' }],
      ['Error 422 - Subcategoría de segundo nivel', 'POST', '/categorias', {
        body: { nombre: 'Nivel 3 {{$randomInt}}', descripcion: 'No permitido', id_categoria_padre: '{{idSubcategoria}}' },
        esperado: 422, codigo: 'JERARQUIA_MAXIMA',
      }],
      ['Error 409 - Eliminar categoría con productos', 'DELETE', '/categorias/1', { esperado: 409, codigo: 'CATEGORIA_CON_PRODUCTOS' }],
      ['Error 404 - Categoría inexistente', 'GET', '/categorias/999999', { esperado: 404, codigo: 'CATEGORIA_NO_ENCONTRADA' }],
    ],
  },
  {
    carpeta: '005 - Productos',
    archivo: 'productos',
    casos: [
      ['Éxito - Catálogo público con filtros', 'GET', '/catalogo?q=camiseta', { auth: 'ninguna', esperado: 200 }],
      ['Éxito - Listar productos', 'GET', '/productos?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Crear producto', 'POST', '/productos', {
        body: {
          codigo: 'PRD-{{$timestamp}}', nombre: 'Jean slim dama', descripcion: 'Jean tiro alto',
          id_categoria: 2, talla: '30', color: 'azul', costo: 40000, existencia_inicial: 12, stock_minimo: 2,
        },
        esperado: 201, guardar: { idProductoNuevo: 'id_producto' },
      }],
      ['Éxito - Detalle del producto', 'GET', '/productos/{{idProductoNuevo}}', { esperado: 200 }],
      ['Éxito - Editar costo (recalcula precio)', 'PUT', '/productos/{{idProductoNuevo}}', { body: { costo: 42000 }, esperado: 200 }],
      ['Éxito - Agregar imagen', 'POST', '/productos/{{idProductoNuevo}}/imagenes', {
        body: { imagenes: ['https://picsum.photos/seed/jean/600/600'] }, esperado: 201,
      }],
      ['Éxito - Ajuste de existencias', 'POST', '/productos/{{idProductoNuevo}}/ajustes', {
        body: { cantidad_fisica: 10, motivo: 'Conteo físico mensual' }, esperado: 201,
      }],
      ['Éxito - Existencias bajas', 'GET', '/productos/existencias-bajas', { esperado: 200 }],
      ['Error 422 - Costo negativo', 'POST', '/productos', {
        body: { codigo: 'X1', nombre: 'Jean', id_categoria: 2, talla: '30', color: 'azul', costo: -1, existencia_inicial: 1, stock_minimo: 0 },
        esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 409 - Eliminar producto con ventas', 'DELETE', '/productos/1', { esperado: 409, codigo: 'PRODUCTO_CON_MOVIMIENTOS' }],
      ['Error 404 - Producto inexistente', 'GET', '/productos/999999', { esperado: 404, codigo: 'PRODUCTO_NO_ENCONTRADO' }],
      ['Éxito - Inactivar producto', 'PATCH', '/productos/{{idProductoNuevo}}/estado', {
        body: { estado: 'inactivo', motivo: 'Fin de temporada' }, esperado: 200,
      }],
    ],
  },
  {
    carpeta: '006 - Proveedores',
    archivo: 'proveedores',
    casos: [
      ['Éxito - Listar proveedores activos', 'GET', '/proveedores?estado=activo', { esperado: 200 }],
      ['Éxito - Crear proveedor', 'POST', '/proveedores', {
        body: {
          nit: '9{{$timestamp}}', razon_social: 'Telas Andinas SAS', regimen: 'responsable_iva', ciudad: 'Medellín',
          ubicacion: 'El Hueco', direccion: 'Calle 45 # 52-10', nombre_contacto: 'Marta', apellido_contacto: 'López',
          tipo_documento_contacto: 'CC', documento_contacto: '43123456', correo: 'ventas@telasandinas.test', telefono: '6045551234',
        },
        esperado: 201, guardar: { idProveedorNuevo: 'id_proveedor' },
      }],
      ['Éxito - Detalle del proveedor', 'GET', '/proveedores/{{idProveedorNuevo}}', { esperado: 200 }],
      ['Éxito - Editar teléfono', 'PUT', '/proveedores/{{idProveedorNuevo}}', { body: { telefono: '6045559999' }, esperado: 200 }],
      ['Error 422 - Correo inválido', 'POST', '/proveedores', {
        body: { nit: '1', correo: 'x' }, esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 409 - NIT duplicado', 'POST', '/proveedores', {
        body: {
          nit: '812345678', razon_social: 'Duplicado', regimen: 'responsable_iva', ciudad: 'Medellín', ubicacion: 'Centro',
          direccion: 'Calle 1', nombre_contacto: 'Ana', apellido_contacto: 'Ruiz', tipo_documento_contacto: 'CC',
          documento_contacto: '12345678', correo: 'dup@test.test', telefono: '6041234567',
        },
        esperado: 409, codigo: 'NIT_DUPLICADO',
      }],
      ['Error 409 - Eliminar proveedor con compras', 'DELETE', '/proveedores/1', { esperado: 409, codigo: 'PROVEEDOR_CON_COMPRAS' }],
      ['Error 404 - Proveedor inexistente', 'GET', '/proveedores/999999', { esperado: 404, codigo: 'PROVEEDOR_NO_ENCONTRADO' }],
    ],
  },
  {
    carpeta: '007 - Compras',
    archivo: 'compras',
    casos: [
      ['Éxito - Listar compras', 'GET', '/compras?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Registrar compra', 'POST', '/compras', {
        body: { id_proveedor: 1, metodo_pago: 'transferencia', fecha_compra: HOY, productos: [{ id_producto: 2, cantidad: 5, costo_unitario: 20000 }] },
        esperado: 201, guardar: { idCompraNueva: 'id_compra' },
      }],
      ['Éxito - Detalle de la compra', 'GET', '/compras/{{idCompraNueva}}', { esperado: 200 }],
      ['Éxito - PDF de la compra', 'GET', '/compras/{{idCompraNueva}}/pdf', { esperado: 200, pdf: true }],
      ['Éxito - Anular compra', 'PATCH', '/compras/{{idCompraNueva}}/anulacion', { body: { motivo: 'Registrada por error' }, esperado: 200 }],
      ['Error 409 - Anular compra ya anulada', 'PATCH', '/compras/{{idCompraNueva}}/anulacion', {
        body: { motivo: 'Segundo intento' }, esperado: 409, codigo: 'COMPRA_YA_ANULADA',
      }],
      ['Error 422 - Compra sin productos', 'POST', '/compras', {
        body: { id_proveedor: 1, metodo_pago: 'efectivo', fecha_compra: HOY, productos: [] }, esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 422 - Fecha futura', 'POST', '/compras', {
        body: { id_proveedor: 1, metodo_pago: 'efectivo', fecha_compra: '2999-01-01', productos: [{ id_producto: 1, cantidad: 1, costo_unitario: 10 }] },
        esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 404 - Compra inexistente', 'GET', '/compras/999999', { esperado: 404, codigo: 'COMPRA_NO_ENCONTRADA' }],
    ],
  },
  {
    carpeta: '008 - Clientes',
    archivo: 'clientes',
    casos: [
      ['Éxito - Listar clientes', 'GET', '/clientes?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Crear cliente', 'POST', '/clientes', {
        body: {
          tipo_cliente: 'detal', nombre_contacto: 'Camila', apellido: 'Torres', tipo_documento: 'CC',
          numero_documento: '1{{$timestamp}}', correo: 'camila@correo.test', telefono: '3157778899',
          direccion: 'Calle 30 # 65-12', ciudad: 'Medellín', acepta_tratamiento_datos: true,
        },
        esperado: 201, guardar: { idClienteNuevo: 'id_cliente' },
      }],
      ['Éxito - Detalle del cliente', 'GET', '/clientes/{{idClienteNuevo}}', { esperado: 200 }],
      ['Éxito - Editar dirección', 'PUT', '/clientes/{{idClienteNuevo}}', { body: { direccion: 'Carrera 70 # 44-01' }, esperado: 200 }],
      ['Error 422 - Sin autorización de datos', 'POST', '/clientes', {
        body: {
          tipo_cliente: 'detal', nombre_contacto: 'Camila', apellido: 'Torres', tipo_documento: 'CC', numero_documento: '444555',
          telefono: '3157778899', direccion: 'Calle 1', ciudad: 'Medellín', acepta_tratamiento_datos: false,
        },
        esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 409 - Documento duplicado', 'POST', '/clientes', {
        body: {
          tipo_cliente: 'detal', nombre_contacto: 'Ever', apellido: 'Julio', tipo_documento: 'CC', numero_documento: '1001234567',
          telefono: '3154445566', direccion: 'Calle 1', ciudad: 'Medellín', acepta_tratamiento_datos: true,
        },
        esperado: 409, codigo: 'DOCUMENTO_CLIENTE_DUPLICADO',
      }],
      ['Error 404 - Cliente inexistente', 'GET', '/clientes/999999', { esperado: 404, codigo: 'CLIENTE_NO_ENCONTRADO' }],
    ],
  },
  {
    carpeta: '009 - Pedidos',
    archivo: 'pedidos',
    casos: [
      ['Éxito - Listar pedidos', 'GET', '/pedidos?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Crear pedido', 'POST', '/pedidos', {
        body: { id_cliente: 2, metodo_pago: 'efectivo', productos: [{ id_producto: 2, cantidad: 1 }], observaciones: 'Recoge en tienda' },
        esperado: 201, guardar: { idPedidoNuevo: 'id_pedido' },
      }],
      ['Éxito - Detalle del pedido', 'GET', '/pedidos/{{idPedidoNuevo}}', { esperado: 200 }],
      ['Éxito - Confirmar pedido', 'PATCH', '/pedidos/{{idPedidoNuevo}}/estado', { body: { estado: 'confirmado' }, esperado: 200 }],
      ['Éxito - Pedidos por vencer', 'GET', '/pedidos/por-vencer?horas=24', { esperado: 200 }],
      ['Error 422 - Pedido sin productos', 'POST', '/pedidos', {
        body: { id_cliente: 2, metodo_pago: 'efectivo', productos: [] }, esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 409 - Cantidad mayor al stock', 'POST', '/pedidos', {
        body: { id_cliente: 2, metodo_pago: 'efectivo', productos: [{ id_producto: 2, cantidad: 999999 }] }, esperado: [409, 422],
      }],
      ['Error 404 - Pedido inexistente', 'GET', '/pedidos/999999', { esperado: 404, codigo: 'PEDIDO_NO_ENCONTRADO' }],
    ],
  },
  {
    carpeta: '010 - Créditos y abonos',
    archivo: 'creditos-abonos',
    casos: [
      ['Éxito - Listar créditos', 'GET', '/creditos?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Crear cliente mayorista para el crédito', 'POST', '/clientes', {
        body: {
          tipo_cliente: 'mayorista', nit: '8{{$timestamp}}', razon_social: 'Distribuciones La 45 SAS',
          nombre_contacto: 'Julián', apellido: 'Mesa', tipo_documento: 'NIT', numero_documento: '8{{$timestamp}}',
          correo: 'compras{{$timestamp}}@la45.test', telefono: '3126667788', direccion: 'Calle 45 # 50-20',
          ciudad: 'Medellín', acepta_tratamiento_datos: true,
        },
        esperado: 201, guardar: { idClienteMayorista: 'id_cliente' },
      }],
      ['Éxito - Otorgar crédito', 'POST', '/creditos', {
        body: { id_cliente: '{{idClienteMayorista}}', cupo_maximo: 500000, dia_pago: 15, fecha_inicio: HOY, cuotas: 6, condiciones: 'Pago mensual' },
        esperado: 201, guardar: { idCreditoNuevo: 'id_credito' },
      }],
      ['Éxito - Detalle del crédito otorgado', 'GET', '/creditos/{{idCreditoNuevo}}', { esperado: 200 }],
      ['Error 409 - Cliente ya tiene un crédito', 'POST', '/creditos', {
        body: { id_cliente: '{{idClienteMayorista}}', cupo_maximo: 500000, dia_pago: 15, fecha_inicio: HOY, cuotas: 6, condiciones: 'Pago mensual' },
        esperado: 409, codigo: 'CREDITO_ACTIVO_EXISTENTE',
      }],
      ['Error 409 - Crédito a cliente no mayorista', 'POST', '/creditos', {
        body: { id_cliente: 3, cupo_maximo: 500000, dia_pago: 15, fecha_inicio: HOY, cuotas: 6, condiciones: 'Pago mensual' },
        esperado: 409, codigo: 'CLIENTE_NO_MAYORISTA',
      }],
      ['Éxito - Detalle de crédito', 'GET', '/creditos/1', { esperado: 200 }],
      ['Éxito - Listar abonos', 'GET', '/abonos?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Créditos por vencer', 'GET', '/creditos/por-vencer?dias=30', { esperado: 200 }],
      ['Éxito - Registrar recordatorio de pago', 'POST', '/creditos/1/recordatorio', { esperado: 201 }],
      ['Error 404 - Recordatorio de crédito inexistente', 'POST', '/creditos/999999/recordatorio', { esperado: 404 }],
      ['Error 422 - Cuotas fuera de rango', 'POST', '/creditos', {
        body: { id_cliente: 3, cupo_maximo: 500000, dia_pago: 15, fecha_inicio: HOY, cuotas: 50, condiciones: 'x' },
        esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 422 - Abono sin método válido', 'POST', '/pedidos/1/abonos', {
        body: { metodo_pago: 'bitcoin', monto: 1000 }, esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 404 - Crédito inexistente', 'GET', '/creditos/999999', { esperado: 404 }],
    ],
  },
  {
    carpeta: '011 - Ventas',
    archivo: 'ventas',
    casos: [
      ['Éxito - Listar ventas', 'GET', '/ventas?page=1&limit=10', { esperado: 200 }],
      ['Éxito - Registrar venta', 'POST', '/ventas', {
        body: { id_cliente: 2, metodo_pago: 'efectivo', productos: [{ id_producto: 2, cantidad: 1 }] },
        esperado: 201, guardar: { idVentaNueva: 'id_venta' },
      }],
      ['Éxito - Detalle de la venta', 'GET', '/ventas/{{idVentaNueva}}', { esperado: 200 }],
      ['Éxito - Comprobante PDF', 'GET', '/ventas/{{idVentaNueva}}/comprobante.pdf', { esperado: 200, pdf: true }],
      ['Error 422 - Método de pago inválido', 'POST', '/ventas', {
        body: { id_cliente: 2, metodo_pago: 'bitcoin', productos: [{ id_producto: 2, cantidad: 1 }] }, esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 422 - Anular sin confirmar', 'PATCH', '/ventas/{{idVentaNueva}}/anulacion', {
        body: { motivo: 'Cliente desistió' }, esperado: 422, codigo: 'VALIDACION_FALLIDA',
      }],
      ['Error 404 - Venta inexistente', 'GET', '/ventas/999999', { esperado: 404 }],
    ],
  },
  {
    carpeta: '012 - Desempeño (indicadores)',
    archivo: 'indicadores',
    casos: [
      ['Éxito - Comparativo de ventas', 'GET', '/indicadores/ventas-comparativo?periodos=2026-09,2026-10', { esperado: 200 }],
      ['Éxito - Comparativo por vendedor', 'GET', '/indicadores/ventas-comparativo?periodos=2026-09,2026-10&vendedor=2', { esperado: 200 }],
      ['Éxito - Pareto de productos', 'GET', '/indicadores/pareto-productos?desde=2026-09-01&hasta=2026-12-31', { esperado: 200 }],
      ['Éxito - Ventas por categoría', 'GET', '/indicadores/ventas-categoria?desde=2026-09-01&hasta=2026-12-31', { esperado: 200 }],
      ['Éxito - Compras y ganancias', 'GET', '/indicadores/compras-ganancias?mes=2026-09', { esperado: 200 }],
      ['Error 422 - Un solo periodo', 'GET', '/indicadores/ventas-comparativo?periodos=2026-09', { esperado: 422 }],
      ['Error 422 - Rango invertido', 'GET', '/indicadores/pareto-productos?desde=2026-12-01&hasta=2026-01-01', { esperado: 422 }],
      ['Error 403 - Vendedor sin acceso', 'GET', '/indicadores/compras-ganancias?mes=2026-09', { auth: 'vendedor', esperado: 403 }],
    ],
  },
  {
    carpeta: '013 - Integración de envío (API externa)',
    archivo: 'envio',
    casos: [
      ['Éxito - Geocodificar dirección (Nominatim)', 'GET', '/envio/geocodificar?direccion=Carrera 52 45-10, Medellín', {
        esperado: [200, 502, 503, 504],
      }],
      ['Éxito - Cotizar envío (en vivo o caché)', 'GET', '/envio/cotizar?origen=El Hueco, Medellín&destino=Envigado, Antioquia', {
        esperado: [200, 502, 503, 504],
      }],
      ['Éxito - Historial de cotizaciones', 'GET', '/envio/cotizaciones?page=1&limit=10', { esperado: 200 }],
      ['Error 422 - Dirección vacía', 'GET', '/envio/geocodificar?direccion=', { esperado: 422, codigo: 'VALIDACION_FALLIDA' }],
      ['Error 422 - Cotizar sin destino', 'GET', '/envio/cotizar?origen=Medellín', { esperado: 422, codigo: 'VALIDACION_FALLIDA' }],
      ['Error 401 - Sin token', 'GET', '/envio/cotizaciones', { auth: 'ninguna', esperado: 401, codigo: 'TOKEN_REQUERIDO' }],
    ],
  },
  {
    carpeta: '999 - Cierre de sesión',
    archivo: null,
    casos: [
      ['Éxito - Logout administrador', 'POST', '/auth/logout', { esperado: 200 }],
      ['Error 401 - Token revocado tras logout', 'GET', '/usuarios/me', { esperado: 401, codigo: 'TOKEN_REVOCADO' }],
    ],
  },
];

function scriptPrueba(opciones) {
  const esperados = Array.isArray(opciones.esperado) ? opciones.esperado : [opciones.esperado];
  const lineas = [
    `pm.test('Código HTTP esperado (${esperados.join(' o ')})', function () {`,
    `  pm.expect(${JSON.stringify(esperados)}).to.include(pm.response.code);`,
    '});',
  ];
  if (opciones.pdf) {
    lineas.push(
      "pm.test('Devuelve un PDF', function () {",
      "  pm.expect(pm.response.headers.get('Content-Type')).to.include('application/pdf');",
      '});'
    );
  } else {
    lineas.push(
      "pm.test('Sobre {ok, data, meta, error}', function () {",
      '  const json = pm.response.json();',
      "  pm.expect(json).to.have.all.keys('ok', 'data', 'meta', 'error');",
      '  pm.expect(json.ok).to.eql(pm.response.code < 400);',
      '  if (!json.ok) { pm.expect(json.error).to.have.property(\'code\'); pm.expect(json.data).to.eql(null); }',
      '});'
    );
  }
  if (opciones.codigo) {
    lineas.push(
      `pm.test('Código de error ${opciones.codigo}', function () {`,
      `  pm.expect(pm.response.json().error.code).to.eql('${opciones.codigo}');`,
      '});'
    );
  }
  for (const [variable, campo] of Object.entries(opciones.guardar || {})) {
    lineas.push(
      'if (pm.response.code < 300) {',
      '  const d = pm.response.json().data || {};',
      `  const valor = d['${campo}'] ?? Object.entries(d).find(([k]) => k.startsWith('id_'))?.[1];`,
      `  if (valor !== undefined) pm.collectionVariables.set('${variable}', valor);`,
      '}'
    );
  }
  if (opciones.script) lineas.push(opciones.script);
  return lineas;
}

function crearItem([nombre, metodo, ruta, opciones = {}]) {
  const [rutaSinQuery, query = ''] = ruta.split('?');
  const request = {
    method: metodo,
    header: [],
    url: {
      raw: `{{baseUrl}}${ruta}`,
      host: ['{{baseUrl}}'],
      path: rutaSinQuery.split('/').filter(Boolean),
      ...(query ? {
        query: query.split('&').map((par) => {
          const [key, ...resto] = par.split('=');
          return { key, value: resto.join('=') };
        }),
      } : {}),
    },
  };
  const auth = opciones.auth || 'admin';
  if (auth === 'ninguna') request.auth = { type: 'noauth' };
  if (auth === 'vendedor') request.auth = { type: 'bearer', bearer: [{ key: 'token', value: '{{tokenVendedor}}', type: 'string' }] };
  if (auth === 'invalida') request.auth = { type: 'bearer', bearer: [{ key: 'token', value: 'token.invalido.firma', type: 'string' }] };
  if (opciones.body !== undefined || opciones.raw !== undefined) {
    request.header.push({ key: 'Content-Type', value: 'application/json' });
    request.body = {
      mode: 'raw',
      raw: opciones.raw ?? JSON.stringify(opciones.body, null, 2)
        .replace(/"\{\{(id[A-Za-z]+)\}\}"/g, '{{$1}}'),
    };
  }
  return {
    name: nombre,
    event: [{ listen: 'test', script: { type: 'text/javascript', exec: scriptPrueba(opciones) } }],
    request,
  };
}

const VARIABLES = [
  ['baseUrl', 'http://localhost:3000/api/v1'],
  ['correoAdmin', 'clara.benavidez12@gmail.com'],
  ['claveAdmin', 'admin123'],
  ['correoVendedor', 'vendedor@elhueco.com'],
  ['claveVendedor', 'vendedor123'],
  ['token', ''],
  ['tokenVendedor', ''],
  ['idHistorial', '1'],
  // Valores por defecto: los scripts de prueba los reemplazan con los ids creados.
  ...['idRolNuevo', 'idUsuarioNuevo', 'idCategoriaNueva', 'idSubcategoria', 'idProductoNuevo',
    'idProveedorNuevo', 'idCompraNueva', 'idClienteNuevo', 'idPedidoNuevo', 'idVentaNueva', 'idCreditoNuevo', 'idClienteMayorista']
    .map((clave) => [clave, '999999']),
].map(([key, value]) => ({ key, value, type: 'string' }));

function coleccion(nombre, carpetas, descripcion) {
  return {
    info: {
      name: nombre,
      description: descripcion,
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
    },
    auth: { type: 'bearer', bearer: [{ key: 'token', value: '{{token}}', type: 'string' }] },
    variable: VARIABLES,
    item: carpetas,
  };
}

const carpetas = SPECS.map((spec) => ({
  name: spec.carpeta,
  description: `Casos de éxito y de error de la spec ${spec.carpeta}.`,
  item: spec.casos.map(crearItem),
}));

const descripcion = [
  'Colección oficial: una carpeta por spec de spec-kit, con casos de éxito y de error.',
  'Cada petición valida el código HTTP, el sobre {ok, data, meta, error} y el código de error.',
  'Ejecutar en orden (Newman): npm run test:api. Requiere una base creada con schema.sql y seed.sql, en ese orden.',
  'Generada por scripts/generar-postman.js; no editar a mano.',
].join('\n');

fs.mkdirSync(SALIDA, { recursive: true });
const principal = `${JSON.stringify(coleccion('Almacén El Hueco - API REST (por spec)', carpetas, descripcion), null, 2)}\n`;
fs.writeFileSync(path.join(SALIDA, 'Almacen_El_Hueco_API.postman_collection.json'), principal);
// Copia en la raíz del backend para quien importe desde allí.
fs.writeFileSync(path.join(__dirname, '..', 'Almacen_El_Hueco_API.postman_collection.json'), principal);

const login = carpetas[0].item.slice(0, 2);
for (const [indice, spec] of SPECS.entries()) {
  if (!spec.archivo) continue;
  const items = indice === 0 ? [carpetas[0]] : [{ name: 'Preparación (login)', item: login }, carpetas[indice]];
  fs.writeFileSync(
    path.join(SALIDA, `${spec.archivo}.postman_collection.json`),
    `${JSON.stringify(coleccion(`Almacén El Hueco - ${spec.carpeta}`, items, descripcion), null, 2)}\n`
  );
}

fs.writeFileSync(
  path.join(SALIDA, 'local.postman_environment.json'),
  `${JSON.stringify({
    name: 'Almacén El Hueco - local',
    values: [{ key: 'baseUrl', value: 'http://localhost:3000/api/v1', enabled: true }],
  }, null, 2)}\n`
);

const total = carpetas.reduce((suma, carpeta) => suma + carpeta.item.length, 0);
console.log(`Colección generada: ${carpetas.length} carpetas, ${total} peticiones.`);

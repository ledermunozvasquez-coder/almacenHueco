/**
 * Controlador de Productos e Inventario — Spec 005
 * Formato {ok, data, meta, error}. No contiene SQL ni reglas de negocio.
 */

const {
  crearProductoService,
  listarProductosService,
  buscarProductosService,
  obtenerProductoService,
  editarProductoService,
  cambiarEstadoProductoService,
  productosSinVentasService,
  existenciasBajasService,
  eliminarProductoService,
  ajustarExistenciaService,
  listarMovimientosService,
  comportamientoProductoService,
  catalogoService,
  precioMayorista,
  precioDetal,
} = require('./productos.service');

const { success, created, error } = require('../../utils/response');
const { registrarImagenesProducto } = require('./imagenes.service');

function obtenerIncluirCosto(req) {
  return req.query.costo === 'true' || req.query.costo === '1';
}

async function crearProductoController(req, res, next) {
  try {
    const resultado = await crearProductoService(req.body, req.usuario && req.usuario.id);
    return created(res, resultado, null, 201);
  } catch (err) {
    next(err);
  }
}

async function subirImagenesProductoController(req, res, next) {
  try {
    const imagenes = await registrarImagenesProducto(
      parseInt(req.params.id, 10),
      req.files
    );
    return created(res, imagenes, null, 201);
  } catch (err) {
    next(err);
  }
}

async function listarProductosController(req, res, next) {
  try {
    const filtros = {
      page: req.query.page,
      limit: req.query.limit,
      categoria: req.query.categoria,
      estado: req.query.estado,
      q: req.query.q,
    };
    const resultado = await listarProductosService(filtros, obtenerIncluirCosto(req));
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function buscarProductosController(req, res, next) {
  try {
    const filtros = {
      page: req.query.page,
      limit: req.query.limit,
      categoria: req.query.categoria,
      estado: req.query.estado,
      q: req.query.q,
    };
    const resultado = await buscarProductosService(filtros, obtenerIncluirCosto(req));
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function obtenerProductoController(req, res, next) {
  try {
    const producto = await obtenerProductoService(
      parseInt(req.params.id, 10),
      obtenerIncluirCosto(req)
    );
    return success(res, producto);
  } catch (err) {
    next(err);
  }
}

async function editarProductoController(req, res, next) {
  try {
    const resultado = await editarProductoService(
      parseInt(req.params.id, 10),
      req.body,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function cambiarEstadoProductoController(req, res, next) {
  try {
    const resultado = await cambiarEstadoProductoService(
      parseInt(req.params.id, 10),
      req.body.estado,
      req.body.motivo,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function eliminarProductoController(req, res, next) {
  try {
    const resultado = await eliminarProductoService(
      parseInt(req.params.id, 10),
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function productosSinVentasController(req, res, next) {
  try {
    const meses = parseInt(req.query.meses, 10) || 6;
    const data = await productosSinVentasService(meses);
    return success(res, data);
  } catch (err) {
    next(err);
  }
}

async function existenciasBajasController(req, res, next) {
  try {
    const data = await existenciasBajasService();
    return success(res, data);
  } catch (err) {
    next(err);
  }
}

async function ajustarExistenciaController(req, res, next) {
  try {
    const resultado = await ajustarExistenciaService(
      parseInt(req.params.id, 10),
      req.body.cantidad,
      req.body.motivo,
      req.usuario && req.usuario.id
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

async function listarMovimientosController(req, res, next) {
  try {
    const resultado = await listarMovimientosService(parseInt(req.params.id, 10), {
      page: req.query.page,
      limit: req.query.limit,
    });
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

async function comportamientoProductoController(req, res, next) {
  try {
    const data = await comportamientoProductoService(parseInt(req.params.id, 10), {
      desde: req.query.desde,
      hasta: req.query.hasta,
    });
    return success(res, data);
  } catch (err) {
    next(err);
  }
}

async function catalogoController(req, res, next) {
  try {
    const filtros = {
      categoria: req.query.categoria,
      talla: req.query.talla,
      color: req.query.color,
      q: req.query.q,
      page: req.query.page,
      limit: req.query.limit,
    };
    const resultado = await catalogoService(filtros, 'detal');
    return success(res, resultado.data, resultado.meta);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  crearProductoController,
  subirImagenesProductoController,
  listarProductosController,
  buscarProductosController,
  obtenerProductoController,
  editarProductoController,
  cambiarEstadoProductoController,
  eliminarProductoController,
  productosSinVentasController,
  existenciasBajasController,
  ajustarExistenciaController,
  listarMovimientosController,
  comportamientoProductoController,
  catalogoController,
};

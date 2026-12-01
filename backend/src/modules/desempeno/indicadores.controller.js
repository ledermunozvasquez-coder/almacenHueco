/**
 * Controlador de Indicadores de Desempeño
 * Recepción de solicitudes y respuestas con formato {ok, data, meta, error}.
 */

const {
  obtenerVentasComparativoService,
  obtenerParetoProductosService,
  obtenerVentasPorCategoriaService,
  obtenerComprasGananciasService
} = require('./indicadores.service');

const { success, error } = require('../../utils/response');

/**
 * GET /api/v1/indicadores/ventas-comparativo — HU-104
 */
async function ventasComparativoController(req, res, next) {
  try {
    const { periodos, vendedor } = req.query;
    const rol = req.usuario.rol;
    const idVendedor = vendedor === undefined ? null : vendedor;

    const resultado = await obtenerVentasComparativoService(periodos, idVendedor, rol);
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/indicadores/pareto-productos — HU-105
 */
async function paretoProductosController(req, res, next) {
  try {
    const { desde, hasta, vendedor, formato } = req.query;
    const rol = req.usuario.rol;
    const idVendedor = vendedor === undefined ? null : vendedor;

    const resultado = await obtenerParetoProductosService(
      desde, hasta, idVendedor, formato, rol
    );
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/indicadores/ventas-categoria — HU-106
 */
async function ventasCategoriaController(req, res, next) {
  try {
    const { desde, hasta } = req.query;
    const rol = req.usuario.rol;

    const resultado = await obtenerVentasPorCategoriaService(desde, hasta, rol);
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/v1/indicadores/compras-ganancias — HU-107
 */
async function comprasGananciasController(req, res, next) {
  try {
    const { mes } = req.query;
    const rol = req.usuario.rol;

    const resultado = await obtenerComprasGananciasService(mes, rol);
    return success(res, resultado);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  ventasComparativoController,
  paretoProductosController,
  ventasCategoriaController,
  comprasGananciasController
};
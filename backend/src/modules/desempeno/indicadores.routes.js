/**
 * Rutas de Indicadores de Desempeño — Spec 012
 * 4 endpoints únicos (HU-104 a HU-107)
 */

const express = require('express');
const router = express.Router();

const {
  ventasComparativoController,
  paretoProductosController,
  ventasCategoriaController,
  comprasGananciasController
} = require('./indicadores.controller');

const {
  validarVentasComparativo,
  validarParetoProductos,
  validarVentasCategoria,
  validarComprasGanancias
} = require('./indicadores.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// GET /api/v1/indicadores/ventas-comparativo — HU-104
router.get(
  '/indicadores/ventas-comparativo',
  authenticateToken,
  requirePermission('indicadores_ver'),
  validarVentasComparativo,
  validarCampos,
  ventasComparativoController
);

// GET /api/v1/indicadores/pareto-productos — HU-105
router.get(
  '/indicadores/pareto-productos',
  authenticateToken,
  requirePermission('indicadores_ver'),
  validarParetoProductos,
  validarCampos,
  paretoProductosController
);

// GET /api/v1/indicadores/ventas-categoria — HU-106
router.get(
  '/indicadores/ventas-categoria',
  authenticateToken,
  requirePermission('indicadores_ver'),
  validarVentasCategoria,
  validarCampos,
  ventasCategoriaController
);

// GET /api/v1/indicadores/compras-ganancias — HU-107
router.get(
  '/indicadores/compras-ganancias',
  authenticateToken,
  requirePermission('indicadores_ver'),
  validarComprasGanancias,
  validarCampos,
  comprasGananciasController
);

module.exports = router;
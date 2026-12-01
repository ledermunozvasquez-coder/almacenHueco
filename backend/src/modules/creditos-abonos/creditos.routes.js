/**
 * Rutas de Créditos — Spec 010
 */

const express = require('express');
const router = express.Router();

const {
  crearCreditoController,
  listarCreditosController,
  obtenerCreditoController,
  cambiarEstadoCreditoController,
  anularCreditoController,
  obtenerMisCreditosController,
  obtenerCreditosPorVencerController,
  registrarRecordatorioController
} = require('./creditos.controller');

const {
  validarCrearCredito,
  validarCambiarEstadoCredito,
  validarAnularCredito,
  validarListarCreditos,
  validarCreditosPorVencer
} = require('./creditos.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// POST /api/v1/creditos — Crear un crédito (HU-80)
router.post(
  '/creditos',
  authenticateToken,
  requirePermission('creditos_crear'),
  validarCrearCredito,
  validarCampos,
  crearCreditoController
);

// GET /api/v1/creditos — Listar y buscar créditos (HU-81, HU-82)
router.get(
  '/creditos',
  authenticateToken,
  validarListarCreditos,
  validarCampos,
  listarCreditosController
);

// GET /api/v1/creditos/por-vencer — Créditos por vencer (HU-94)
router.get(
  '/creditos/por-vencer',
  authenticateToken,
  validarCreditosPorVencer,
  validarCampos,
  obtenerCreditosPorVencerController
);

// GET /api/v1/creditos/:id — Detalle de crédito (HU-83)
router.get(
  '/creditos/:id',
  authenticateToken,
  obtenerCreditoController
);

// PATCH /api/v1/creditos/:id/estado — Cambiar estado de crédito (HU-84)
router.patch(
  '/creditos/:id/estado',
  authenticateToken,
  requirePermission('creditos_crear'),
  validarCambiarEstadoCredito,
  validarCampos,
  cambiarEstadoCreditoController
);

// PATCH /api/v1/creditos/:id/anulacion — Anular crédito (HU-85)
router.patch(
  '/creditos/:id/anulacion',
  authenticateToken,
  requirePermission('creditos_anular'),
  validarAnularCredito,
  validarCampos,
  anularCreditoController
);

// GET /api/v1/clientes/me/creditos — Mis créditos (HU-86)
router.get(
  '/clientes/me/creditos',
  authenticateToken,
  obtenerMisCreditosController
);

// POST /api/v1/creditos/:id/recordatorio — Registrar recordatorio (HU-94)
router.post(
  '/creditos/:id/recordatorio',
  authenticateToken,
  requirePermission('creditos_crear'),
  registrarRecordatorioController
);

module.exports = router;

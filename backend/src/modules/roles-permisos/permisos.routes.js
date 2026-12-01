/**
 * Rutas de Permisos (catálogo) — Spec 001
 * Endpoint: HU-08 (listar permisos disponibles para asociar a un rol)
 */

const express = require('express');
const router = express.Router();

const { listarPermisosController } = require('./permisos.controller');
const { validarListarPermisos } = require('./permisos.validator');
const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

// --- HU-08: Listar permisos disponibles ---
router.get(
  '/permisos',
  authenticateToken,
  requirePermission('permisos_listar'),
  validarListarPermisos,
  validarCampos,
  listarPermisosController
);

module.exports = router;

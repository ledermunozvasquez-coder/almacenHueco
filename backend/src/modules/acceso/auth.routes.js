/**
 * Rutas de Acceso — Spec 003 (Gestión de acceso)
 * Endpoints públicos: HU-22 a HU-26
 */

const express = require('express');
const router = express.Router();

const {
  loginController,
  logoutController,
  recuperarController,
  restablecerController,
  registroController,
  intentosController,
} = require('./auth.controller');

const {
  validarLogin,
  validarRecuperar,
  validarRestablecer,
  validarRegistro,
} = require('./auth.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');

// --- HU-22: Iniciar sesión ---
router.post('/auth/login', validarLogin, validarCampos, loginController);

// --- HU-23: Cerrar sesión ---
router.post(
  '/auth/logout',
  authenticateToken,
  logoutController
);

// --- HU-24: Recuperar la contraseña ---
router.post('/auth/recuperar', validarRecuperar, validarCampos, recuperarController);

// --- HU-25: Restablecer la contraseña ---
router.post(
  '/auth/restablecer',
  validarRestablecer,
  validarCampos,
  restablecerController
);

// --- HU-26: Registrarme como cliente ---
router.post('/auth/registro', validarRegistro, validarCampos, registroController);

// --- Diagnóstico de intentos fallidos (soporte a pruebas de RF-ACC-02) ---
router.get(
  '/auth/intentos',
  authenticateToken,
  intentosController
);

module.exports = router;

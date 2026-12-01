/**
 * Rutas de Productos e Inventario — Spec 005
 * Endpoints: HU-34 a HU-44
 */

const express = require('express');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');
const { productImageDirectory } = require('../../config/productImages');
const router = express.Router();

const {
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
} = require('./productos.controller');

const {
  validarCrearProducto,
  validarListarProductos,
  validarBuscarProductos,
  validarObtenerProducto,
  validarEditarProducto,
  validarCambiarEstadoProducto,
  validarEliminarProducto,
  validarProductosSinVentas,
  validarExistenciasBajas,
  validarAjusteExistencia,
  validarMovimientosProducto,
  validarComportamientoProducto,
  validarCatalogo,
} = require('./productos.validator');

const { validarCampos } = require('../../middlewares/validacion');
const { authenticateToken } = require('../../middlewares/auth');
const { requirePermission } = require('../../middlewares/permisos');

const extensionPorMime = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
const upload = multer({
  storage: multer.diskStorage({
    destination(req, file, callback) {
      fs.mkdir(productImageDirectory, { recursive: true }, (err) => callback(err, productImageDirectory));
    },
    filename(req, file, callback) {
      callback(null, `${crypto.randomUUID()}${extensionPorMime[file.mimetype] || ''}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024, files: 5 },
  fileFilter(req, file, callback) {
    if (!extensionPorMime[file.mimetype]) {
      const err = new Error('Solo se permiten imágenes JPG, PNG o WEBP');
      err.statusCode = 422;
      err.errorCode = 'FORMATO_IMAGEN_INVALIDO';
      callback(err);
      return;
    }
    callback(null, true);
  },
});

function cargarImagenes(req, res, next) {
  upload.array('imagenes', 5)(req, res, (error) => {
    if (!error) {
      next();
      return;
    }
    if (error.code === 'LIMIT_FILE_SIZE' || error.code === 'LIMIT_FILE_COUNT' || error.code === 'LIMIT_UNEXPECTED_FILE') {
      error.statusCode = 422;
      error.errorCode = 'LIMITE_IMAGENES';
    }
    Promise.all((req.files || []).map((file) => fs.promises.unlink(file.path).catch((cleanupError) => {
      if (cleanupError.code !== 'ENOENT') throw cleanupError;
    })))
      .then(() => next(error))
      .catch((cleanupError) => {
        cleanupError.cause = error;
        next(cleanupError);
      });
  });
}

// --- HU-34: Crear un producto ---
router.post(
  '/productos',
  authenticateToken,
  requirePermission('productos_crear'),
  validarCrearProducto,
  validarCampos,
  crearProductoController
);

// --- HU-34: Cargar imágenes de producto ---
router.post(
  '/productos/:id/imagenes',
  authenticateToken,
  requirePermission('productos_crear'),
  validarObtenerProducto,
  validarCampos,
  cargarImagenes,
  subirImagenesProductoController
);

// --- HU-35: Editar un producto ---
router.put(
  '/productos/:id',
  authenticateToken,
  requirePermission('productos_editar'),
  validarEditarProducto,
  validarCampos,
  editarProductoController
);

// --- HU-36: Cambiar el estado de un producto ---
router.patch(
  '/productos/:id/estado',
  authenticateToken,
  requirePermission('productos_estado'),
  validarCambiarEstadoProducto,
  validarCampos,
  cambiarEstadoProductoController
);

router.get(
  '/productos/sin-ventas',
  authenticateToken,
  requirePermission('productos_listar'),
  validarProductosSinVentas,
  validarCampos,
  productosSinVentasController
);

// --- HU-37: Listar productos ---
router.get(
  '/productos',
  authenticateToken,
  requirePermission('productos_listar'),
  validarListarProductos,
  validarCampos,
  listarProductosController
);

// --- HU-38: Buscar productos ---
router.get(
  '/productos/buscar',
  authenticateToken,
  requirePermission('productos_listar'),
  validarBuscarProductos,
  validarCampos,
  buscarProductosController
);

// --- HU-39: Detalle de un producto ---
router.get(
  '/productos/:id',
  authenticateToken,
  requirePermission('productos_ver'),
  validarObtenerProducto,
  validarCampos,
  obtenerProductoController
);

// --- HU-40: Comportamiento de un producto ---
router.get(
  '/productos/:id/comportamiento',
  authenticateToken,
  requirePermission('productos_listar'),
  validarComportamientoProducto,
  validarCampos,
  comportamientoProductoController
);

// --- HU-41: Eliminar un producto ---
router.delete(
  '/productos/:id',
  authenticateToken,
  requirePermission('productos_eliminar'),
  validarEliminarProducto,
  validarCampos,
  eliminarProductoController
);

// --- HU-42: Existencias bajas ---
router.get(
  '/productos/existencias-bajas',
  authenticateToken,
  requirePermission('productos_listar'),
  validarExistenciasBajas,
  validarCampos,
  existenciasBajasController
);

// --- HU-43: Ajuste de existencias y kardex ---
router.post(
  '/productos/:id/ajustes',
  authenticateToken,
  requirePermission('productos_ajuste'),
  validarAjusteExistencia,
  validarCampos,
  ajustarExistenciaController
);

router.get(
  '/productos/:id/movimientos',
  authenticateToken,
  requirePermission('productos_listar'),
  validarMovimientosProducto,
  validarCampos,
  listarMovimientosController
);

// --- HU-44: Catálogo (público; sin token obligatorio para visitantes) ---
router.get(
  '/catalogo',
  validarCatalogo,
  validarCampos,
  catalogoController
);

module.exports = router;

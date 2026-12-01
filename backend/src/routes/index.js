const express = require('express');
const healthRoutes = require('./health.routes');
const rolesRoutes = require('./roles.routes');
const usuariosRoutes = require('./usuarios.routes');
const accesoRoutes = require('./acceso.routes');
const categoriasRoutes = require('./categorias.routes');
const productosRoutes = require('./productos.routes');
const proveedoresRoutes = require('./proveedores.routes');
const comprasRoutes = require('./compras.routes');
const clientesRoutes = require('./clientes.routes');
const pedidosRoutes = require('./pedidos.routes');
const creditosAbonosRoutes = require('./creditos-abonos.routes');
const ventasRoutes = require('./ventas.routes');
const indicadoresRoutes = require('./indicadores.routes');
const envioRoutes = require('./envio.routes');

const router = express.Router();

router.use(healthRoutes);
router.use(rolesRoutes);
router.use(usuariosRoutes);
router.use(accesoRoutes);
router.use(categoriasRoutes);
router.use(productosRoutes);
router.use(proveedoresRoutes);
router.use(comprasRoutes);
router.use(clientesRoutes);
router.use(pedidosRoutes);
router.use(creditosAbonosRoutes);
router.use(ventasRoutes);
router.use(indicadoresRoutes);
router.use(envioRoutes);

module.exports = router;

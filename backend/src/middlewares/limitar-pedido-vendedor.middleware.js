const ErrorAplicacion = require('../utils/error-aplicacion');

// El Vendedor solo opera pedidos de sus clientes asignados.
function crearLimitarPedidoVendedor(rolesRepository, pedidosRepository) {
  return async function limitarPedidoVendedor(req, res, next) {
    try {
      const idUsuario = Number(req.usuario.id);
      const idPedido = Number(req.params.id);
      if (!Number.isSafeInteger(idPedido) || idPedido < 1) return next();
      if (!(await rolesRepository.tieneRol(idUsuario, ['Vendedor']))) return next();
      const pedido = await pedidosRepository.obtenerPorId(
        idPedido,
        undefined,
        { id_vendedor_asignado: idUsuario }
      );
      if (!pedido) {
        return next(new ErrorAplicacion('Pedido no encontrado', {
          statusCode: 404,
          code: 'PEDIDO_NO_ENCONTRADO',
        }));
      }
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = crearLimitarPedidoVendedor;

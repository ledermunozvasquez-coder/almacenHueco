/**
 * Modelo de datos — Pedidos
 * Representa las entidades Pedido, PedidoDetalle y su relación con Inventario/Producto.
 * Columnas según SQL original + columnas documentadas en database/CAMBIOS.md.
 */

const Pedido = {
  tabla: 'Pedidos',
  columnas: [
    'id', 'codigo', 'fecha_pedido', 'observaciones', 'estado',
    'fecha_vencimiento', 'fecha_creacion', 'fecha_actualizacion',
    'Clientes_id', 'Usuario_id',
    // Columnas nuevas documentadas en CAMBIOS.md:
    'metodo_pago', 'fecha_confirmacion', 'subtotal', 'iva', 'total',
    'total_abonado', 'saldo', 'requiere_envio', 'transportadora',
    'numero_guia', 'motivo_anulacion'
  ],
  estados: ['pendiente', 'confirmado', 'preparando', 'entregado', 'enviado', 'anulado'],
  metodosPago: ['efectivo', 'transferencia', 'credito']
};

const PedidoDetalle = {
  tabla: 'Detalle_pedido',
  columnas: [
    'id', 'Producto_id', 'cantidad', 'precio_unitario', 'precio_total', 'Pedidos_id'
  ]
};

module.exports = { Pedido, PedidoDetalle };

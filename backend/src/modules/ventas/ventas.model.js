/**
 * Modelo de datos — Ventas
 * Representa las entidades Venta y VentaDetalle.
 */

const Venta = {
  tabla: 'Ventas',
  columnas: [
    'id', 'codigo', 'valor_total', 'pago', 'saldo_pendiente',
    'fecha_creacion', 'fecha_actualizacion', 'tipo_transaccion', 'estado',
    'Clientes_id', 'Metodos_de_pago_id', 'Credito_id',
    // Columnas nuevas documentadas en CAMBIOS.md:
    'subtotal', 'iva', 'id_vendedor', 'id_pedido'
  ],
  estados: ['en_proceso', 'confirmada', 'anulada']
};

const VentaDetalle = {
  tabla: 'Detalle_Venta',
  columnas: [
    'id', 'cantidad', 'precio_unitario', 'precio_total', 'Ventas_id', 'Producto_id',
    // Columna nueva documentada en CAMBIOS.md:
    'costo_unitario'
  ]
};

module.exports = { Venta, VentaDetalle };

/**
 * Columnas existentes en backend/database/schema.sql.
 * Los cambios documentados como pendientes en CAMBIOS.md no se asumen
 * disponibles en todas las instalaciones.
 */

const Indicadores = {
  ventas: {
    tabla: 'Ventas',
    columnas: [
      'id', 'codigo', 'valor_total', 'fecha_creacion', 'estado',
      'Clientes_id', 'Metodos_de_pago_id', 'Credito_id',
    ],
  },
  detalleVenta: {
    tabla: 'Detalle_Venta',
    columnas: [
      'id', 'cantidad', 'precio_unitario', 'precio_total',
      'Ventas_id', 'Producto_id',
    ],
  },
  producto: {
    tabla: 'Producto',
    columnas: [
      'id', 'nombre', 'Categoria_id', 'precio_compra', 'precio_venta', 'estado',
    ],
  },
  categoria: {
    tabla: 'Categoria',
    columnas: ['id', 'nombre', 'descripcion', 'estado'],
  },
  inventario: {
    tabla: 'Inventario',
    columnas: ['id', 'cantidad', 'stock_minimo', 'stock_maximo', 'Producto_id'],
  },
  compras: {
    tabla: 'Compras',
    columnas: [
      'id', 'codigo', 'valor_total', 'fecha_creacion', 'Proveedores_id',
    ],
  },
  movimientoInventario: {
    tabla: 'Movimiento_Inventario',
    columnas: [
      'id', 'tipo_movimiento', 'cantidad', 'fecha', 'Inventario_id',
    ],
  },
};

module.exports = { Indicadores };

/**
 * Modelo de datos — Indicadores de desempeño
 * Representa las entidades usadas para los reportes del tablero.
 * Columnas según SQL original; sin columnas nuevas.
 */

const Indicadores = {
  ventas: {
    tabla: 'Ventas',
    columnas: ['id', 'codigo', 'valor_total', 'fecha_creacion', 'estado', 'id_vendedor', 'Clientes_id']
  },
  detalleVenta: {
    tabla: 'Detalle_Venta',
    columnas: ['id', 'cantidad', 'precio_unitario', 'precio_total', 'Ventas_id', 'Producto_id']
  },
  producto: {
    tabla: 'Producto',
    columnas: ['id', 'nombre', 'Categoria_id', 'precio_compra', 'precio_venta', 'estado']
  },
  categoria: {
    tabla: 'Categoria',
    columnas: ['id', 'nombre', 'descripcion', 'estado']
  },
  inventario: {
    tabla: 'Inventario',
    columnas: ['id', 'cantidad', 'stock_minimo', 'Producto_id']
  },
  compras: {
    tabla: 'Compras',
    columnas: ['id', 'codigo', 'valor_total', 'fecha_creacion', 'estado', 'Proveedores_id']
  }
};

module.exports = { Indicadores };
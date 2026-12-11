function numeroONulo(valor) {
  return valor === null || valor === undefined ? null : Number(valor);
}

function crearProducto(fila, opciones = {}) {
  const existencia = numeroONulo(fila.existencia_fisica);
  const reservado = fila.stock_reservado === undefined ? null : numeroONulo(fila.stock_reservado);
  const producto = {
    id_producto: Number(fila.id_producto),
    codigo: fila.codigo ?? null,
    referencia: fila.referencia ?? null,
    nombre: fila.nombre,
    descripcion: fila.descripcion ?? null,
    talla: fila.talla ?? null,
    color: fila.color ?? null,
    id_categoria: Number(fila.id_categoria),
    categoria: fila.categoria,
    precio_venta: Number(fila.precio_venta),
    estado: Number(fila.estado) === 1 ? 'activo' : 'inactivo',
    motivo_inactivacion: fila.motivo_inactivacion ?? null,
    existencia_fisica: existencia,
    stock_reservado: reservado,
    existencia_disponible: existencia === null
      ? null
      : existencia - (reservado || 0),
    stock_minimo: numeroONulo(fila.stock_minimo),
  };
  if (Array.isArray(fila.imagenes)) {
    producto.imagenes = fila.imagenes.map((imagen) => ({
      id_imagen: Number(imagen.id_imagen),
      url: imagen.url,
      orden: Number(imagen.orden),
    }));
  }
  if (fila.productos) {
    producto.productos = fila.productos;
  }
  if (opciones.catalogo) {
    producto.imagen = fila.imagen ?? null;
    producto.agotado_fisicamente = Number(fila.existencia_fisica || 0) === 0;
  }
  if (fila.ultima_fecha_compra !== undefined) {
    producto.ultima_fecha_compra = fila.ultima_fecha_compra;
    producto.ultimo_proveedor = fila.ultimo_proveedor;
  }
  if (fila.ultima_venta !== undefined) {
    producto.ultima_venta = fila.ultima_venta;
  }
  return producto;
}

module.exports = {
  crearProducto,
};

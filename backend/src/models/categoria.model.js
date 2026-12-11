function crearProductoCategoria(fila) {
  return {
    id_producto: Number(fila.id_producto),
    nombre: fila.nombre,
    estado: Number(fila.estado) === 1 ? 'activo' : 'inactivo',
  };
}

function crearCategoria(fila) {
  return {
    id_categoria: Number(fila.id_categoria),
    nombre: fila.nombre,
    descripcion: fila.descripcion,
    estado: Number(fila.estado) === 1 ? 'activa' : 'inactiva',
    id_categoria_padre: fila.id_categoria_padre ? Number(fila.id_categoria_padre) : null,
    categoria_padre: fila.categoria_padre ?? null,
    fecha_creacion: fila.fecha_creacion,
    fecha_actualizacion: fila.fecha_actualizacion || null,
    cantidad_productos: Number(fila.cantidad_productos || 0),
    ...(fila.productos
      ? { productos: fila.productos.map(crearProductoCategoria) }
      : {}),
  };
}

module.exports = {
  crearCategoria,
  crearProductoCategoria,
};

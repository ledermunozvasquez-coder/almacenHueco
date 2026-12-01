const { pool } = require('../../config/db');

function connOrPool(connection) {
  return connection || pool;
}

async function bloquearProducto(idProducto, connection) {
  const [rows] = await connOrPool(connection).query(
    'SELECT id FROM Producto WHERE id = ? FOR UPDATE',
    [idProducto]
  );
  return rows[0] || null;
}

async function contarImagenesProducto(idProducto, connection) {
  const [rows] = await connOrPool(connection).query(
    'SELECT COUNT(*) AS total FROM ImagenProducto WHERE id_producto = ?',
    [idProducto]
  );
  return Number(rows[0].total);
}

async function registrarImagenProducto({ id_producto, url, orden }, connection) {
  const [resultado] = await connOrPool(connection).query(
    'INSERT INTO ImagenProducto (id_producto, url, orden) VALUES (?, ?, ?)',
    [id_producto, url, orden]
  );
  return resultado.insertId;
}

module.exports = {
  bloquearProducto,
  contarImagenesProducto,
  registrarImagenProducto,
};

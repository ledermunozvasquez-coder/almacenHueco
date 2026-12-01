const fs = require('fs/promises');
const path = require('path');
const { pool } = require('../../config/db');
const { productImageDirectory } = require('../../config/productImages');
const {
  bloquearProducto,
  contarImagenesProducto,
  registrarImagenProducto,
} = require('./imagenes.repository');

const FIRMAS = {
  'image/jpeg': (buffer) => buffer.length >= 3
    && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  'image/png': (buffer) => buffer.length >= 8
    && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/webp': (buffer) => buffer.length >= 12
    && buffer.toString('ascii', 0, 4) === 'RIFF'
    && buffer.toString('ascii', 8, 12) === 'WEBP',
};

function errorImagen(mensaje, codigo = 'IMAGEN_INVALIDA') {
  const err = new Error(mensaje);
  err.statusCode = 422;
  err.errorCode = codigo;
  return err;
}

async function borrarArchivos(files = []) {
  await Promise.all(files.map((file) => fs.unlink(file.path).catch((err) => {
    if (err.code !== 'ENOENT') throw err;
  })));
}

async function registrarImagenesProducto(idProducto, files) {
  if (!Array.isArray(files) || files.length === 0) {
    throw errorImagen('Debe cargar al menos una imagen');
  }
  for (const file of files) {
    const validarFirma = FIRMAS[file.mimetype];
    if (!validarFirma || !validarFirma(await fs.readFile(file.path))) {
      await borrarArchivos(files);
      throw errorImagen('Solo se permiten imágenes JPG, PNG o WEBP válidas');
    }
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const producto = await bloquearProducto(idProducto, connection);
    if (!producto) {
      const err = new Error('Producto no encontrado');
      err.statusCode = 404;
      err.errorCode = 'PRODUCTO_NO_ENCONTRADO';
      throw err;
    }

    const existentes = await contarImagenesProducto(idProducto, connection);
    if (existentes + files.length > 5) {
      throw errorImagen('Un producto puede tener máximo 5 imágenes', 'LIMITE_IMAGENES');
    }

    const imagenes = [];
    for (let index = 0; index < files.length; index += 1) {
      const url = `/media/productos/${path.basename(files[index].filename)}`;
      const idImagen = await registrarImagenProducto({
        id_producto: idProducto,
        url,
        orden: existentes + index + 1,
      }, connection);
      imagenes.push({ id_imagen: idImagen, url, orden: existentes + index + 1 });
    }
    await connection.commit();
    return imagenes;
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        rollbackError.cause = error;
        await borrarArchivos(files);
        throw rollbackError;
      }
    }
    await borrarArchivos(files);
    if (error.code === 'ER_NO_SUCH_TABLE') {
      const err = new Error('Carga de imágenes pendiente de crear la tabla ImagenProducto');
      err.statusCode = 501;
      err.errorCode = 'IMAGENES_PENDIENTES_MIGRACION';
      throw err;
    }
    throw error;
  } finally {
    if (connection) connection.release();
  }
}

module.exports = { registrarImagenesProducto, borrarArchivos };

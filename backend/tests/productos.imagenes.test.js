const fs = require('fs');
const fsPromises = require('fs/promises');
const os = require('os');
const path = require('path');

const imageDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'almacen-product-images-'));
process.env.PRODUCT_IMAGE_DIR = imageDirectory;

const mockConnection = {
  beginTransaction: jest.fn().mockResolvedValue(undefined),
  commit: jest.fn().mockResolvedValue(undefined),
  rollback: jest.fn().mockResolvedValue(undefined),
  release: jest.fn(),
};

jest.mock('../src/config/db', () => ({
  pool: { getConnection: jest.fn().mockResolvedValue(mockConnection) },
}));
jest.mock('../src/modules/productos/imagenes.repository', () => ({
  bloquearProducto: jest.fn(),
  contarImagenesProducto: jest.fn(),
  registrarImagenProducto: jest.fn(),
}));

const {
  bloquearProducto,
  contarImagenesProducto,
  registrarImagenProducto,
} = require('../src/modules/productos/imagenes.repository');
const { registrarImagenesProducto } = require('../src/modules/productos/imagenes.service');

async function archivoPrueba(nombre, bytes, mimetype = 'image/png') {
  const filePath = path.join(imageDirectory, nombre);
  await fsPromises.writeFile(filePath, bytes);
  return { path: filePath, filename: nombre, mimetype, size: bytes.length };
}

describe('HU-34 — Imágenes de producto', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    bloquearProducto.mockResolvedValue({ id: 5 });
    contarImagenesProducto.mockResolvedValue(0);
    registrarImagenProducto.mockResolvedValue(17);
  });

  afterAll(() => {
    fs.rmSync(imageDirectory, { recursive: true, force: true });
  });

  test('guarda el metadato de imagen válida y devuelve una URL local', async () => {
    const file = await archivoPrueba(
      'test.png',
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );
    const imagenes = await registrarImagenesProducto(5, [file]);

    expect(registrarImagenProducto).toHaveBeenCalledWith(
      { id_producto: 5, url: '/media/productos/test.png', orden: 1 },
      mockConnection
    );
    expect(imagenes).toEqual([
      { id_imagen: 17, url: '/media/productos/test.png', orden: 1 },
    ]);
  });

  test('rechaza exceder cinco imágenes y elimina el archivo temporal', async () => {
    const file = await archivoPrueba(
      'limit.png',
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );
    contarImagenesProducto.mockResolvedValue(5);

    await expect(registrarImagenesProducto(5, [file]))
      .rejects.toMatchObject({ statusCode: 422, errorCode: 'LIMITE_IMAGENES' });
    await expect(fsPromises.access(file.path)).rejects.toThrow();
    expect(mockConnection.rollback).toHaveBeenCalled();
  });

  test('rechaza una firma que no corresponde a una imagen permitida', async () => {
    const file = await archivoPrueba('fake.png', Buffer.from('not-an-image'));
    await expect(registrarImagenesProducto(5, [file]))
      .rejects.toMatchObject({ statusCode: 422, errorCode: 'IMAGEN_INVALIDA' });
    await expect(fsPromises.access(file.path)).rejects.toThrow();
    expect(bloquearProducto).not.toHaveBeenCalled();
  });

  test('elimina el archivo cargado y devuelve bloqueo explícito si falta la tabla', async () => {
    const file = await archivoPrueba(
      'table-missing.png',
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
    );
    registrarImagenProducto.mockRejectedValue({ code: 'ER_NO_SUCH_TABLE' });

    await expect(registrarImagenesProducto(5, [file]))
      .rejects.toMatchObject({ statusCode: 501, errorCode: 'IMAGENES_PENDIENTES_MIGRACION' });
    await expect(fsPromises.access(file.path)).rejects.toThrow();
    expect(mockConnection.rollback).toHaveBeenCalled();
  });
});

const { obtenerCompraPorId } = require('./compras.repository');
const { generarPdfBuffer } = require('../../utils/pdf');

async function generarPdfCompra(idCompra) {
  const compra = await obtenerCompraPorId(idCompra);
  if (!compra) {
    const err = new Error('Compra no encontrada');
    err.statusCode = 404;
    err.errorCode = 'COMPRA_NO_ENCONTRADA';
    throw err;
  }

  const buffer = await generarPdfBuffer((documento) => {
    documento.fontSize(18).text('Comprobante de compra', { align: 'center' });
    documento.moveDown();
    documento.fontSize(11)
      .text(`Número: ${compra.codigo}`)
      .text(`Fecha: ${compra.fecha_registro || compra.fecha_compra || 'No disponible'}`)
      .text(`Proveedor: ${compra.proveedor_nombre || 'No disponible'}`)
      .text(`NIT: ${compra.nit || 'No disponible'}`);
    documento.moveDown().fontSize(12).text('Productos', { underline: true });

    for (const detalle of compra.detalles || []) {
      documento.fontSize(10).text(
        `${detalle.producto_nombre || detalle.nombre || `Producto ${detalle.Producto_id}`} | ` +
        `Cantidad: ${detalle.cantidad} | Costo unitario: ${detalle.costo_unitario} | ` +
        `Subtotal: ${detalle.subtotal}`
      );
    }

    documento.moveDown();
    documento.fontSize(12).text(`Total: ${compra.total}`);
  });

  if (buffer.length > 10 * 1024 * 1024) {
    const err = new Error('El PDF supera el tamaño máximo permitido de 10 MB');
    err.statusCode = 413;
    err.errorCode = 'PDF_DEMASIADO_GRANDE';
    throw err;
  }

  return {
    buffer,
    contentType: 'application/pdf',
    filename: `compra-${idCompra}.pdf`,
  };
}

module.exports = { generarPdfCompra };

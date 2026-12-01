const PDFDocument = require('pdfkit');

function generarPdfBuffer(construir) {
  return new Promise((resolve, reject) => {
    const documento = new PDFDocument({ margin: 48 });
    const partes = [];

    documento.on('data', (parte) => partes.push(parte));
    documento.on('error', reject);
    documento.on('end', () => resolve(Buffer.concat(partes)));

    try {
      construir(documento);
      documento.end();
    } catch (error) {
      reject(error);
    }
  });
}

module.exports = { generarPdfBuffer };

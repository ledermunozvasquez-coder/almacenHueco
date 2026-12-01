const ExcelJS = require('exceljs');
const { generarPdfBuffer } = require('../../utils/pdf');
const { listarUsuariosParaReporte } = require('./usuarios.repository');

const FORMATOS = new Set(['pdf', 'excel']);

function validarFormato(formato) {
  if (!FORMATOS.has(formato)) {
    const err = new Error('El formato debe ser pdf o excel');
    err.statusCode = 422;
    err.errorCode = 'FORMATO_INVALIDO';
    throw err;
  }
}

async function generarReporteUsuarios({ rol, estado, formato }) {
  validarFormato(formato);
  const usuarios = await listarUsuariosParaReporte({ rol, estado });
  const totales = {
    total: usuarios.length,
    activos: usuarios.filter((usuario) => Number(usuario.estado) === 1).length,
    inactivos: usuarios.filter((usuario) => Number(usuario.estado) === 0).length,
  };

  if (formato === 'excel') {
    const libro = new ExcelJS.Workbook();
    const hoja = libro.addWorksheet('Usuarios');
    hoja.columns = [
      { header: 'ID', key: 'id_usuario', width: 10 },
      { header: 'Nombre', key: 'nombre_completo', width: 28 },
      { header: 'Documento', key: 'documento', width: 18 },
      { header: 'Correo', key: 'correo', width: 32 },
      { header: 'Celular', key: 'celular', width: 18 },
      { header: 'Rol', key: 'rol', width: 20 },
      { header: 'Estado', key: 'estado_texto', width: 14 },
      { header: 'Fecha de creación', key: 'created_at', width: 22 },
    ];
    hoja.getRow(1).font = { bold: true };
    for (const usuario of usuarios) {
      hoja.addRow({
        ...usuario,
        nombre_completo: `${usuario.nombre || ''} ${usuario.apellido || ''}`.trim(),
        estado_texto: Number(usuario.estado) === 1 ? 'Activo' : 'Inactivo',
      });
    }
    hoja.addRow([]);
    hoja.addRow(['Total', totales.total]);
    hoja.addRow(['Activos', totales.activos]);
    hoja.addRow(['Inactivos', totales.inactivos]);
    return {
      buffer: await libro.xlsx.writeBuffer(),
      contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      filename: 'reporte-usuarios.xlsx',
      totales,
    };
  }

  const buffer = await generarPdfBuffer((documento) => {
    documento.fontSize(18).text('Reporte de usuarios', { align: 'center' });
    documento.moveDown();
    documento.fontSize(10)
      .text(`Total: ${totales.total} | Activos: ${totales.activos} | Inactivos: ${totales.inactivos}`);
    documento.moveDown();
    for (const usuario of usuarios) {
      documento.fontSize(10).text(
        `${usuario.nombre || ''} ${usuario.apellido || ''} | ${usuario.correo} | ${usuario.rol || 'Sin rol'} | ${Number(usuario.estado) === 1 ? 'Activo' : 'Inactivo'}`
      );
    }
  });
  return {
    buffer,
    contentType: 'application/pdf',
    filename: 'reporte-usuarios.pdf',
    totales,
  };
}

module.exports = { generarReporteUsuarios };

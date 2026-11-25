/**
 * Modelo de datos — Abonos
 * Representa la entidad Abonos según SQL original + columnas documentadas en CAMBIOS.md.
 */

const Abono = {
  tabla: 'Abonos',
  columnas: [
    'id', 'monto', 'fecha', 'observaciones', 'Credito_id', 'Metodos_de_pago_id',
    // Columnas nuevas documentadas en CAMBIOS.md:
    'codigo', 'id_pedido', 'id_cliente', 'soporte_url', 'estado', 'registrado_por', 'nota_credito'
  ],
  estados: ['pendiente', 'pagado', 'anulado']
};

module.exports = { Abono };

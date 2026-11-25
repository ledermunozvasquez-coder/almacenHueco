/**
 * Modelo de datos — Créditos
 * Representa la entidad Credito según SQL original + columnas documentadas en CAMBIOS.md.
 */

const Credito = {
  tabla: 'Credito',
  columnas: [
    'id', 'cupo_maximo', 'cuotas', 'saldo_pendiente',
    'fecha_creacion', 'fecha_actualizacion', 'estado_credito', 'Clientes_id',
    // Columnas nuevas documentadas en CAMBIOS.md:
    'codigo', 'dia_pago', 'fecha_inicio', 'condiciones', 'tasa_interes_mora',
    'motivo_anulacion', 'id_otorgado_por'
  ],
  estados: ['habilitado', 'vencido', 'finalizado', 'anulado']
};

module.exports = { Credito };

function crearCredito(fila) {
  return {
    id_credito: Number(fila.id_credito),
    id_cliente: Number(fila.id_cliente),
    cliente: fila.cliente,
    documento_cliente: fila.documento_cliente,
    tipo_cliente: fila.tipo_cliente,
    cupo_maximo: Number(fila.cupo_maximo),
    cuotas: Number(fila.cuotas),
    saldo_pendiente: Number(fila.saldo_pendiente),
    estado: fila.estado_credito,
    fecha_creacion: fila.fecha_creacion,
    fecha_actualizacion: fila.fecha_actualizacion,
    codigo: null,
    dia_pago: null,
    fecha_inicio: null,
    condiciones: null,
    cupo_disponible: null,
    abonos: Array.isArray(fila.abonos)
      ? fila.abonos.map((abono) => ({
        id_abono: Number(abono.id_abono),
        monto: Number(abono.monto),
        fecha: abono.fecha,
        observaciones: abono.observaciones,
        metodo_pago: abono.metodo_pago,
      }))
      : undefined,
  };
}

module.exports = { crearCredito };

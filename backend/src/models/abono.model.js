function crearAbono(fila) {
  return {
    id_abono: Number(fila.id_abono),
    id_credito: Number(fila.id_credito),
    id_cliente: Number(fila.id_cliente),
    cliente: fila.cliente,
    documento_cliente: fila.documento_cliente,
    monto: Number(fila.monto),
    fecha: fila.fecha,
    observaciones: fila.observaciones,
    metodo_pago: fila.metodo_pago,
    id_pedido: null,
    codigo: null,
    soporte_url: null,
    nota_credito: null,
    estado: null,
    saldo_pedido: null,
  };
}

module.exports = { crearAbono };

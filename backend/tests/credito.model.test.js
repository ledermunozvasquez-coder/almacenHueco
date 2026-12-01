const test = require('node:test');
const assert = require('node:assert/strict');
const { crearCredito } = require('../src/models/credito.model');

test('crearCredito transforma columnas físicas e informa atributos ausentes', () => {
  const credito = crearCredito({
    id_credito: 3,
    id_cliente: 1,
    cliente: 'Tienda Ropa Bella',
    documento_cliente: '890123456',
    tipo_cliente: 'Mayorista',
    cupo_maximo: '1250000.00',
    cuotas: 12,
    saldo_pendiente: '640000.00',
    estado_credito: 'Vigente',
    fecha_creacion: '2026-09-09',
    fecha_actualizacion: '2026-09-09',
  });

  assert.equal(credito.id_credito, 3);
  assert.equal(credito.cupo_maximo, 1250000);
  assert.equal(credito.saldo_pendiente, 640000);
  assert.equal(credito.codigo, null);
  assert.equal(credito.dia_pago, null);
  assert.equal(credito.cupo_disponible, null);
});

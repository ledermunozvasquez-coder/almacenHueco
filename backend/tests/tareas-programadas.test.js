const test = require('node:test');
const assert = require('node:assert/strict');
const { ejecutarTareas } = require('../src/jobs/tareas-programadas');

test('anula los pedidos vencidos y continúa si uno falla', async () => {
  const anulados = [];
  const resultado = await ejecutarTareas({
    pedidosRepository: {
      async listarVencidosSinPago() { return [{ id_pedido: 1 }, { id_pedido: 2 }]; },
    },
    pedidosService: {
      async anular(id, datos) {
        if (id === 1) throw new Error('bloqueado');
        anulados.push({ id, ...datos });
      },
    },
    creditosRepository: { async marcarCreditosVencidos() { return 3; } },
    registro: { error() {}, info() {} },
  });
  assert.deepEqual(resultado, { pedidosAnulados: [2], creditosVencidos: 3 });
  assert.deepEqual(anulados, [{ id: 2, motivo: 'Vencido sin pago', confirmar: true }]);
});

const test = require('node:test');
const assert = require('node:assert/strict');
const crearLimitar = require('../src/middlewares/limitar-pedido-vendedor.middleware');

async function ejecutar({ esVendedor, pedido }) {
  const middleware = crearLimitar(
    { async tieneRol() { return esVendedor; } },
    { async obtenerPorId() { return pedido; } }
  );
  let resultado = 'sin llamar';
  await middleware({ usuario: { id: 2 }, params: { id: '5' } }, {}, (error) => {
    resultado = error;
  });
  return resultado;
}

test('el vendedor no opera pedidos de clientes ajenos', async () => {
  const error = await ejecutar({ esVendedor: true, pedido: null });
  assert.equal(error.statusCode, 404);
  assert.equal(error.code, 'PEDIDO_NO_ENCONTRADO');
});

test('pasan el vendedor asignado y quien no es vendedor', async () => {
  assert.equal(await ejecutar({ esVendedor: true, pedido: { id: 5 } }), undefined);
  assert.equal(await ejecutar({ esVendedor: false, pedido: null }), undefined);
});

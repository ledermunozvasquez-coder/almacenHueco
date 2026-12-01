const { validationResult } = require('express-validator');
const { validarCrearPedido } = require('../src/modules/pedidos/pedidos.validator');

async function validar(cadenas, req) {
  await Promise.all(cadenas.map(cadena => cadena.run(req)));
  return validationResult(req).array();
}

test('rechaza cantidades identificadoras no positivas e importes negativos', async () => {
  const errores = await validar(validarCrearPedido, {
    body: {
      Clientes_id: 1,
      metodo_pago: 'efectivo',
      subtotal: -1,
      iva: 0,
      total: 1,
      detalles: [{ Producto_id: 0, cantidad: 1, precio_unitario: 1, precio_total: 1 }]
    },
    query: {},
    params: {}
  });

  expect(errores.some(error => error.msg === 'Producto requerido')).toBe(true);
  expect(errores.some(error => error.msg === 'Subtotal inválido')).toBe(true);
});

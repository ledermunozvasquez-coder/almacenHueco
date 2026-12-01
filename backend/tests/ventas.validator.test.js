const { validationResult } = require('express-validator');
const {
  validarCrearVenta,
  validarConfirmarVenta,
  validarListarVentas
} = require('../src/modules/ventas/ventas.validator');

async function validar(cadenas, req) {
  await Promise.all(cadenas.map(cadena => cadena.run(req)));
  return validationResult(req).array();
}

describe('Validadores de Ventas', () => {
  test('rechaza precios unitarios negativos', async () => {
    const errores = await validar(validarCrearVenta, {
      body: {
        Clientes_id: 1,
        metodo_pago: 'efectivo',
        subtotal: 10,
        iva: 0,
        total: 10,
        productos: [{ Producto_id: 1, cantidad: 1, precio_unitario: -1 }]
      },
      query: {},
      params: {}
    });

    expect(errores.some(error => error.msg.includes('Precio unitario'))).toBe(true);
  });

  test('rechaza rangos de fechas invertidos', async () => {
    const errores = await validar(validarListarVentas, {
      body: {},
      query: { desde: '2025-03-02', hasta: '2025-03-01' },
      params: {}
    });

    expect(errores.some(error => error.path === 'hasta')).toBe(true);
  });

  test('rechaza IDs no positivos', async () => {
    const errores = await validar(validarConfirmarVenta, {
      body: {},
      query: {},
      params: { id: '0' }
    });

    expect(errores.some(error => error.path === 'id')).toBe(true);
  });
});

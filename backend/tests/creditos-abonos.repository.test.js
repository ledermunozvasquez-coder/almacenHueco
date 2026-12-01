const mockQuery = jest.fn();

jest.mock('../src/config/db', () => ({
  pool: { query: mockQuery }
}));

const { anularAbono, crearAbono } = require('../src/modules/creditos-abonos/abonos.repository');
const { crearCredito } = require('../src/modules/creditos-abonos/creditos.repository');

describe('Repositorio de Abonos', () => {
  test('permite anular abonos pendientes o pagados de forma condicional', async () => {
    mockQuery.mockReset();
    const connection = { query: mockQuery };
    mockQuery.mockResolvedValue([{ affectedRows: 1 }, []]);

    await expect(anularAbono(12, 'Ajuste', 3, connection)).resolves.toBe(true);

    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("estado IN ('pendiente', 'pagado')"),
      ['Ajuste', 12]
    );
  });

  test('mapea plazo_meses a Credito.cuotas sin depender de la tasa TBD-07', async () => {
    mockQuery.mockReset();
    const connection = { query: mockQuery };
    mockQuery.mockResolvedValue([{ insertId: 7 }, []]);

    await crearCredito({
      Clientes_id: 3,
      cupo_maximo: 500000,
      plazo_meses: 12,
      dia_pago: 5,
      fecha_inicio: '2026-09-01',
      condiciones: 'Pago mensual',
      id_otorgado_por: 1
    }, connection);

    const [sql, params] = mockQuery.mock.calls[0];
    expect(sql).toContain('cupo_maximo, cuotas, saldo_pendiente');
    expect(sql).not.toContain('tasa_interes_mora');
    expect(params[2]).toBe(12);
  });

  test('mapea metodo_pago al catálogo SQL y no inserta una columna inexistente', async () => {
    mockQuery.mockReset();
    const connection = { query: mockQuery };
    mockQuery
      .mockResolvedValueOnce([[{ id: 2 }], []])
      .mockResolvedValueOnce([{ insertId: 12 }, []]);

    await crearAbono({
      id_pedido: 5,
      id_cliente: 3,
      Credito_id: 8,
      metodo_pago: 'transferencia',
      monto: 100,
      estado: 'pagado',
      registrado_por: 'bodega'
    }, connection);

    expect(mockQuery.mock.calls[0]).toEqual([
      expect.stringContaining('FROM Metodos_de_pago'),
      ['transferencia']
    ]);
    const [insertSql, insertParams] = mockQuery.mock.calls[1];
    expect(insertSql).toContain('Metodos_de_pago_id');
    expect(insertSql).not.toContain('metodo_pago,');
    expect(insertParams).toContain(2);
    expect(insertParams).not.toContain('transferencia');
  });

  test('rechaza explícitamente abonos sin crédito mientras Credito_id sea obligatorio', async () => {
    mockQuery.mockReset();
    const connection = { query: mockQuery };

    await expect(crearAbono({
      id_pedido: 5,
      id_cliente: 3,
      metodo_pago: 'efectivo',
      monto: 100
    }, connection)).rejects.toMatchObject({
      statusCode: 501,
      errorCode: 'ABONO_SCHEMA_INCOMPATIBLE'
    });
    expect(mockQuery).not.toHaveBeenCalled();
  });
});

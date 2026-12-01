const test = require('node:test');
const assert = require('node:assert/strict');
const repository = require('../src/repositories/creditos-abonos.repository');

test('consulta créditos y abonos contra MySQL', {
  skip: process.env.RUN_DB_INTEGRATION !== '1',
}, async () => {
  const creditos = await repository.listarCreditos({ page: 1, limit: 1 });
  const abonos = await repository.listarAbonos({ page: 1, limit: 1 });
  assert.equal(creditos.meta.page, 1);
  assert.equal(abonos.meta.limit, 1);
  assert.ok(Array.isArray(creditos.data));
  assert.ok(Array.isArray(abonos.data));
});

/**
 * Pruebas unitarias con mocks — Spec 003: Gestión de acceso (contrato de autenticación)
 * NO requieren conexión a MySQL. Prueban el middleware authenticateToken:
 * token ausente (401), token inválido (401), token vencido (401), token válido (req.usuario).
 */

process.env.JWT_SECRET = 'secret-for-tests';

// No se requiere mock de BD para este middleware.
jest.mock('jsonwebtoken', () => ({
  verify: jest.fn(),
}));

const jwt = require('jsonwebtoken');

function construirReq(token) {
  return { headers: token ? { authorization: `Bearer ${token}` } : {} };
}

function construirRes() {
  const res = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockImplementation(function (data) { this.body = data; return this; }),
  };
  return res;
}

describe('Spec 003 — Contrato de autenticación JWT (auth middleware)', () => {
  const next = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    next.mockReset();
  });

  test('debe responder 401 cuando no se envía token (TOKEN_REQUIRED)', () => {
    const { authenticateToken } = require('../src/middlewares/auth');
    const req = construirReq(null);
    const res = construirRes();

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.body.error.code).toBe('TOKEN_REQUIRED');
    expect(next).not.toHaveBeenCalled();
  });

  test('debe responder 401 cuando el token es inválido (TOKEN_INVALID)', () => {
    const { authenticateToken } = require('../src/middlewares/auth');
    const err = new Error('invalid token'); err.name = 'JsonWebTokenError';
    jwt.verify.mockImplementation(() => { throw err; });

    const req = construirReq('token-invalido');
    const res = construirRes();

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.body.error.code).toBe('TOKEN_INVALID');
    expect(next).not.toHaveBeenCalled();
  });

  test('debe responder 401 cuando el token está vencido (TOKEN_EXPIRED)', () => {
    const { authenticateToken } = require('../src/middlewares/auth');
    const err = new Error('expired'); err.name = 'TokenExpiredError';
    jwt.verify.mockImplementation(() => { throw err; });

    const req = construirReq('token-vencido');
    const res = construirRes();

    authenticateToken(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.body.error.code).toBe('TOKEN_EXPIRED');
    expect(next).not.toHaveBeenCalled();
  });

  test('debe poblar req.usuario y llamar next() cuando el token es válido', () => {
    const { authenticateToken } = require('../src/middlewares/auth');
    jwt.verify.mockReturnValue({
      id: 2,
      correo: 'vendedor@elhueco.com',
      rol: 'Vendedor',
      permisos: ['pedidos_crear', 'ventas_crear'],
    });

    const req = construirReq('token-valido');
    const res = construirRes();

    authenticateToken(req, res, next);

    expect(jwt.verify).toHaveBeenCalledWith('token-valido', expect.any(String));
    expect(req.usuario).toEqual({
      id: 2,
      correo: 'vendedor@elhueco.com',
      rol: 'Vendedor',
      permisos: ['pedidos_crear', 'ventas_crear'],
    });
    expect(next).toHaveBeenCalled();
  });

  test('NO conserva administrador ficticio ni acepta cualquier Bearer sin firma válida', () => {
    const { authenticateToken } = require('../src/middlewares/auth');
    const err = new Error('malformed'); err.name = 'JsonWebTokenError';
    jwt.verify.mockImplementation(() => { throw err; });

    const req = construirReq('Bearer-cualquier-cosa');
    const res = construirRes();

    authenticateToken(req, res, next);

    expect(req.usuario).toBeUndefined();
    expect(res.status).toHaveBeenCalledWith(401);
  });
});

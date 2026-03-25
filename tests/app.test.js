// Integration tests for the Express app (mocking the DB layer)
const request = require('supertest');

// Mock the database module before loading the app
jest.mock('../src/config/database', () => ({
  query: jest.fn(),
  pool: { end: jest.fn() },
}));

const { query } = require('../src/config/database');

// Set env vars
process.env.JWT_SECRET = 'test_secret_key_for_integration_tests';
process.env.JWT_EXPIRES_IN = '1h';

const app = require('../src/app');

const { generateToken } = require('../src/config/jwt');

// Helper: build auth header for a given role
const makeAuthHeader = (rol = 'admin') => {
  const token = generateToken({ id: 1, email: `${rol}@clinica.com`, rol });
  return `Bearer ${token}`;
};

// ------------------------------------------------------------------ //
// Health endpoint
// ------------------------------------------------------------------ //
describe('GET /api/health', () => {
  it('should return 200 with status ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// ------------------------------------------------------------------ //
// Auth – registro
// ------------------------------------------------------------------ //
describe('POST /api/auth/registro', () => {
  beforeEach(() => query.mockReset());

  it('should register a new user (201)', async () => {
    query
      .mockResolvedValueOnce([])           // check existing email → empty
      .mockResolvedValueOnce({ insertId: 5 }) // INSERT usuario
      .mockResolvedValueOnce({});           // INSERT auditoria

    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'Juan', apellidos: 'Pérez', email: 'juan@clinica.com',
      password: 'Segura123',
    });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('id', 5);
  });

  it('should reject duplicate email (409)', async () => {
    query.mockResolvedValueOnce([{ id: 1 }]); // email already exists

    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'Juan', apellidos: 'Pérez', email: 'juan@clinica.com',
      password: 'Segura123',
    });

    expect(res.status).toBe(409);
  });

  it('should reject invalid password (422)', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'Juan', apellidos: 'Pérez', email: 'juan@clinica.com',
      password: 'weak',
    });
    expect(res.status).toBe(422);
  });

  it('should reject invalid email (422)', async () => {
    const res = await request(app).post('/api/auth/registro').send({
      nombre: 'Juan', apellidos: 'Pérez', email: 'not-an-email',
      password: 'Segura123',
    });
    expect(res.status).toBe(422);
  });
});

// ------------------------------------------------------------------ //
// Auth – login
// ------------------------------------------------------------------ //
describe('POST /api/auth/login', () => {
  const bcrypt = require('bcryptjs');

  beforeEach(() => query.mockReset());

  it('should return token on valid credentials (200)', async () => {
    const hash = await bcrypt.hash('Segura123', 10);
    query
      .mockResolvedValueOnce([{ id: 1, nombre: 'Juan', apellidos: 'Pérez',
        email: 'juan@clinica.com', password_hash: hash, activo: 1, rol: 'admin' }])
      .mockResolvedValueOnce({}); // audit log

    const res = await request(app).post('/api/auth/login').send({
      email: 'juan@clinica.com', password: 'Segura123',
    });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
  });

  it('should reject wrong password (401)', async () => {
    const hash = await bcrypt.hash('Segura123', 10);
    query
      .mockResolvedValueOnce([{ id: 1, nombre: 'Juan', apellidos: 'Pérez',
        email: 'juan@clinica.com', password_hash: hash, activo: 1, rol: 'admin' }])
      .mockResolvedValueOnce({}); // audit log

    const res = await request(app).post('/api/auth/login').send({
      email: 'juan@clinica.com', password: 'WrongPass1',
    });

    expect(res.status).toBe(401);
  });

  it('should reject unknown user (401)', async () => {
    query.mockResolvedValueOnce([]); // user not found

    const res = await request(app).post('/api/auth/login').send({
      email: 'noexiste@clinica.com', password: 'Segura123',
    });

    expect(res.status).toBe(401);
  });
});

// ------------------------------------------------------------------ //
// Auth – perfil
// ------------------------------------------------------------------ //
describe('GET /api/auth/perfil', () => {
  beforeEach(() => query.mockReset());

  it('should return user profile when authenticated (200)', async () => {
    query
      .mockResolvedValueOnce([{ id: 1, nombre: 'Juan', apellidos: 'Pérez',
        email: 'juan@clinica.com', activo: 1, rol_id: 1 }])   // authenticate middleware
      .mockResolvedValueOnce([{ id: 1, nombre: 'Juan', apellidos: 'Pérez',
        email: 'juan@clinica.com', creado_en: new Date(), rol: 'admin' }]); // perfil query

    const res = await request(app)
      .get('/api/auth/perfil')
      .set('Authorization', makeAuthHeader('admin'));

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('email', 'juan@clinica.com');
  });

  it('should reject unauthenticated requests (401)', async () => {
    const res = await request(app).get('/api/auth/perfil');
    expect(res.status).toBe(401);
  });
});

// ------------------------------------------------------------------ //
// Pacientes
// ------------------------------------------------------------------ //
describe('GET /api/pacientes', () => {
  beforeEach(() => query.mockReset());

  it('should list pacientes when user is admin (200)', async () => {
    // authenticate (user lookup) → role check → listar query
    query
      .mockResolvedValueOnce([{ id: 1, nombre: 'Admin', apellidos: 'User',
        email: 'admin@clinica.com', activo: 1, rol_id: 1 }])
      .mockResolvedValueOnce([{ nombre: 'admin' }])
      .mockResolvedValueOnce([{ id: 1, nombre: 'María', apellidos: 'López' }]);

    const res = await request(app)
      .get('/api/pacientes')
      .set('Authorization', makeAuthHeader('admin'));

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it('should reject unauthenticated requests (401)', async () => {
    const res = await request(app).get('/api/pacientes');
    expect(res.status).toBe(401);
  });
});

// ------------------------------------------------------------------ //
// 404
// ------------------------------------------------------------------ //
describe('Unknown routes', () => {
  it('should return 404', async () => {
    const res = await request(app).get('/api/ruta-inexistente');
    expect(res.status).toBe(404);
  });
});

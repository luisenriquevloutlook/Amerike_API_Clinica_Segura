// Unit tests for JWT utilities (no DB required)
const { generateToken, verifyToken } = require('../src/config/jwt');

// Set env before tests
process.env.JWT_SECRET = 'test_secret_key_for_unit_tests';
process.env.JWT_EXPIRES_IN = '1h';

describe('JWT utilities', () => {
  const payload = { id: 1, email: 'test@clinica.com', rol: 'admin' };

  it('should generate a valid token', () => {
    const token = generateToken(payload);
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3);
  });

  it('should verify and decode a valid token', () => {
    const token = generateToken(payload);
    const decoded = verifyToken(token);
    expect(decoded.id).toBe(payload.id);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.rol).toBe(payload.rol);
  });

  it('should throw on an invalid token', () => {
    expect(() => verifyToken('invalid.token.here')).toThrow();
  });

  it('should throw on a tampered token', () => {
    const token = generateToken(payload);
    const parts = token.split('.');
    parts[1] = Buffer.from(JSON.stringify({ id: 99, email: 'hacker@evil.com' })).toString('base64');
    expect(() => verifyToken(parts.join('.'))).toThrow();
  });
});

const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET || 'change_me_in_production';
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

/**
 * Generate a signed JWT for a user.
 * @param {{ id: number, email: string, rol: string }} payload
 * @returns {string} signed token
 */
const generateToken = (payload) =>
  jwt.sign(payload, SECRET, { expiresIn: EXPIRES_IN, algorithm: 'HS256' });

/**
 * Verify and decode a JWT.
 * @param {string} token
 * @returns {object} decoded payload
 */
const verifyToken = (token) => jwt.verify(token, SECRET, { algorithms: ['HS256'] });

module.exports = { generateToken, verifyToken };

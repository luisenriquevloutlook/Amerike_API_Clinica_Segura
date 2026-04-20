const bcrypt = require('bcryptjs');
const { query } = require('../config/database');
const { generateToken } = require('../config/jwt');
const { log } = require('../utils/audit');

const SALT_ROUNDS = 12;

/**
 * POST /api/auth/registro
 * Register a new user.
 */
const registro = async (req, res) => {
  try {
    const { nombre_usuario, nombre, apellidos, email, password, rol_id = 4 } = req.body;

    const existing = await query(
      'SELECT id FROM usuarios WHERE email = ? OR nombre_usuario = ?',
      [email, nombre_usuario]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'El correo o nombre de usuario ya está registrado' });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await query(
      'INSERT INTO usuarios (nombre_usuario, nombre, apellidos, email, password_hash, rol_id) VALUES (?, ?, ?, ?, ?, ?)',
      [nombre_usuario, nombre, apellidos, email, password_hash, rol_id]
    );

    await log({ accion: 'REGISTRO', tabla: 'usuarios', registroId: result.insertId, ip: req.ip });

    return res.status(201).json({ mensaje: 'Usuario registrado exitosamente', id: result.insertId });
  } catch (err) {
    console.error('[Auth] Error en registro:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * POST /api/auth/login
 * Authenticate a user and return a JWT.
 * Accepts either { usuario, password } or { email, password }.
 */
const login = async (req, res) => {
  try {
    const { email, usuario, password } = req.body;
    const credential = usuario || email;

    if (!credential) {
      return res.status(422).json({ error: 'Se requiere usuario o correo electrónico' });
    }

    // Accept login by username OR email (parameterized — no SQL injection risk)
    const [user] = await query(
      `SELECT u.id, u.nombre, u.apellidos, u.email, u.nombre_usuario,
              u.password_hash, u.activo, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.nombre_usuario = ? OR u.email = ?`,
      [credential, credential]
    );

    if (!user) {
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    if (!user.activo) {
      return res.status(403).json({ error: 'Cuenta desactivada. Contacte al administrador' });
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      await log({ accion: 'LOGIN_FALLIDO', tabla: 'usuarios', registroId: user.id, ip: req.ip });
      return res.status(401).json({ error: 'Credenciales inválidas' });
    }

    const token = generateToken({ id: user.id, email: user.email, rol: user.rol });

    await log({ usuarioId: user.id, accion: 'LOGIN', tabla: 'usuarios', registroId: user.id, ip: req.ip });

    return res.json({
      mensaje: 'Autenticación exitosa',
      token,
      usuario: {
        id: user.id,
        nombre_usuario: user.nombre_usuario,
        nombre: user.nombre,
        apellidos: user.apellidos,
        email: user.email,
        rol: user.rol,
      },
    });
  } catch (err) {
    console.error('[Auth] Error en login:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * GET /api/auth/perfil
 * Return the authenticated user's profile.
 */
const perfil = async (req, res) => {
  try {
    const [user] = await query(
      `SELECT u.id, u.nombre, u.apellidos, u.email, u.creado_en, r.nombre AS rol
       FROM usuarios u
       JOIN roles r ON r.id = u.rol_id
       WHERE u.id = ?`,
      [req.user.id]
    );

    if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
    return res.json(user);
  } catch (err) {
    console.error('[Auth] Error en perfil:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { registro, login, perfil };

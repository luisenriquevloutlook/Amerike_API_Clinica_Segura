const { verifyToken } = require('../config/jwt');
const { query } = require('../config/database');

/**
 * Authenticate requests via Bearer JWT.
 */
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticación requerido' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    const [user] = await query(
      'SELECT id, nombre, apellidos, email, rol_id, activo FROM usuarios WHERE id = ?',
      [decoded.id]
    );

    if (!user || !user.activo) {
      return res.status(401).json({ error: 'Usuario inactivo o no encontrado' });
    }

    req.user = user;
    next();
  } catch (err) {
    console.error('[Auth] Token verification failed:', err.message);
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
};

/**
 * Authorize by role names.
 * @param {...string} roles - allowed role names
 */
const authorize = (...roles) =>
  async (req, res, next) => {
    try {
      const [role] = await query('SELECT nombre FROM roles WHERE id = ?', [req.user.rol_id]);
      if (!role || !roles.includes(role.nombre)) {
        return res.status(403).json({ error: 'No tiene permisos para esta acción' });
      }
      req.user.rol = role.nombre;
      next();
    } catch (err) {
      console.error('[Auth] Role verification failed:', err.message);
      return res.status(500).json({ error: 'Error al verificar permisos' });
    }
  };

module.exports = { authenticate, authorize };

const { query } = require('../config/database');

/**
 * Log sensitive actions to the auditoria table.
 * @param {{ usuarioId?: number, accion: string, tabla: string, registroId?: number, ip?: string, detalles?: object }} opts
 */
const log = async ({ usuarioId = null, accion, tabla, registroId = null, ip = null, detalles = null }) => {
  try {
    await query(
      `INSERT INTO auditoria (usuario_id, accion, tabla, registro_id, ip_origen, detalles)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [usuarioId, accion, tabla, registroId, ip, detalles ? JSON.stringify(detalles) : null]
    );
  } catch (err) {
    console.error('[Auditoría] Error al registrar:', err.message);
  }
};

module.exports = { log };

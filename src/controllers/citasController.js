const { query } = require('../config/database');
const { log } = require('../utils/audit');

/**
 * GET /api/citas
 */
const listar = async (req, res) => {
  try {
    const { paciente_id, medico_id, estado, fecha } = req.query;
    let sql = `
      SELECT c.id, c.fecha_hora, c.motivo, c.estado, c.notas,
             p.id AS paciente_id, CONCAT(p.nombre, ' ', p.apellidos) AS paciente,
             m.id AS medico_id, CONCAT(u.nombre, ' ', u.apellidos) AS medico,
             e.nombre AS especialidad
      FROM citas c
      JOIN pacientes p ON p.id = c.paciente_id
      JOIN medicos m ON m.id = c.medico_id
      JOIN usuarios u ON u.id = m.usuario_id
      JOIN especialidades e ON e.id = m.especialidad_id
      WHERE 1 = 1`;
    const params = [];

    if (paciente_id) { sql += ' AND c.paciente_id = ?'; params.push(paciente_id); }
    if (medico_id)   { sql += ' AND c.medico_id = ?';   params.push(medico_id); }
    if (estado)      { sql += ' AND c.estado = ?';       params.push(estado); }
    if (fecha)       { sql += ' AND DATE(c.fecha_hora) = ?'; params.push(fecha); }

    sql += ' ORDER BY c.fecha_hora DESC';

    const citas = await query(sql, params);
    return res.json(citas);
  } catch (err) {
    console.error('[Citas] Error al listar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * GET /api/citas/:id
 */
const obtener = async (req, res) => {
  try {
    const [cita] = await query(
      `SELECT c.*, CONCAT(p.nombre, ' ', p.apellidos) AS paciente,
              CONCAT(u.nombre, ' ', u.apellidos) AS medico
       FROM citas c
       JOIN pacientes p ON p.id = c.paciente_id
       JOIN medicos m ON m.id = c.medico_id
       JOIN usuarios u ON u.id = m.usuario_id
       WHERE c.id = ?`,
      [req.params.id]
    );
    if (!cita) return res.status(404).json({ error: 'Cita no encontrada' });
    return res.json(cita);
  } catch (err) {
    console.error('[Citas] Error al obtener:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * POST /api/citas
 */
const crear = async (req, res) => {
  try {
    const { paciente_id, medico_id, fecha_hora, motivo, notas } = req.body;

    const result = await query(
      `INSERT INTO citas (paciente_id, medico_id, fecha_hora, motivo, notas)
       VALUES (?, ?, ?, ?, ?)`,
      [paciente_id, medico_id, fecha_hora, motivo, notas || null]
    );

    await log({
      usuarioId: req.user.id, accion: 'CREAR', tabla: 'citas',
      registroId: result.insertId, ip: req.ip,
    });

    return res.status(201).json({ mensaje: 'Cita creada exitosamente', id: result.insertId });
  } catch (err) {
    console.error('[Citas] Error al crear:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * PUT /api/citas/:id
 */
const actualizar = async (req, res) => {
  try {
    const { fecha_hora, motivo, estado, notas } = req.body;

    const [existing] = await query('SELECT id FROM citas WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Cita no encontrada' });

    await query(
      `UPDATE citas SET fecha_hora = ?, motivo = ?, estado = ?, notas = ? WHERE id = ?`,
      [fecha_hora, motivo, estado, notas || null, req.params.id]
    );

    await log({
      usuarioId: req.user.id, accion: 'ACTUALIZAR', tabla: 'citas',
      registroId: req.params.id, ip: req.ip,
    });

    return res.json({ mensaje: 'Cita actualizada exitosamente' });
  } catch (err) {
    console.error('[Citas] Error al actualizar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * DELETE /api/citas/:id  (only cancel, not hard delete)
 */
const cancelar = async (req, res) => {
  try {
    const [existing] = await query('SELECT id, estado FROM citas WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Cita no encontrada' });
    if (existing.estado === 'cancelada') {
      return res.status(409).json({ error: 'La cita ya está cancelada' });
    }

    await query("UPDATE citas SET estado = 'cancelada' WHERE id = ?", [req.params.id]);

    await log({
      usuarioId: req.user.id, accion: 'CANCELAR', tabla: 'citas',
      registroId: req.params.id, ip: req.ip,
    });

    return res.json({ mensaje: 'Cita cancelada exitosamente' });
  } catch (err) {
    console.error('[Citas] Error al cancelar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { listar, obtener, crear, actualizar, cancelar };

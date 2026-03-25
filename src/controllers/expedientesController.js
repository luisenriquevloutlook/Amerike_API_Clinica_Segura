const { query } = require('../config/database');
const { log } = require('../utils/audit');

/**
 * GET /api/expedientes
 */
const listar = async (req, res) => {
  try {
    const { paciente_id, medico_id } = req.query;
    let sql = `
      SELECT ex.id, ex.diagnostico, ex.tratamiento, ex.observaciones, ex.fecha_consulta,
             CONCAT(p.nombre, ' ', p.apellidos) AS paciente,
             CONCAT(u.nombre, ' ', u.apellidos) AS medico,
             ex.cita_id
      FROM expedientes ex
      JOIN pacientes p ON p.id = ex.paciente_id
      JOIN medicos m ON m.id = ex.medico_id
      JOIN usuarios u ON u.id = m.usuario_id
      WHERE 1 = 1`;
    const params = [];

    if (paciente_id) { sql += ' AND ex.paciente_id = ?'; params.push(paciente_id); }
    if (medico_id)   { sql += ' AND ex.medico_id = ?';   params.push(medico_id); }

    sql += ' ORDER BY ex.fecha_consulta DESC';

    const expedientes = await query(sql, params);
    return res.json(expedientes);
  } catch (err) {
    console.error('[Expedientes] Error al listar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * GET /api/expedientes/:id
 */
const obtener = async (req, res) => {
  try {
    const [expediente] = await query(
      `SELECT ex.*, CONCAT(p.nombre, ' ', p.apellidos) AS paciente,
              CONCAT(u.nombre, ' ', u.apellidos) AS medico
       FROM expedientes ex
       JOIN pacientes p ON p.id = ex.paciente_id
       JOIN medicos m ON m.id = ex.medico_id
       JOIN usuarios u ON u.id = m.usuario_id
       WHERE ex.id = ?`,
      [req.params.id]
    );
    if (!expediente) return res.status(404).json({ error: 'Expediente no encontrado' });
    return res.json(expediente);
  } catch (err) {
    console.error('[Expedientes] Error al obtener:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * POST /api/expedientes
 */
const crear = async (req, res) => {
  try {
    const { paciente_id, medico_id, cita_id, diagnostico, tratamiento, observaciones, fecha_consulta } = req.body;

    const result = await query(
      `INSERT INTO expedientes
         (paciente_id, medico_id, cita_id, diagnostico, tratamiento, observaciones, fecha_consulta)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [paciente_id, medico_id, cita_id || null, diagnostico, tratamiento,
       observaciones || null, fecha_consulta || new Date()]
    );

    await log({
      usuarioId: req.user.id, accion: 'CREAR', tabla: 'expedientes',
      registroId: result.insertId, ip: req.ip,
    });

    return res.status(201).json({ mensaje: 'Expediente creado exitosamente', id: result.insertId });
  } catch (err) {
    console.error('[Expedientes] Error al crear:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * PUT /api/expedientes/:id
 */
const actualizar = async (req, res) => {
  try {
    const { diagnostico, tratamiento, observaciones } = req.body;

    const [existing] = await query('SELECT id FROM expedientes WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Expediente no encontrado' });

    await query(
      `UPDATE expedientes SET diagnostico = ?, tratamiento = ?, observaciones = ? WHERE id = ?`,
      [diagnostico, tratamiento, observaciones || null, req.params.id]
    );

    await log({
      usuarioId: req.user.id, accion: 'ACTUALIZAR', tabla: 'expedientes',
      registroId: req.params.id, ip: req.ip,
    });

    return res.json({ mensaje: 'Expediente actualizado exitosamente' });
  } catch (err) {
    console.error('[Expedientes] Error al actualizar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { listar, obtener, crear, actualizar };

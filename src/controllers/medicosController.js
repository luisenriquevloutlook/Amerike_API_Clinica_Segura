const { query } = require('../config/database');
const { log } = require('../utils/audit');

/**
 * GET /api/medicos
 */
const listar = async (req, res) => {
  try {
    const medicos = await query(
      `SELECT m.id, u.nombre, u.apellidos, u.email, m.cedula_profesional,
              e.nombre AS especialidad, m.consultorio, m.activo
       FROM medicos m
       JOIN usuarios u ON u.id = m.usuario_id
       JOIN especialidades e ON e.id = m.especialidad_id
       ORDER BY u.apellidos, u.nombre`
    );
    return res.json(medicos);
  } catch (err) {
    console.error('[Médicos] Error al listar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * GET /api/medicos/:id
 */
const obtener = async (req, res) => {
  try {
    const [medico] = await query(
      `SELECT m.id, u.nombre, u.apellidos, u.email, u.creado_en,
              m.cedula_profesional, e.nombre AS especialidad, m.consultorio, m.activo
       FROM medicos m
       JOIN usuarios u ON u.id = m.usuario_id
       JOIN especialidades e ON e.id = m.especialidad_id
       WHERE m.id = ?`,
      [req.params.id]
    );
    if (!medico) return res.status(404).json({ error: 'Médico no encontrado' });
    return res.json(medico);
  } catch (err) {
    console.error('[Médicos] Error al obtener:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * POST /api/medicos
 * Requires: usuario_id, cedula_profesional, especialidad_id, consultorio
 */
const crear = async (req, res) => {
  try {
    const { usuario_id, cedula_profesional, especialidad_id, consultorio } = req.body;

    const result = await query(
      `INSERT INTO medicos (usuario_id, cedula_profesional, especialidad_id, consultorio)
       VALUES (?, ?, ?, ?)`,
      [usuario_id, cedula_profesional, especialidad_id, consultorio || null]
    );

    await log({
      usuarioId: req.user.id, accion: 'CREAR', tabla: 'medicos',
      registroId: result.insertId, ip: req.ip,
    });

    return res.status(201).json({ mensaje: 'Médico creado exitosamente', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Cédula profesional o usuario ya registrado' });
    }
    console.error('[Médicos] Error al crear:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * PUT /api/medicos/:id
 */
const actualizar = async (req, res) => {
  try {
    const { cedula_profesional, especialidad_id, consultorio, activo } = req.body;

    const [existing] = await query('SELECT id FROM medicos WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Médico no encontrado' });

    await query(
      `UPDATE medicos
       SET cedula_profesional = ?, especialidad_id = ?, consultorio = ?, activo = ?
       WHERE id = ?`,
      [cedula_profesional, especialidad_id, consultorio || null,
       activo !== undefined ? activo : 1, req.params.id]
    );

    await log({
      usuarioId: req.user.id, accion: 'ACTUALIZAR', tabla: 'medicos',
      registroId: req.params.id, ip: req.ip,
    });

    return res.json({ mensaje: 'Médico actualizado exitosamente' });
  } catch (err) {
    console.error('[Médicos] Error al actualizar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { listar, obtener, crear, actualizar };

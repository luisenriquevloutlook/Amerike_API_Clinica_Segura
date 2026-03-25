const { query } = require('../config/database');
const { log } = require('../utils/audit');

/**
 * GET /api/pacientes
 */
const listar = async (req, res) => {
  try {
    const pacientes = await query(
      `SELECT id, nombre, apellidos, fecha_nacimiento, genero, curp,
              telefono, email, tipo_sangre, creado_en
       FROM pacientes
       ORDER BY apellidos, nombre`
    );
    return res.json(pacientes);
  } catch (err) {
    console.error('[Pacientes] Error al listar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * GET /api/pacientes/:id
 */
const obtener = async (req, res) => {
  try {
    const [paciente] = await query(
      `SELECT p.*, u.email AS email_usuario
       FROM pacientes p
       LEFT JOIN usuarios u ON u.id = p.usuario_id
       WHERE p.id = ?`,
      [req.params.id]
    );
    if (!paciente) return res.status(404).json({ error: 'Paciente no encontrado' });
    return res.json(paciente);
  } catch (err) {
    console.error('[Pacientes] Error al obtener:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * POST /api/pacientes
 */
const crear = async (req, res) => {
  try {
    const {
      nombre, apellidos, fecha_nacimiento, genero, curp,
      telefono, email, direccion, tipo_sangre, alergias, usuario_id,
    } = req.body;

    const result = await query(
      `INSERT INTO pacientes
         (nombre, apellidos, fecha_nacimiento, genero, curp, telefono, email, direccion, tipo_sangre, alergias, usuario_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [nombre, apellidos, fecha_nacimiento, genero, curp, telefono, email,
       direccion, tipo_sangre || null, alergias || null, usuario_id || null]
    );

    await log({
      usuarioId: req.user.id, accion: 'CREAR', tabla: 'pacientes',
      registroId: result.insertId, ip: req.ip,
    });

    return res.status(201).json({ mensaje: 'Paciente creado exitosamente', id: result.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'El CURP ya está registrado' });
    }
    console.error('[Pacientes] Error al crear:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * PUT /api/pacientes/:id
 */
const actualizar = async (req, res) => {
  try {
    const {
      nombre, apellidos, fecha_nacimiento, genero, telefono,
      email, direccion, tipo_sangre, alergias,
    } = req.body;

    const [existing] = await query('SELECT id FROM pacientes WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Paciente no encontrado' });

    await query(
      `UPDATE pacientes
       SET nombre = ?, apellidos = ?, fecha_nacimiento = ?, genero = ?,
           telefono = ?, email = ?, direccion = ?, tipo_sangre = ?, alergias = ?
       WHERE id = ?`,
      [nombre, apellidos, fecha_nacimiento, genero, telefono,
       email, direccion, tipo_sangre || null, alergias || null, req.params.id]
    );

    await log({
      usuarioId: req.user.id, accion: 'ACTUALIZAR', tabla: 'pacientes',
      registroId: req.params.id, ip: req.ip,
    });

    return res.json({ mensaje: 'Paciente actualizado exitosamente' });
  } catch (err) {
    console.error('[Pacientes] Error al actualizar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

/**
 * DELETE /api/pacientes/:id
 */
const eliminar = async (req, res) => {
  try {
    const [existing] = await query('SELECT id FROM pacientes WHERE id = ?', [req.params.id]);
    if (!existing) return res.status(404).json({ error: 'Paciente no encontrado' });

    await query('DELETE FROM pacientes WHERE id = ?', [req.params.id]);

    await log({
      usuarioId: req.user.id, accion: 'ELIMINAR', tabla: 'pacientes',
      registroId: req.params.id, ip: req.ip,
    });

    return res.json({ mensaje: 'Paciente eliminado exitosamente' });
  } catch (err) {
    console.error('[Pacientes] Error al eliminar:', err.message);
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
};

module.exports = { listar, obtener, crear, actualizar, eliminar };

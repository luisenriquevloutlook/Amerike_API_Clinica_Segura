-- ============================================================
-- Clínica Segura - Datos de Demostración
-- Materia: Seguridad en Bases de Datos | Amerike
--
-- Contraseñas de demo:
--   admin_demo  → Admin2024!
--   dr_demo     → Clinica2024!
--   recep_demo  → Recep2024!
-- ============================================================

USE clinica_segura;

-- ------------------------------------------------------------
-- Usuarios de demo
-- ------------------------------------------------------------
INSERT IGNORE INTO usuarios (nombre_usuario, nombre, apellidos, email, password_hash, rol_id) VALUES
  ('admin_demo',  'Administrador', 'Sistema',    'admin@clinicasegura.mx',
   '$2a$12$Btn64s9TESIuIk60AcqtHudILOamlaD0NiQr0rfURiGxFoS5AozYS', 1),  -- Admin2024!
  ('dr_demo',     'Carlos',        'Martínez',   'dr.martinez@clinicasegura.mx',
   '$2a$12$DWEwrfqUQZobJhmRHc15betb.Ee4wVMKsdv9UVEYAF46/fqUtugsq', 2),  -- Clinica2024!
  ('dr_lopez',    'Laura',         'López',      'dra.lopez@clinicasegura.mx',
   '$2a$12$DWEwrfqUQZobJhmRHc15betb.Ee4wVMKsdv9UVEYAF46/fqUtugsq', 2),  -- Clinica2024!
  ('recep_demo',  'Ana',           'García',     'recepcion@clinicasegura.mx',
   '$2a$12$smqi3Bd.lyNxXgoSdGWprOGsvuxLoc7EMXwr/uHk0aCFu.wFb5zZG', 3);  -- Recep2024!

-- ------------------------------------------------------------
-- Médicos de demo
-- ------------------------------------------------------------
INSERT IGNORE INTO medicos (usuario_id, cedula_profesional, especialidad_id, consultorio)
SELECT u.id, '1234567', 1, 'Consultorio 101'
FROM usuarios u WHERE u.nombre_usuario = 'dr_demo';

INSERT IGNORE INTO medicos (usuario_id, cedula_profesional, especialidad_id, consultorio)
SELECT u.id, '7654321', 2, 'Consultorio 202'
FROM usuarios u WHERE u.nombre_usuario = 'dr_lopez';

-- ------------------------------------------------------------
-- Pacientes de demo
-- ------------------------------------------------------------
INSERT IGNORE INTO pacientes
  (nombre, apellidos, fecha_nacimiento, genero, curp, telefono, email, direccion, tipo_sangre)
VALUES
  ('María',  'Rodríguez', '1990-05-14', 'F', 'RORM900514MDFDZR09', '5551112233',
   'maria.rodriguez@email.com', 'Av. Reforma 123, CDMX', 'O+'),
  ('José',   'Hernández', '1985-11-30', 'M', 'HEJO851130HDFRRZ01', '5554445566',
   'jose.hernandez@email.com',  'Calle Juárez 456, CDMX', 'A+'),
  ('Sofía',  'Torres',    '2000-03-22', 'F', 'TOSF000322MDFRRZ02', '5557778899',
   'sofia.torres@email.com',    'Col. Condesa 789, CDMX', 'B+');

-- ------------------------------------------------------------
-- Citas de demo (relativas a hoy, para que aparezcan en el portal)
-- ------------------------------------------------------------
INSERT IGNORE INTO citas (paciente_id, medico_id, fecha_hora, motivo, estado)
SELECT p.id, m.id,
       DATE_FORMAT(NOW() + INTERVAL 1 DAY, '%Y-%m-%d 09:00:00'),
       'Consulta de rutina', 'programada'
FROM pacientes p
JOIN medicos m JOIN usuarios u ON u.id = m.usuario_id
WHERE p.nombre = 'María' AND u.nombre_usuario = 'dr_demo'
LIMIT 1;

INSERT IGNORE INTO citas (paciente_id, medico_id, fecha_hora, motivo, estado)
SELECT p.id, m.id,
       DATE_FORMAT(NOW() + INTERVAL 2 DAY, '%Y-%m-%d 11:00:00'),
       'Seguimiento de tratamiento', 'programada'
FROM pacientes p
JOIN medicos m JOIN usuarios u ON u.id = m.usuario_id
WHERE p.nombre = 'José' AND u.nombre_usuario = 'dr_demo'
LIMIT 1;

INSERT IGNORE INTO citas (paciente_id, medico_id, fecha_hora, motivo, estado)
SELECT p.id, m.id,
       DATE_FORMAT(NOW() - INTERVAL 3 DAY, '%Y-%m-%d 10:00:00'),
       'Primera consulta', 'completada'
FROM pacientes p
JOIN medicos m JOIN usuarios u ON u.id = m.usuario_id
WHERE p.nombre = 'Sofía' AND u.nombre_usuario = 'dr_demo'
LIMIT 1;

-- ------------------------------------------------------------
-- Expediente de demo
-- ------------------------------------------------------------
INSERT IGNORE INTO expedientes (paciente_id, medico_id, cita_id, diagnostico, tratamiento, fecha_consulta)
SELECT p.id, m.id, c.id,
       'Faringitis aguda', 'Amoxicilina 500mg cada 8h por 7 días, reposo relativo',
       DATE_FORMAT(NOW() - INTERVAL 3 DAY, '%Y-%m-%d 10:30:00')
FROM pacientes p
JOIN medicos m JOIN usuarios u ON u.id = m.usuario_id
JOIN citas c ON c.paciente_id = p.id AND c.medico_id = m.id
WHERE p.nombre = 'Sofía' AND u.nombre_usuario = 'dr_demo'
LIMIT 1;

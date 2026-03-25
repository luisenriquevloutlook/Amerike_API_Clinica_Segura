-- Datos semilla para pruebas funcionales de la API Clinica Segura.
-- Ejecutar como superusuario o propietario de los esquemas/tablas.
-- Este script es idempotente: se puede ejecutar varias veces sin duplicar datos clave.

BEGIN;

-- 1) Medicos de prueba (necesarios para POST /consultas con id_medico valido)
INSERT INTO clinica_core.medicos (nombre, apellidos, especialidad, cedula_profesional)
VALUES
    ('Alejandro', 'Santos Rivera', 'Medicina Interna', 'CED-PRO-1001'),
    ('Lucia', 'Moreno Diaz', 'Pediatria', 'CED-PRO-1002')
ON CONFLICT (cedula_profesional) DO NOTHING;

-- 2) Pacientes de prueba (si no existen por CURP)
INSERT INTO clinica_core.pacientes (
    nombre,
    apellidos,
    fecha_nacimiento,
    curp,
    telefono,
    direccion,
    datos_sensibles
)
VALUES
(
    'Carlos Eduardo',
    'Ramirez Lopez',
    '1992-07-19',
    'RALC920719HDFMRR01',
    '555-222-3344',
    'Calle Norte 100, CDMX',
    '{"alergias":["ibuprofeno"],"antecedentes":{"hipertension":false},"notas":"Paciente de prueba para API."}'::jsonb
),
(
    'Ana Sofia',
    'Vega Perez',
    '1988-11-03',
    'VEPA881103MDFGRN02',
    '555-666-7788',
    'Av. Sur 250, CDMX',
    '{"alergias":[],"antecedentes":{"asma":true},"notas":"Paciente de prueba con control de asma."}'::jsonb
)
ON CONFLICT (curp) DO NOTHING;

-- 3) Citas medico-paciente (clave para autorizacion de GET /pacientes/{id})
WITH
m1 AS (
    SELECT id_medico
    FROM clinica_core.medicos
    WHERE cedula_profesional = 'CED-PRO-1001'
),
p1 AS (
    SELECT id_paciente
    FROM clinica_core.pacientes
    WHERE curp = 'RALC920719HDFMRR01'
),
p2 AS (
    SELECT id_paciente
    FROM clinica_core.pacientes
    WHERE curp = 'VEPA881103MDFGRN02'
)
INSERT INTO clinica_core.citas (id_paciente, id_medico, fecha, hora, estado)
SELECT p1.id_paciente, m1.id_medico, CURRENT_DATE - 2, TIME '09:00', 'completada'
FROM p1, m1
WHERE NOT EXISTS (
    SELECT 1
    FROM clinica_core.citas c
    WHERE c.id_paciente = p1.id_paciente
      AND c.id_medico = m1.id_medico
      AND c.fecha = CURRENT_DATE - 2
      AND c.hora = TIME '09:00'
);

WITH
m1 AS (
    SELECT id_medico
    FROM clinica_core.medicos
    WHERE cedula_profesional = 'CED-PRO-1001'
),
p2 AS (
    SELECT id_paciente
    FROM clinica_core.pacientes
    WHERE curp = 'VEPA881103MDFGRN02'
)
INSERT INTO clinica_core.citas (id_paciente, id_medico, fecha, hora, estado)
SELECT p2.id_paciente, m1.id_medico, CURRENT_DATE - 1, TIME '11:30', 'completada'
FROM p2, m1
WHERE NOT EXISTS (
    SELECT 1
    FROM clinica_core.citas c
    WHERE c.id_paciente = p2.id_paciente
      AND c.id_medico = m1.id_medico
      AND c.fecha = CURRENT_DATE - 1
      AND c.hora = TIME '11:30'
);

-- 4) Consultas ligadas a citas (permite probar GET /consultas y POST /recetas)
WITH base AS (
    SELECT
        c.id_cita,
        c.id_paciente,
        c.id_medico
    FROM clinica_core.citas c
    JOIN clinica_core.medicos m ON m.id_medico = c.id_medico
    WHERE m.cedula_profesional = 'CED-PRO-1001'
      AND c.fecha IN (CURRENT_DATE - 2, CURRENT_DATE - 1)
)
INSERT INTO clinica_core.consultas (id_cita, id_paciente, id_medico, motivo, diagnostico, tratamiento)
SELECT
    b.id_cita,
    b.id_paciente,
    b.id_medico,
    'Revision general',
    'Diagnostico de control',
    'Tratamiento de seguimiento'
FROM base b
WHERE NOT EXISTS (
    SELECT 1
    FROM clinica_core.consultas x
    WHERE x.id_cita = b.id_cita
);

-- 5) Recetas para las consultas creadas
INSERT INTO clinica_core.recetas (id_consulta, medicamentos)
SELECT
    c.id_consulta,
    '[{"nombre":"Paracetamol","dosis":"500mg","frecuencia":"cada 8 horas","dias":3}]'::jsonb
FROM clinica_core.consultas c
JOIN clinica_core.medicos m ON m.id_medico = c.id_medico
WHERE m.cedula_profesional = 'CED-PRO-1001'
  AND NOT EXISTS (
      SELECT 1
      FROM clinica_core.recetas r
      WHERE r.id_consulta = c.id_consulta
  );

-- 6) Eventos de auditoria de prueba para GET /auditoria
INSERT INTO clinica_auditoria.auditoria_eventos (usuario, rol, tabla, operacion, detalle)
SELECT
    'seed_script',
    'admin_sistema',
    'clinica_core.consultas',
    'INSERT',
    '{"origen":"seed_datos_prueba_clinica.sql","descripcion":"Carga inicial de datos de prueba"}'::jsonb
WHERE NOT EXISTS (
    SELECT 1
    FROM clinica_auditoria.auditoria_eventos a
    WHERE a.usuario = 'seed_script'
      AND a.operacion = 'INSERT'
      AND a.tabla = 'clinica_core.consultas'
);

COMMIT;

-- Consultas sugeridas de verificacion manual:
-- SELECT id_medico, nombre, apellidos, cedula_profesional FROM clinica_core.medicos ORDER BY id_medico;
-- SELECT id_paciente, nombre, apellidos, curp FROM clinica_core.pacientes ORDER BY id_paciente;
-- SELECT id_cita, id_paciente, id_medico, fecha, hora FROM clinica_core.citas ORDER BY id_cita DESC;
-- SELECT id_consulta, id_paciente, id_medico, fecha FROM clinica_core.consultas ORDER BY id_consulta DESC;
-- SELECT id_receta, id_consulta, fecha FROM clinica_core.recetas ORDER BY id_receta DESC;

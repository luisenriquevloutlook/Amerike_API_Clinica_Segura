-- ============================================================
-- Clínica Segura - Esquema de Base de Datos
-- Materia: Seguridad en Bases de Datos | Amerike
-- ============================================================

CREATE DATABASE IF NOT EXISTS clinica_segura
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE clinica_segura;

-- ------------------------------------------------------------
-- Tabla de Roles
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS roles (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre    VARCHAR(50) NOT NULL UNIQUE,
  creado_en TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO roles (nombre) VALUES ('admin'), ('medico'), ('recepcionista'), ('paciente');

-- ------------------------------------------------------------
-- Tabla de Usuarios (autenticación)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS usuarios (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre_usuario  VARCHAR(50)   NOT NULL UNIQUE,
  nombre          VARCHAR(100)  NOT NULL,
  apellidos       VARCHAR(100)  NOT NULL,
  email           VARCHAR(150)  NOT NULL UNIQUE,
  password_hash   VARCHAR(255)  NOT NULL,
  rol_id          INT UNSIGNED  NOT NULL,
  activo          TINYINT(1)    NOT NULL DEFAULT 1,
  creado_en       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles (id)
);

-- ------------------------------------------------------------
-- Tabla de Pacientes
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS pacientes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id      INT UNSIGNED  NULL,
  nombre          VARCHAR(100)  NOT NULL,
  apellidos       VARCHAR(100)  NOT NULL,
  fecha_nacimiento DATE         NOT NULL,
  genero          ENUM('M','F','Otro') NOT NULL,
  curp            VARCHAR(18)   NOT NULL UNIQUE,
  telefono        VARCHAR(20)   NOT NULL,
  email           VARCHAR(150)  NOT NULL,
  direccion       VARCHAR(255)  NOT NULL,
  tipo_sangre     VARCHAR(5)    NULL,
  alergias        TEXT          NULL,
  creado_en       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pacientes_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
);

-- ------------------------------------------------------------
-- Tabla de Especialidades Médicas
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS especialidades (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nombre    VARCHAR(100) NOT NULL UNIQUE,
  creado_en TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT IGNORE INTO especialidades (nombre) VALUES
  ('Medicina General'), ('Pediatría'), ('Cardiología'), ('Dermatología'),
  ('Ginecología'), ('Neurología'), ('Ortopedia'), ('Psiquiatría');

-- ------------------------------------------------------------
-- Tabla de Médicos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS medicos (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id       INT UNSIGNED  NOT NULL UNIQUE,
  cedula_profesional VARCHAR(20) NOT NULL UNIQUE,
  especialidad_id  INT UNSIGNED  NOT NULL,
  consultorio      VARCHAR(50)   NULL,
  activo           TINYINT(1)    NOT NULL DEFAULT 1,
  creado_en        TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_medicos_usuario      FOREIGN KEY (usuario_id)      REFERENCES usuarios      (id),
  CONSTRAINT fk_medicos_especialidad FOREIGN KEY (especialidad_id) REFERENCES especialidades (id)
);

-- ------------------------------------------------------------
-- Tabla de Citas
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS citas (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  paciente_id  INT UNSIGNED NOT NULL,
  medico_id    INT UNSIGNED NOT NULL,
  fecha_hora   DATETIME     NOT NULL,
  motivo       TEXT         NOT NULL,
  estado       ENUM('programada','completada','cancelada','no_asistio') NOT NULL DEFAULT 'programada',
  notas        TEXT         NULL,
  creado_en    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en TIMESTAMP  NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_citas_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes (id),
  CONSTRAINT fk_citas_medico   FOREIGN KEY (medico_id)   REFERENCES medicos   (id)
);

-- ------------------------------------------------------------
-- Tabla de Expedientes Médicos
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS expedientes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  paciente_id     INT UNSIGNED NOT NULL,
  cita_id         INT UNSIGNED NULL,
  medico_id       INT UNSIGNED NOT NULL,
  diagnostico     TEXT         NOT NULL,
  tratamiento     TEXT         NOT NULL,
  observaciones   TEXT         NULL,
  fecha_consulta  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  creado_en       TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  actualizado_en  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_expedientes_paciente FOREIGN KEY (paciente_id) REFERENCES pacientes (id),
  CONSTRAINT fk_expedientes_cita     FOREIGN KEY (cita_id)     REFERENCES citas     (id) ON DELETE SET NULL,
  CONSTRAINT fk_expedientes_medico   FOREIGN KEY (medico_id)   REFERENCES medicos   (id)
);

-- ------------------------------------------------------------
-- Tabla de Auditoría (registro de acciones sensibles)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS auditoria (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  usuario_id  INT UNSIGNED  NULL,
  accion      VARCHAR(100)  NOT NULL,
  tabla       VARCHAR(100)  NOT NULL,
  registro_id INT UNSIGNED  NULL,
  ip_origen   VARCHAR(45)   NULL,
  detalles    JSON          NULL,
  creado_en   TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_auditoria_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE SET NULL
);

-- ------------------------------------------------------------
-- Índices adicionales para rendimiento y seguridad
-- ------------------------------------------------------------
CREATE INDEX idx_citas_fecha        ON citas      (fecha_hora);
CREATE INDEX idx_citas_estado       ON citas      (estado);
CREATE INDEX idx_expedientes_fecha  ON expedientes (fecha_consulta);
CREATE INDEX idx_auditoria_accion   ON auditoria  (accion);
CREATE INDEX idx_auditoria_tabla    ON auditoria  (tabla);

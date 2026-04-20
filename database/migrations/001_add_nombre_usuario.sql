-- ============================================================
-- Migración 001: Agregar columna nombre_usuario a usuarios
-- Ejecutar solo si ya existe la base de datos sin este campo.
-- ============================================================

USE clinica_segura;

-- 1. Add column as nullable first to avoid constraint violations
ALTER TABLE usuarios
  ADD COLUMN nombre_usuario VARCHAR(50) NULL AFTER id;

-- 2. Populate from the email prefix for existing rows
UPDATE usuarios
SET nombre_usuario = LOWER(SUBSTRING_INDEX(email, '@', 1))
WHERE nombre_usuario IS NULL;

-- 3. Apply NOT NULL and UNIQUE once all rows have a value
ALTER TABLE usuarios
  MODIFY COLUMN nombre_usuario VARCHAR(50) NOT NULL,
  ADD UNIQUE INDEX idx_usuarios_nombre_usuario (nombre_usuario);

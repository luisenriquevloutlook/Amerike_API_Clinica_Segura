-- Ejecutar como superusuario o propietario de objetos.
-- Permisos para que api_user (rol_api) pueda operar los endpoints definidos.

GRANT CONNECT ON DATABASE clinica_segura TO rol_api;
GRANT CONNECT ON DATABASE clinica_segura TO api_user;

GRANT USAGE ON SCHEMA clinica_core TO rol_api;
GRANT USAGE ON SCHEMA clinica_auditoria TO rol_api;
GRANT USAGE ON SCHEMA clinica_logs TO rol_api;

GRANT USAGE ON SCHEMA clinica_core TO api_user;
GRANT USAGE ON SCHEMA clinica_auditoria TO api_user;
GRANT USAGE ON SCHEMA clinica_logs TO api_user;

GRANT SELECT ON clinica_core.pacientes TO rol_api;
GRANT SELECT ON clinica_core.citas TO rol_api;
GRANT SELECT ON clinica_core.consultas TO rol_api;
GRANT SELECT ON clinica_core.recetas TO rol_api;

GRANT SELECT ON clinica_core.pacientes TO api_user;
GRANT SELECT ON clinica_core.citas TO api_user;
GRANT SELECT ON clinica_core.consultas TO api_user;
GRANT SELECT ON clinica_core.recetas TO api_user;

GRANT INSERT ON clinica_core.consultas TO rol_api;
GRANT INSERT ON clinica_core.recetas TO rol_api;

GRANT INSERT ON clinica_core.consultas TO api_user;
GRANT INSERT ON clinica_core.recetas TO api_user;

GRANT SELECT ON clinica_auditoria.auditoria_eventos TO rol_api;
GRANT INSERT ON clinica_logs.logs_api TO rol_api;

GRANT SELECT ON clinica_auditoria.auditoria_eventos TO api_user;
GRANT INSERT ON clinica_logs.logs_api TO api_user;

-- Si usas SERIAL/BIGSERIAL, tambien necesitas secuencias para INSERT:
GRANT USAGE, SELECT ON SEQUENCE clinica_core.consultas_id_consulta_seq TO rol_api;
GRANT USAGE, SELECT ON SEQUENCE clinica_core.recetas_id_receta_seq TO rol_api;
GRANT USAGE, SELECT ON SEQUENCE clinica_logs.logs_api_id_log_seq TO rol_api;

GRANT USAGE, SELECT ON SEQUENCE clinica_core.consultas_id_consulta_seq TO api_user;
GRANT USAGE, SELECT ON SEQUENCE clinica_core.recetas_id_receta_seq TO api_user;
GRANT USAGE, SELECT ON SEQUENCE clinica_logs.logs_api_id_log_seq TO api_user;

# Clinica Segura API

API en FastAPI para conectarse a PostgreSQL usando el usuario tecnico `api_user`.

## Endpoints incluidos

- POST /login
- GET /pacientes/{id}
- GET /consultas/{id_paciente}
- POST /consultas
- POST /recetas
- GET /auditoria
- GET /health

## Requisitos

- Python 3.10+
- PostgreSQL con base `clinica_segura`

## Configuracion

1. Crear entorno virtual.
2. Instalar dependencias:

   pip install -r requirements.txt

3. Copiar `.env.example` como `.env` y ajustar valores si hace falta.

Variables por defecto:

- DB_HOST=localhost
- DB_PORT=5432
- DB_NAME=clinica_segura
- DB_USER=api_user
- DB_PASSWORD=ApiUser123!
- DB_SSLMODE=prefer
- API_HOST=127.0.0.1
- API_PORT=8000

## Ejecutar

uvicorn main:app --host 127.0.0.1 --port 8000 --reload

## Flujo de uso rapido

1. Consumir POST /login con body JSON, por ejemplo:

   {
     "username": "dr_santos",
     "role": "medico",
     "id_medico": 1
   }

2. Tomar `access_token` de la respuesta.
3. Enviar header:

   Authorization: Bearer <access_token>

4. Consumir los demas endpoints.

## Nota importante de seguridad/permisos

El script de diseno original deja a `rol_api` con permisos muy limitados (catalogos/logs).
Para que los endpoints clinicos funcionen, ejecuta el script `grants_api_user.sql` incluido en esta carpeta.

Este endpoint mantiene validacion de roles a nivel API para que solo:

- Rol medico consulte y escriba su informacion clinica.
- Rol auditor consulte auditoria.

## Ejemplos de curl

Login:

curl -X POST http://127.0.0.1:8000/login \
  -H "Content-Type: application/json" \
  -d '{"username":"dr_santos","role":"medico","id_medico":1}'

Paciente:

curl http://127.0.0.1:8000/pacientes/1 \
  -H "Authorization: Bearer TOKEN"

Auditoria:

curl "http://127.0.0.1:8000/auditoria?limit=25" \
  -H "Authorization: Bearer TOKEN_AUDITOR"

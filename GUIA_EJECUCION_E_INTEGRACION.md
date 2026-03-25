# Guia completa de ejecucion e integracion de la API Clinica Segura

## 1. Objetivo

Este documento explica como:

- Levantar la API localmente.
- Probar cada endpoint con un cliente como Postman.
- Ejecutar ejemplos con datos ficticios.
- Integrar la API en un sitio web o backend hecho en Python, Java o .NET.

La API corre sobre FastAPI y se conecta a PostgreSQL usando el usuario tecnico api_user.

## 2. Requisitos previos

- Python 3.10 o superior.
- PostgreSQL con la base clinica_segura creada.
- Scripts de seguridad y datos ya ejecutados:
  - grants_api_user.sql
  - seed_datos_prueba_clinica.sql
- Dependencias instaladas desde requirements.txt.

## 3. Configuracion de entorno

1. Ubicate en la carpeta API.
2. Crea y activa un entorno virtual (si no existe).
3. Instala dependencias:

```bash
pip install -r requirements.txt
```

4. Copia .env.example a .env y revisa valores.

Ejemplo de variables:

```env
DB_HOST=localhost
DB_PORT=5432
DB_NAME=clinica_segura
DB_USER=api_user
DB_PASSWORD=ApiUser123!
DB_SSLMODE=prefer
API_ENV=development
API_HOST=127.0.0.1
API_PORT=8000
```

## 4. Levantar la API

Ejecuta:

```bash
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Verificacion rapida:

- URL health: http://127.0.0.1:8000/health
- Respuesta esperada:

```json
{"status":"ok"}
```

## 5. Flujo general de autenticacion

Importante: POST /login NO usa header Authorization.

1. Llama a POST /login con body JSON para obtener access_token.
2. Copia el access_token de la respuesta.
3. Usa ese access_token en el header Authorization para endpoints protegidos.

Valor correcto del header en endpoints protegidos:

Bearer TU_ACCESS_TOKEN

Ejemplo correcto de POST /login en Postman:

- Metodo: POST
- URL: http://127.0.0.1:8000/login
- Headers:
  - Content-Type: application/json
- Body (raw, JSON):

```json
{
  "username": "dr_demo",
  "role": "medico",
  "id_medico": 1
}
```

Respuesta esperada de login:

```json
{
  "access_token": "TOKEN_GENERADO",
  "token_type": "bearer",
  "role": "medico",
  "id_medico": 1
}
```

Luego, para endpoints como GET /pacientes/{id} o POST /consultas:

- Header: Authorization
- Value: Bearer TOKEN_GENERADO

Nota: un ID de terminal (por ejemplo 77766ee2-86e2-4003-95bc-fcea8f9580cd) no es access_token de la API.

## 6. Configuracion recomendada en Postman

### 6.1 Crear entorno de variables

Crea un Environment llamado Clinica Segura Local con:

- base_url = http://127.0.0.1:8000
- token_medico = vacio
- token_auditor = vacio
- id_paciente = 3
- id_medico = 1
- id_consulta = vacio

### 6.2 Header de autorizacion

Para requests protegidos:

- Key: Authorization
- Value: Bearer {{token_medico}} o Bearer {{token_auditor}}

### 6.3 Guardar token automaticamente en Postman

En la pestana Tests del request de login medico:

```javascript
const jsonData = pm.response.json();
pm.environment.set("token_medico", jsonData.access_token);
```

En login auditor:

```javascript
const jsonData = pm.response.json();
pm.environment.set("token_auditor", jsonData.access_token);
```

## 7. Endpoints con ejemplos ficticios

## 7.1 GET /health

- Metodo: GET
- URL: {{base_url}}/health
- Auth: no requerida

Respuesta esperada:

```json
{"status":"ok"}
```

## 7.2 POST /login

- Metodo: POST
- URL: {{base_url}}/login
- Auth: no requerida
- Body JSON para medico:

```json
{
  "username": "dr_demo",
  "role": "medico",
  "id_medico": 1
}
```

- Body JSON para auditor:

```json
{
  "username": "aud_demo",
  "role": "auditor"
}
```

Respuesta ejemplo:

```json
{
  "access_token": "TOKEN_GENERADO",
  "token_type": "bearer",
  "role": "medico",
  "id_medico": 1
}
```

## 7.3 GET /pacientes/{id_paciente}

- Metodo: GET
- URL: {{base_url}}/pacientes/{{id_paciente}}
- Auth: Bearer token medico

Notas:

- Solo regresa 200 si el medico del token tiene relacion con el paciente via citas.
- Si no hay relacion, responde 403.

Respuesta 200 ejemplo:

```json
{
  "id_paciente": 3,
  "nombre": "Carlos Eduardo",
  "apellidos": "Ramirez Lopez",
  "fecha_nacimiento": "1992-07-19",
  "curp": "RALC920719HDFMRR01",
  "telefono": "555-222-3344",
  "direccion": "Calle Norte 100, CDMX",
  "datos_sensibles": {
    "alergias": ["ibuprofeno"],
    "antecedentes": {"hipertension": false},
    "notas": "Paciente de prueba para API."
  },
  "fecha_registro": "2026-03-25T00:00:00"
}
```

Respuesta 403 ejemplo:

```json
{"detail":"El medico no tiene permisos sobre este paciente."}
```

## 7.4 GET /consultas/{id_paciente}

- Metodo: GET
- URL: {{base_url}}/consultas/{{id_paciente}}
- Auth: Bearer token medico o auditor

Respuesta ejemplo:

```json
{
  "total": 2,
  "consultas": [
    {
      "id_consulta": 8,
      "id_cita": null,
      "id_paciente": 3,
      "id_medico": 1,
      "fecha": "2026-03-25T17:49:54.000000",
      "motivo": "Prueba final post-grants",
      "diagnostico": "DX final",
      "tratamiento": "TX final"
    }
  ]
}
```

## 7.5 POST /consultas

- Metodo: POST
- URL: {{base_url}}/consultas
- Auth: Bearer token medico
- Body JSON:

```json
{
  "id_cita": null,
  "id_paciente": 3,
  "motivo": "Control trimestral",
  "diagnostico": "Migraña leve",
  "tratamiento": "Paracetamol 500mg"
}
```

Respuesta 200 ejemplo:

```json
{
  "message": "Consulta creada correctamente.",
  "id_consulta": 9,
  "fecha": "2026-03-25T18:10:11.000000"
}
```

Tip para Postman (Tests): guardar id_consulta

```javascript
const jsonData = pm.response.json();
pm.environment.set("id_consulta", jsonData.id_consulta);
```

## 7.6 POST /recetas

- Metodo: POST
- URL: {{base_url}}/recetas
- Auth: Bearer token medico
- Body JSON:

```json
{
  "id_consulta": {{id_consulta}},
  "medicamentos": [
    {
      "nombre": "Paracetamol",
      "dosis": "500mg",
      "frecuencia": "cada 8 horas",
      "dias": 3
    },
    {
      "nombre": "Omeprazol",
      "dosis": "20mg",
      "frecuencia": "cada 24 horas",
      "dias": 5
    }
  ]
}
```

Respuesta 200 ejemplo:

```json
{
  "message": "Receta creada correctamente.",
  "id_receta": 4,
  "fecha": "2026-03-25T18:10:20.000000"
}
```

## 7.7 GET /auditoria

- Metodo: GET
- URL: {{base_url}}/auditoria?limit=5
- Auth: Bearer token auditor

Respuesta ejemplo:

```json
{
  "total": 1,
  "eventos": [
    {
      "id_evento": 1,
      "usuario": "seed_script",
      "rol": "admin_sistema",
      "tabla": "clinica_core.consultas",
      "operacion": "INSERT",
      "fecha_hora": "2026-03-25T17:40:00.000000",
      "detalle": {
        "origen": "seed_datos_prueba_clinica.sql",
        "descripcion": "Carga inicial de datos de prueba"
      }
    }
  ]
}
```

## 8. Orden sugerido de pruebas en Postman

1. GET /health
2. POST /login (medico)
3. GET /pacientes/{id_paciente}
4. GET /consultas/{id_paciente}
5. POST /consultas
6. POST /recetas
7. POST /login (auditor)
8. GET /auditoria

## 9. Integracion con un sitio web en Python, Java o .NET

En todos los stacks el patron recomendado es:

- El frontend web llama a tu backend del sitio.
- Tu backend del sitio consume esta API clinica.
- Nunca expongas credenciales ni logica sensible en el navegador.

## 9.1 Integracion desde Python

Ejemplo usando requests en Flask o Django backend:

```python
import requests

BASE_URL = "http://127.0.0.1:8000"

# 1) Login medico
login_resp = requests.post(
    f"{BASE_URL}/login",
    json={"username": "dr_web", "role": "medico", "id_medico": 1},
    timeout=10,
)
login_resp.raise_for_status()
token = login_resp.json()["access_token"]

headers = {"Authorization": f"Bearer {token}"}

# 2) Consultar paciente
pac_resp = requests.get(f"{BASE_URL}/pacientes/3", headers=headers, timeout=10)
if pac_resp.status_code == 200:
    paciente = pac_resp.json()
else:
    paciente = {"error": pac_resp.text}
```

Buenas practicas Python:

- Reutiliza una Session de requests.
- Aplica timeout y reintentos.
- Registra errores sin exponer detalles al usuario final.

## 9.2 Integracion desde Java

Ejemplo con Spring Boot y WebClient:

```java
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.web.reactive.function.client.WebClient;
import java.util.Map;

WebClient api = WebClient.builder()
    .baseUrl("http://127.0.0.1:8000")
    .build();

Map<String, Object> login = api.post()
    .uri("/login")
    .contentType(MediaType.APPLICATION_JSON)
    .bodyValue(Map.of("username", "dr_java", "role", "medico", "id_medico", 1))
    .retrieve()
    .bodyToMono(Map.class)
    .block();

String token = (String) login.get("access_token");

Map<String, Object> paciente = api.get()
    .uri("/pacientes/{id}", 3)
    .header(HttpHeaders.AUTHORIZATION, "Bearer " + token)
    .retrieve()
    .bodyToMono(Map.class)
    .block();
```

Buenas practicas Java:

- Centraliza cliente HTTP y manejo de errores.
- Usa circuit breaker o retries para resiliencia.
- Nunca hardcodear secretos.

## 9.3 Integracion desde .NET

Ejemplo con HttpClient en ASP.NET Core:

```csharp
using System.Net.Http.Headers;
using System.Net.Http.Json;

var client = new HttpClient
{
    BaseAddress = new Uri("http://127.0.0.1:8000")
};

var loginBody = new
{
    username = "dr_dotnet",
    role = "medico",
    id_medico = 1
};

var loginResponse = await client.PostAsJsonAsync("/login", loginBody);
loginResponse.EnsureSuccessStatusCode();
var loginData = await loginResponse.Content.ReadFromJsonAsync<Dictionary<string, object>>();
var token = loginData!["access_token"].ToString();

client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

var pacienteResponse = await client.GetAsync("/pacientes/3");
if (pacienteResponse.IsSuccessStatusCode)
{
    var paciente = await pacienteResponse.Content.ReadAsStringAsync();
}
else
{
    var error = await pacienteResponse.Content.ReadAsStringAsync();
}
```

Buenas practicas .NET:

- Usar IHttpClientFactory.
- Separar servicios de integracion por dominio.
- Registrar metadatos de errores, no datos sensibles.

## 10. Recomendaciones de seguridad para produccion

- Migrar de token simulado a JWT firmado y con expiracion.
- Aplicar HTTPS obligatorio.
- Restringir CORS al dominio del sitio web.
- Rotar credenciales de base de datos.
- Evitar logs con datos sensibles de pacientes.
- Agregar rate limiting por IP y por usuario.
- Considerar RLS en PostgreSQL para reforzar acceso por medico.

## 11. Solucion de problemas frecuentes

- Error 401 Token invalido o expirado:
  - Vuelve a ejecutar POST /login y actualiza el token.

- Error 403 El medico no tiene permisos sobre este paciente:
  - Verifica que exista relacion medico-paciente en clinica_core.citas.

- Error 500 al crear consulta:
  - Revisa que id_medico del token exista en clinica_core.medicos.

- Error 500 al crear receta:
  - Verifica permisos en clinica_core.recetas y secuencia.
  - Confirma que id_consulta pertenezca al medico autenticado.

- Error de conexion a base:
  - Verifica DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD en .env.

## 12. Checklist rapido de despliegue local

- Scripts SQL de estructura, permisos y seed aplicados.
- Variables de entorno correctas.
- API levantada con uvicorn.
- Pruebas de health, login, lectura y escritura exitosas.
- Integracion del backend web con manejo de errores y timeouts.

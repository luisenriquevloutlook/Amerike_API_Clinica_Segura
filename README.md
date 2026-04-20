# Clínica Segura — API REST

> Proyecto para la materia **Seguridad en Bases de Datos** | Universidad Amerike

API REST construida con **Node.js + Express + MySQL** que aplica las mejores prácticas de seguridad en bases de datos: consultas parametrizadas (prevención de SQL Injection), hashing de contraseñas, autenticación con JWT, control de acceso basado en roles y auditoría de acciones sensibles.

---

## Características de Seguridad

| Mecanismo | Implementación |
|---|---|
| SQL Injection | Consultas parametrizadas (`mysql2` con `?` placeholders) |
| Contraseñas | Hashing con `bcryptjs` (salt rounds = 12) |
| Autenticación | JWT firmado con HS256 |
| Autorización | RBAC (admin, médico, recepcionista, paciente) |
| Cabeceras HTTP | `helmet` (CSP, HSTS, X-Frame-Options…) |
| Rate Limiting | Global 100 req/15 min · Auth 10 req/15 min |
| Validación | `express-validator` en todas las entradas |
| Auditoría | Tabla `auditoria` con IP, usuario, acción y tabla afectada |

---

## Requisitos

- Node.js ≥ 18
- MySQL ≥ 8.0

---

## Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/luisenriquevloutlook/Amerike_API_Clinica_Segura.git
cd Amerike_API_Clinica_Segura

# 2. Instalar dependencias
npm install

# 3. Copiar variables de entorno
cp .env.example .env
# Editar .env con tus credenciales de MySQL y secretos

# 4. Crear la base de datos y cargar datos de demo
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seeds.sql

# 5. Iniciar en modo desarrollo
npm run dev
```

> **Base de datos existente sin `nombre_usuario`:** si ya corriste el schema anterior, aplica primero:
> `mysql -u root -p < database/migrations/001_add_nombre_usuario.sql`

---

## Portales Web

El servidor incluye portales web accesibles desde el mismo URL:

| Portal | URL | Credenciales de demo |
|---|---|---|
| 🏠 Inicio | `http://localhost:3000/` | — |
| 👨‍⚕️ Portal Médico | `http://localhost:3000/portal-medico.html` | `dr_demo` / `Clinica2024!` |
| 🗂️ Recepción | `http://localhost:3000/portal-recepcion.html` | `recep_demo` / `Recep2024!` |

**Usuarios de demo cargados por `seeds.sql`:**

| Usuario | Contraseña | Rol |
|---|---|---|
| `admin_demo` | `Admin2024!` | Administrador |
| `dr_demo` | `Clinica2024!` | Médico (Medicina General) |
| `dr_lopez` | `Clinica2024!` | Médico (Pediatría) |
| `recep_demo` | `Recep2024!` | Recepcionista |

---

## Variables de Entorno (`.env`)

```
PORT=3000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=tu_password
DB_NAME=clinica_segura

JWT_SECRET=clave_secreta_muy_larga_y_aleatoria
JWT_EXPIRES_IN=8h
```

---

## Endpoints

### Autenticación (`/api/auth`)

| Método | Ruta | Descripción | Auth |
|---|---|---|---|
| POST | `/api/auth/registro` | Registrar nuevo usuario | No |
| POST | `/api/auth/login` | Iniciar sesión (acepta `usuario` o `email` + contraseña) | No |
| GET | `/api/auth/perfil` | Ver perfil propio | Sí |

### Pacientes (`/api/pacientes`)

| Método | Ruta | Roles permitidos |
|---|---|---|
| GET | `/api/pacientes` | admin, médico, recepcionista |
| GET | `/api/pacientes/:id` | admin, médico, recepcionista |
| POST | `/api/pacientes` | admin, recepcionista |
| PUT | `/api/pacientes/:id` | admin, recepcionista |
| DELETE | `/api/pacientes/:id` | admin |

### Médicos (`/api/medicos`)

| Método | Ruta | Roles permitidos |
|---|---|---|
| GET | `/api/medicos` | Todos (autenticados) |
| GET | `/api/medicos/:id` | Todos (autenticados) |
| POST | `/api/medicos` | admin |
| PUT | `/api/medicos/:id` | admin |

### Citas (`/api/citas`)

| Método | Ruta | Roles permitidos |
|---|---|---|
| GET | `/api/citas` | admin, médico, recepcionista |
| GET | `/api/citas/:id` | admin, médico, recepcionista |
| POST | `/api/citas` | admin, recepcionista |
| PUT | `/api/citas/:id` | admin, recepcionista |
| DELETE | `/api/citas/:id` | admin, recepcionista (cancela) |

### Expedientes Médicos (`/api/expedientes`)

| Método | Ruta | Roles permitidos |
|---|---|---|
| GET | `/api/expedientes` | admin, médico |
| GET | `/api/expedientes/:id` | admin, médico |
| POST | `/api/expedientes` | admin, médico |
| PUT | `/api/expedientes/:id` | admin, médico |

---

## Ejemplo de uso

```bash
# Registro
curl -X POST http://localhost:3000/api/auth/registro \
  -H "Content-Type: application/json" \
  -d '{"nombre":"Ana","apellidos":"García","email":"ana@clinica.com","password":"Segura123"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"ana@clinica.com","password":"Segura123"}'

# Listar pacientes (con token)
curl http://localhost:3000/api/pacientes \
  -H "Authorization: Bearer <TOKEN>"
```

---

## Pruebas

```bash
npm test
```

---

## Estructura del Proyecto

```
.
├── database/
│   └── schema.sql          # DDL de la base de datos
├── src/
│   ├── app.js              # Punto de entrada de Express
│   ├── config/
│   │   ├── database.js     # Pool de conexiones MySQL
│   │   └── jwt.js          # Generación/verificación de tokens
│   ├── controllers/        # Lógica de negocio por entidad
│   ├── middlewares/
│   │   ├── auth.js         # authenticate + authorize
│   │   └── validate.js     # Manejo de errores de validación
│   ├── routes/             # Definición de rutas por entidad
│   └── utils/
│       └── audit.js        # Auditoría de acciones sensibles
└── tests/                  # Pruebas unitarias e integración
```

---

## Licencia

MIT

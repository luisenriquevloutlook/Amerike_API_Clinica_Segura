import hashlib
import os
import secrets
from contextlib import asynccontextmanager
from dataclasses import dataclass
from typing import Any, Dict, Literal, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, Header, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from psycopg.rows import dict_row
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool


load_dotenv()


class Settings(BaseModel):
    db_host: str = Field(default_factory=lambda: os.getenv("DB_HOST", "localhost"))
    db_port: int = Field(default_factory=lambda: int(os.getenv("DB_PORT", "5432")))
    db_name: str = Field(default_factory=lambda: os.getenv("DB_NAME", "clinica_segura"))
    db_user: str = Field(default_factory=lambda: os.getenv("DB_USER", "api_user"))
    db_password: str = Field(default_factory=lambda: os.getenv("DB_PASSWORD", "ApiUser123!"))
    db_sslmode: str = Field(default_factory=lambda: os.getenv("DB_SSLMODE", "prefer"))


settings = Settings()


def build_conninfo() -> str:
    return (
        f"host={settings.db_host} "
        f"port={settings.db_port} "
        f"dbname={settings.db_name} "
        f"user={settings.db_user} "
        f"password={settings.db_password} "
        f"sslmode={settings.db_sslmode}"
    )


@dataclass
class SessionData:
    username: str
    role: Literal["medico", "auditor", "api"]
    id_medico: Optional[int]


SESSION_STORE: Dict[str, SessionData] = {}


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def get_pool(request: Request) -> ConnectionPool:
    pool = getattr(request.app.state, "db_pool", None)
    if pool is None:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="No hay conexion activa a la base de datos.",
        )
    return pool


def get_current_session(
    authorization: str = Header(default="", alias="Authorization"),
) -> SessionData:
    if not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de acceso no enviado.",
        )

    token = authorization.removeprefix("Bearer ").strip()
    token_key = hash_token(token)
    session = SESSION_STORE.get(token_key)
    if session is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token invalido o expirado.",
        )
    return session


def require_roles(*allowed_roles: Literal["medico", "auditor", "api"]):
    def dependency(session: SessionData = Depends(get_current_session)) -> SessionData:
        if session.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No tienes permisos para este endpoint.",
            )
        return session

    return dependency


def raise_db_error() -> None:
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="Ocurrio un error al consultar la base de datos.",
    )


def log_api_event(pool: ConnectionPool, request: Request, detail: Dict[str, Any]) -> None:
    try:
        with pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO clinica_logs.logs_api (endpoint, metodo, ip, detalle)
                    VALUES (%s, %s, %s, %s)
                    """,
                    (
                        request.url.path,
                        request.method,
                        request.client.host if request.client else None,
                        Jsonb(detail),
                    ),
                )
            conn.commit()
    except Exception:
        # Silencioso a proposito: el fallo de log no debe romper la API.
        pass


class LoginRequest(BaseModel):
    username: str = Field(min_length=3, max_length=50)
    role: Literal["medico", "auditor", "api"]
    id_medico: Optional[int] = None


class LoginResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    id_medico: Optional[int] = None


class ConsultaCreate(BaseModel):
    id_cita: Optional[int] = None
    id_paciente: int
    motivo: Optional[str] = None
    diagnostico: Optional[str] = None
    tratamiento: Optional[str] = None


class RecetaCreate(BaseModel):
    id_consulta: int
    medicamentos: Any


@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.db_pool = ConnectionPool(
        conninfo=build_conninfo(),
        min_size=1,
        max_size=5,
        kwargs={"row_factory": dict_row},
    )
    try:
        yield
    finally:
        app.state.db_pool.close()


app = FastAPI(
    title="Clinica Segura API",
    version="1.0.0",
    description="API segura para clinica_segura usando api_user.",
    lifespan=lifespan,
)


@app.get("/health")
def healthcheck(pool: ConnectionPool = Depends(get_pool)) -> Dict[str, str]:
    try:
        with pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute("SELECT 1")
                cur.fetchone()
        return {"status": "ok"}
    except Exception:
        raise_db_error()


@app.post("/login", response_model=LoginResponse)
def login(payload: LoginRequest, request: Request) -> LoginResponse:
    if payload.role == "medico" and payload.id_medico is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="id_medico es obligatorio cuando el rol es medico.",
        )

    token = secrets.token_urlsafe(32)
    SESSION_STORE[hash_token(token)] = SessionData(
        username=payload.username,
        role=payload.role,
        id_medico=payload.id_medico,
    )

    pool = get_pool(request)
    log_api_event(pool, request, {"username": payload.username, "role": payload.role})

    return LoginResponse(
        access_token=token,
        role=payload.role,
        id_medico=payload.id_medico,
    )


@app.get("/pacientes/{id_paciente}")
def get_paciente(
    id_paciente: int,
    request: Request,
    session: SessionData = Depends(require_roles("medico")),
    pool: ConnectionPool = Depends(get_pool),
) -> Dict[str, Any]:
    try:
        with pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT 1
                    FROM clinica_core.citas
                    WHERE id_paciente = %s
                      AND id_medico = %s
                    LIMIT 1
                    """,
                    (id_paciente, session.id_medico),
                )
                allowed = cur.fetchone()
                if not allowed:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="El medico no tiene permisos sobre este paciente.",
                    )

                cur.execute(
                    """
                    SELECT id_paciente, nombre, apellidos, fecha_nacimiento, curp,
                           telefono, direccion, datos_sensibles, fecha_registro
                    FROM clinica_core.pacientes
                    WHERE id_paciente = %s
                    """,
                    (id_paciente,),
                )
                paciente = cur.fetchone()
                if paciente is None:
                    raise HTTPException(
                        status_code=status.HTTP_404_NOT_FOUND,
                        detail="Paciente no encontrado.",
                    )

        log_api_event(pool, request, {"usuario": session.username, "id_paciente": id_paciente})
        return paciente
    except HTTPException:
        raise
    except Exception:
        raise_db_error()


@app.get("/consultas/{id_paciente}")
def get_consultas(
    id_paciente: int,
    request: Request,
    session: SessionData = Depends(require_roles("medico", "auditor")),
    pool: ConnectionPool = Depends(get_pool),
) -> Dict[str, Any]:
    try:
        with pool.connection() as conn:
            with conn.cursor() as cur:
                if session.role == "medico":
                    cur.execute(
                        """
                        SELECT id_consulta, id_cita, id_paciente, id_medico, fecha,
                               motivo, diagnostico, tratamiento
                        FROM clinica_core.consultas
                        WHERE id_paciente = %s AND id_medico = %s
                        ORDER BY fecha DESC
                        """,
                        (id_paciente, session.id_medico),
                    )
                else:
                    cur.execute(
                        """
                        SELECT id_consulta, id_cita, id_paciente, id_medico, fecha,
                               motivo, diagnostico, tratamiento
                        FROM clinica_core.consultas
                        WHERE id_paciente = %s
                        ORDER BY fecha DESC
                        """,
                        (id_paciente,),
                    )
                filas = cur.fetchall()

        log_api_event(pool, request, {"usuario": session.username, "id_paciente": id_paciente})
        return {"total": len(filas), "consultas": filas}
    except Exception:
        raise_db_error()


@app.post("/consultas")
def crear_consulta(
    payload: ConsultaCreate,
    request: Request,
    session: SessionData = Depends(require_roles("medico")),
    pool: ConnectionPool = Depends(get_pool),
) -> Dict[str, Any]:
    try:
        with pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO clinica_core.consultas
                        (id_cita, id_paciente, id_medico, motivo, diagnostico, tratamiento)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    RETURNING id_consulta, fecha
                    """,
                    (
                        payload.id_cita,
                        payload.id_paciente,
                        session.id_medico,
                        payload.motivo,
                        payload.diagnostico,
                        payload.tratamiento,
                    ),
                )
                created = cur.fetchone()
            conn.commit()

        log_api_event(
            pool,
            request,
            {
                "usuario": session.username,
                "id_paciente": payload.id_paciente,
                "id_consulta": created["id_consulta"],
            },
        )
        return {
            "message": "Consulta creada correctamente.",
            "id_consulta": created["id_consulta"],
            "fecha": created["fecha"],
        }
    except Exception:
        raise_db_error()


@app.post("/recetas")
def crear_receta(
    payload: RecetaCreate,
    request: Request,
    session: SessionData = Depends(require_roles("medico")),
    pool: ConnectionPool = Depends(get_pool),
) -> Dict[str, Any]:
    try:
        with pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT 1
                    FROM clinica_core.consultas
                    WHERE id_consulta = %s
                      AND id_medico = %s
                    """,
                    (payload.id_consulta, session.id_medico),
                )
                owner = cur.fetchone()
                if not owner:
                    raise HTTPException(
                        status_code=status.HTTP_403_FORBIDDEN,
                        detail="Solo el medico responsable puede registrar recetas.",
                    )

                cur.execute(
                    """
                    INSERT INTO clinica_core.recetas (id_consulta, medicamentos)
                    VALUES (%s, %s)
                    RETURNING id_receta, fecha
                    """,
                    (payload.id_consulta, Jsonb(payload.medicamentos)),
                )
                receta = cur.fetchone()
            conn.commit()

        log_api_event(
            pool,
            request,
            {
                "usuario": session.username,
                "id_consulta": payload.id_consulta,
                "id_receta": receta["id_receta"],
            },
        )
        return {
            "message": "Receta creada correctamente.",
            "id_receta": receta["id_receta"],
            "fecha": receta["fecha"],
        }
    except HTTPException:
        raise
    except Exception:
        raise_db_error()


@app.get("/auditoria")
def get_auditoria(
    request: Request,
    limit: int = Query(default=50, ge=1, le=200),
    session: SessionData = Depends(require_roles("auditor")),
    pool: ConnectionPool = Depends(get_pool),
) -> Dict[str, Any]:
    try:
        with pool.connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT id_evento, usuario, rol, tabla, operacion, fecha_hora, detalle
                    FROM clinica_auditoria.auditoria_eventos
                    ORDER BY fecha_hora DESC
                    LIMIT %s
                    """,
                    (limit,),
                )
                eventos = cur.fetchall()

        log_api_event(pool, request, {"usuario": session.username, "limit": limit})
        return {"total": len(eventos), "eventos": eventos}
    except Exception:
        raise_db_error()

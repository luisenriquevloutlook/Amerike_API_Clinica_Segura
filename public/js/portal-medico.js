/* ============================================================
   Clínica Segura — Portal Médico (JS)
   ============================================================ */

'use strict';

const API_BASE = '';     // same origin — no absolute URL needed
const TOKEN_KEY = 'cs_token';
const USER_KEY  = 'cs_user';

// ── Helpers ──────────────────────────────────────────────────
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const show = el => el && el.classList.remove('section-hidden');
const hide = el => el && el.classList.add('section-hidden');

function saveSession(token, user) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}
function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}
function getToken() { return sessionStorage.getItem(TOKEN_KEY); }
function getUser()  {
  const raw = sessionStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}

function estadoBadge(estado) {
  const map = {
    programada:  ['badge-blue',   'Programada'],
    completada:  ['badge-green',  'Completada'],
    cancelada:   ['badge-red',    'Cancelada'],
    no_asistio:  ['badge-gray',   'No asistió'],
  };
  const [cls, label] = map[estado] || ['badge-gray', estado];
  return `<span class="badge ${cls}">${label}</span>`;
}

function fechaHora(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-MX', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

async function apiFetch(path, opts = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Error de servidor'), { status: res.status });
  return data;
}

// ── Login ─────────────────────────────────────────────────────
const loginSection   = $('#login-section');
const dashSection    = $('#dashboard-section');
const loginForm      = $('#login-form');
const loginError     = $('#login-error');
const loginBtn       = $('#login-btn');

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hide(loginError);
  loginBtn.disabled = true;
  loginBtn.textContent = 'Iniciando sesión…';

  const usuario  = $('#input-usuario').value.trim();
  const password = $('#input-password').value;

  try {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usuario, password }),
    });

    saveSession(data.token, data.usuario);
    renderDashboard(data.usuario);

  } catch (err) {
    loginError.textContent = err.message || 'No se pudo conectar con el servidor';
    show(loginError);
  } finally {
    loginBtn.disabled = false;
    loginBtn.textContent = 'Iniciar sesión';
  }
});

// ── Dashboard ─────────────────────────────────────────────────
async function renderDashboard(user) {
  hide(loginSection);
  show(dashSection);

  // Navbar user info
  $('#nav-user').textContent = `${user.nombre} ${user.apellidos} · ${user.rol}`;

  // Doctor info card
  $('#info-nombre').textContent    = `${user.nombre} ${user.apellidos}`;
  $('#info-usuario').textContent   = user.nombre_usuario;
  $('#info-rol').textContent       = user.rol;

  // Load médico profile to get ID & especialidad
  await loadMedicoInfo(user);

  // Load citas
  await loadCitas(user);
}

async function loadMedicoInfo(user) {
  try {
    // Use the profile endpoint which returns the authenticated user's médico record
    const medicos = await apiFetch('/api/medicos');
    // Match by email (returned by medicos endpoint) — more reliable than name strings
    const me = medicos.find(m => m.email === user.email);
    if (me) {
      $('#info-id').textContent           = `#${me.id}`;
      $('#info-especialidad').textContent = me.especialidad || '—';
      $('#info-consultorio').textContent  = me.consultorio  || '—';
      dashSection.dataset.medicoId = me.id;
    } else {
      $('#info-id').textContent = '—';
    }
  } catch {
    $('#info-id').textContent = '—';
  }
}

async function loadCitas(user) {
  const tbody = $('#citas-tbody');
  const empty = $('#citas-empty');
  const loader = $('#citas-loader');

  show(loader);
  hide(empty);
  tbody.innerHTML = '';

  try {
    const medicoId = dashSection.dataset.medicoId;
    const url = medicoId ? `/api/citas?medico_id=${medicoId}` : '/api/citas';
    const citas = await apiFetch(url);

    hide(loader);

    if (!citas.length) { show(empty); return; }

    citas.forEach(c => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${fechaHora(c.fecha_hora)}</td>
        <td>${c.paciente || '—'}</td>
        <td>${c.motivo || '—'}</td>
        <td>${estadoBadge(c.estado)}</td>
        <td>${c.notas || '<span style="color:var(--texto-sub)">Sin notas</span>'}</td>
      `;
      tbody.appendChild(tr);
    });

  } catch (err) {
    hide(loader);
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--rojo);padding:1rem">${err.message}</td></tr>`;
  }
}

// ── Logout ────────────────────────────────────────────────────
$('#btn-logout').addEventListener('click', () => {
  clearSession();
  hide(dashSection);
  show(loginSection);
  loginForm.reset();
  $('#input-usuario').focus();
});

// ── Restore session on reload ─────────────────────────────────
(function restoreSession() {
  const token = getToken();
  const user  = getUser();
  if (token && user) {
    renderDashboard(user);
  }
})();

'use strict';

const TOKEN_KEY = 'cs_recep_token';
const USER_KEY  = 'cs_recep_user';

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const show = el => el && el.classList.remove('section-hidden');
const hide = el => el && el.classList.add('section-hidden');

function saveSession(t, u) { sessionStorage.setItem(TOKEN_KEY, t); sessionStorage.setItem(USER_KEY, JSON.stringify(u)); }
function clearSession() { sessionStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(USER_KEY); }
function getToken() { return sessionStorage.getItem(TOKEN_KEY); }
function getUser()  { const r = sessionStorage.getItem(USER_KEY); return r ? JSON.parse(r) : null; }

function estadoBadge(e) {
  const m = { programada:['badge-blue','Programada'], completada:['badge-green','Completada'],
              cancelada:['badge-red','Cancelada'], no_asistio:['badge-gray','No asistió'] };
  const [c,l] = m[e] || ['badge-gray', e];
  return `<span class="badge ${c}">${l}</span>`;
}

function fechaHora(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-MX', {
    day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'
  });
}

async function apiFetch(path, opts = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(path, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Error de servidor'), { status: res.status });
  return data;
}

// ── Login ──
$('#login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#login-btn');
  hide($('#login-error'));
  btn.disabled = true;
  btn.textContent = 'Iniciando sesión…';

  try {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        usuario: $('#input-usuario').value.trim(),
        password: $('#input-password').value,
      }),
    });
    saveSession(data.token, data.usuario);
    renderDashboard(data.usuario);
  } catch (err) {
    const el = $('#login-error');
    el.textContent = err.message || 'No se pudo conectar con el servidor';
    show(el);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Iniciar sesión';
  }
});

async function renderDashboard(user) {
  hide($('#login-section'));
  show($('#dashboard-section'));
  $('#nav-user').textContent   = `${user.nombre} ${user.apellidos} · ${user.rol}`;
  $('#info-usuario').textContent = user.nombre_usuario;
  $('#info-nombre').textContent  = `${user.nombre} ${user.apellidos}`;
  $('#info-rol').textContent     = user.rol;
  await loadCitas();
}

async function loadCitas() {
  const tbody  = $('#citas-tbody');
  const empty  = $('#citas-empty');
  const loader = $('#citas-loader');
  show(loader); hide(empty); tbody.innerHTML = '';
  try {
    const citas = await apiFetch('/api/citas');
    hide(loader);
    if (!citas.length) { show(empty); return; }
    citas.forEach(c => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${fechaHora(c.fecha_hora)}</td><td>${c.paciente||'—'}</td>
        <td>${c.medico||'—'}</td><td>${c.motivo||'—'}</td><td>${estadoBadge(c.estado)}</td>`;
      tbody.appendChild(tr);
    });
  } catch (err) {
    hide(loader);
    tbody.innerHTML = `<tr><td colspan="5" style="color:var(--rojo);padding:1rem">${err.message}</td></tr>`;
  }
}

$('#btn-logout').addEventListener('click', () => {
  clearSession();
  hide($('#dashboard-section'));
  show($('#login-section'));
  $('#login-form').reset();
});

(function() {
  const token = getToken();
  const user  = getUser();
  if (token && user) renderDashboard(user);
})();

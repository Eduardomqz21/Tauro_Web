const AUTH_TOKEN_STORAGE_KEY = 'tauro_admin_token';
const notify = window.TauroSwal || null;

let sortDirections = {};

function sortTable(tableId, columnIndex) {
  const table = document.getElementById(tableId);
  const tbody = table.querySelector('tbody');
  const rows = Array.from(tbody.querySelectorAll('tr'));
  
  if (rows.length === 0 || rows[0].cells.length === 1) return;

  const key = `${tableId}-${columnIndex}`;
  sortDirections[key] = !sortDirections[key];
  const isAsc = sortDirections[key];

  rows.sort((a, b) => {
    const aText = a.children[columnIndex].textContent.trim();
    const bText = b.children[columnIndex].textContent.trim();
    
    const dateRegex = /^(\d{2})\/(\d{2})\/(\d{4})$/;
    if (dateRegex.test(aText) && dateRegex.test(bText)) {
        const aDate = new Date(aText.replace(dateRegex, '$3-$2-$1'));
        const bDate = new Date(bText.replace(dateRegex, '$3-$2-$1'));
        return isAsc ? aDate - bDate : bDate - aDate;
    }

    return isAsc ? aText.localeCompare(bText) : bText.localeCompare(aText);
  });

  rows.forEach(row => tbody.appendChild(row));
}

function getAuthToken() {
  return sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '';
}

function getCurrentAdminUser() {
  return sessionStorage.getItem('tauro_admin_usuario') || '';
}

function buildApiHeaders(extraHeaders = {}) {
  const headers = { ...extraHeaders };
  const token = getAuthToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const usuario = getCurrentAdminUser();
  if (usuario) headers['x-admin-usuario'] = usuario;
  return headers;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: buildApiHeaders(options.headers || {}),
  });

  if (response.status === 401) {
    sessionStorage.removeItem('tauro_admin_usuario');
    sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    window.location.href = '/';
    throw new Error('Sesión expirada o token inválido.');
  }

  return response;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date);
}

function getTrimmedValue(id) {
  return String(document.getElementById(id)?.value || '').trim();
}

async function cerrarSesion() {
  try {
    await fetch('/logout', { method: 'POST' });
  } catch (error) {
    console.warn('No se pudo cerrar la sesión en servidor:', error.message);
  }
  sessionStorage.removeItem('tauro_admin_usuario');
  sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  window.location.href = '/';
}

async function repairDatabase() {
  const confirmed = typeof notify !== 'undefined' && notify
    ? await notify.confirm({
        title: 'Reparar base de datos',
        text: 'Esto desactiva triggers legacy incompatibles para que el flujo de pagos funcione en este equipo.',
        confirmButtonText: 'Sí, reparar',
        cancelButtonText: 'Cancelar',
        icon: 'warning'
      })
    : confirm('Esto desactiva triggers legacy incompatibles. ¿Continuar?');

  if (!confirmed) return;

  try {
    const response = await apiRequest('/api/db/repair', { method: 'POST' });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No se pudo reparar la base de datos.');

    if (typeof Swal !== 'undefined') {
      await Swal.fire({ icon: 'success', title: 'BD reparada', html: `<pre class="text-sm text-left bg-slate-50 p-2">${escapeHtml(JSON.stringify(data.steps || [], null, 2))}</pre>`, confirmButtonText: 'Aceptar' });
    }
  } catch (error) {
    console.error('Error en repairDatabase:', error);
    if (notify) await notify.error('No se pudo reparar la BD', error.message);
  }
}

async function cargarUsuariosAdmin() {
  const tbody = document.getElementById('tblAdminUsuarios');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="4" class="px-3 py-3 text-slate-500">Cargando...</td></tr>';
  try {
    const response = await apiRequest('/api/admin');
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No se pudo obtener usuarios.');
    const rows = data.data || [];
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="px-3 py-3 text-slate-500">Sin usuarios.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(row => `
      <tr class="border-b border-slate-100 hover:bg-slate-50 transition-colors">
        <td class="px-3 py-2 font-semibold">${escapeHtml(row.ClaveUsuario)}</td>
        <td class="px-3 py-2">${escapeHtml(row.NombreUsuario)}</td>
        <td class="px-3 py-2">${escapeHtml(formatDate(row.FechaAlta))}</td>
        <td class="px-3 py-2">
            <span class="${row.Activo ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold'}">${row.Activo ? 'Activo' : 'Inactivo'}</span>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="4" class="px-3 py-3 text-red-700">${escapeHtml(error.message)}</td></tr>`;
  }
}

async function cargarLogsAuditoria() {
  const tbody = document.getElementById('tblAdminAuditoria');
  if (!tbody) return;
  tbody.innerHTML = '<tr><td colspan="4" class="px-3 py-3 text-slate-500">Cargando...</td></tr>';
  try {
    const fechaInicio = getTrimmedValue('auditFechaInicio');
    const fechaFin = getTrimmedValue('auditFechaFin');
    const params = new URLSearchParams();
    if (fechaInicio) params.set('fechaInicio', fechaInicio);
    if (fechaFin) params.set('fechaFin', fechaFin);
    const query = params.toString() ? `?${params.toString()}` : '';

    const response = await apiRequest(`/api/admin/auditoria${query}`);
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No se pudo obtener auditoría.');
    const rows = data.data || [];
    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="px-3 py-3 text-slate-500">Sin registros.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map(row => `
      <tr class="border-b border-slate-100 hover:bg-slate-50 transition-colors">
        <td class="px-3 py-2 font-medium">${escapeHtml(row.fecha)}</td>
        <td class="px-3 py-2 text-slate-500">${escapeHtml(row.hora)}</td>
        <td class="px-3 py-2 font-bold text-indigo-800">${escapeHtml(row.usuario)}</td>
        <td class="px-3 py-2 text-slate-700 uppercase text-xs">${escapeHtml(row.movimiento).replace(/_/g, ' ')}</td>
      </tr>
    `).join('');
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="4" class="px-3 py-3 text-red-700">${escapeHtml(error.message)}</td></tr>`;
  }
}

function openModule(moduleName) {
  const modules = {
    usuarios: document.getElementById('modUsuarios'),
    auditoria: document.getElementById('modAuditoria')
  };
  const tabs = {
    usuarios: document.getElementById('tabUsuarios'),
    auditoria: document.getElementById('tabAuditoria')
  };

  Object.keys(modules).forEach(key => {
    const isActive = key === moduleName;
    modules[key]?.classList.toggle('hidden', !isActive);
    if (tabs[key]) {
      tabs[key].classList.toggle('bg-slate-100', !isActive);
      tabs[key].classList.toggle('text-slate-700', !isActive);
      tabs[key].classList.toggle('bg-teal-700', isActive);
      tabs[key].classList.toggle('text-white', isActive);
    }
  });
}

window.sortTable = sortTable;

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('tabUsuarios')?.addEventListener('click', () => openModule('usuarios'));
  document.getElementById('tabAuditoria')?.addEventListener('click', () => openModule('auditoria'));
  
  document.getElementById('btnVolverContribuyentes')?.addEventListener('click', () => { window.location.href = '/dashboard'; });
  document.getElementById('btnCerrarSesionAdmin')?.addEventListener('click', cerrarSesion);
  document.getElementById('btnRepararBDAdmin')?.addEventListener('click', repairDatabase);
  document.getElementById('btnFiltrarAuditoria')?.addEventListener('click', cargarLogsAuditoria);
  
  cargarUsuariosAdmin();
  cargarLogsAuditoria();
  openModule('usuarios');
});
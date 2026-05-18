let currentContribuyenteId = null;
let currentAdeudos = [];
let currentSearchResults = [];
let currentSelectedRow = null;
let currentHistorialPagos = [];
let currentPagoDetalle = null;
const notify = window.TauroSwal;
const AUTH_TOKEN_STORAGE_KEY = 'tauro_admin_token';

function getAdminClave() {
  return sessionStorage.getItem('tauro_admin_clave') || 'WEB';
}

function syncPagoClaveUsuario() {
  const input = document.getElementById('pagoClaveUsuario');
  if (input) {
    input.value = getAdminClave();
  }
}

// ==================== Utilidades ====================
function currency(value) {
  const number = Number(value ?? 0);
  return number.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
}

function toText(value) {
  return value == null || value === '' ? '-' : String(value);
}

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  return isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  }).format(date);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fieldLabelFromKey(key) {
  return String(key ?? '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .trim();
}

function showMessage(elementId, message, isError = false) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className = `mt-3 text-sm ${isError ? 'text-red-700' : 'text-emerald-700'}`;
}

function trimValue(value) {
  return String(value ?? '').trim();
}

function removeAccents(value) {
  return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function normalizeNameValue(value) {
  return removeAccents(trimValue(value)).toUpperCase();
}

function normalizeAltaPayload(payload) {
  const normalized = { ...payload };
  normalized.IdContribuyente = trimValue(payload.IdContribuyente);
  normalized.RFC = trimValue(payload.RFC).toUpperCase();
  normalized.Nombre = normalizeNameValue(payload.Nombre);
  normalized.ApellidoPaterno = normalizeNameValue(payload.ApellidoPaterno);
  normalized.ApellidoMaterno = normalizeNameValue(payload.ApellidoMaterno);
  normalized.PersonaMoral = trimValue(payload.PersonaMoral);
  normalized.Sexo = trimValue(payload.Sexo).toUpperCase();
  normalized.RegimenFiscal = trimValue(payload.RegimenFiscal);
  normalized.Domicilio = trimValue(payload.Domicilio);
  normalized.Exterior = trimValue(payload.Exterior);
  normalized.Interior = trimValue(payload.Interior);
  normalized.Colonia = trimValue(payload.Colonia);
  normalized.Cruce1 = trimValue(payload.Cruce1);
  normalized.Cruce2 = trimValue(payload.Cruce2);
  normalized.CP = trimValue(payload.CP);
  normalized.Ciudad = trimValue(payload.Ciudad);
  normalized.Municipio = trimValue(payload.Municipio);
  normalized.Estado = trimValue(payload.Estado);
  normalized.Pais = trimValue(payload.Pais);
  normalized.Email = trimValue(payload.Email);
  normalized.TelefonoCasa = trimValue(payload.TelefonoCasa);
  normalized.TelefonoTrabajo = trimValue(payload.TelefonoTrabajo);
  normalized.ClaveUsuario = trimValue(payload.ClaveUsuario).toUpperCase();
  normalized.IdSistema = trimValue(payload.IdSistema);
  return normalized;
}

function validateAltaPayload(payload) {
  const errors = [];
  const idContribuyente = Number(payload.IdContribuyente);
  const personaMoral = payload.PersonaMoral === '' ? null : Number(payload.PersonaMoral);

  if (!Number.isInteger(idContribuyente) || idContribuyente <= 0) {
    errors.push('IdContribuyente debe ser un entero mayor a cero.');
  }

  if (!payload.RFC) {
    errors.push('RFC es obligatorio.');
  } else if (payload.RFC.length < 10 || payload.RFC.length > 15) {
    errors.push('RFC debe tener entre 10 y 15 caracteres.');
  }

  if (personaMoral === null || !Number.isInteger(personaMoral) || ![0, 1].includes(personaMoral)) {
    errors.push('Selecciona un tipo de persona válido.');
  }

  if (!payload.Nombre) {
    errors.push('Nombre es obligatorio.');
  }

  if (personaMoral === 0) {
    if (!payload.ApellidoPaterno) errors.push('Apellido paterno es obligatorio para persona física.');
    if (!payload.ApellidoMaterno) errors.push('Apellido materno es obligatorio para persona física.');
    if (!payload.Sexo) errors.push('Sexo es obligatorio para persona física.');
  }

  if (!payload.Domicilio) errors.push('Domicilio es obligatorio.');
  if (!payload.Colonia) errors.push('Colonia es obligatoria.');
  if (!payload.CP) {
    errors.push('Código Postal es obligatorio.');
  } else if (!/^[0-9]{5}$/.test(payload.CP)) {
    errors.push('Código Postal debe contener exactamente 5 dígitos.');
  }
  if (!payload.Ciudad) errors.push('Ciudad es obligatoria.');
  if (!payload.Municipio) errors.push('Municipio es obligatorio.');
  if (!payload.Estado) errors.push('Estado es obligatorio.');
  if (!payload.Pais) errors.push('País es obligatorio.');

  if (payload.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.Email)) {
    errors.push('Email no es válido.');
  }

  if (payload.TelefonoCasa && !/^[0-9\-\+\(\)\s]{7,15}$/.test(payload.TelefonoCasa)) {
    errors.push('Teléfono Casa solo puede contener números, espacios y símbolos comunes.');
  }

  if (payload.TelefonoTrabajo && !/^[0-9\-\+\(\)\s]{7,15}$/.test(payload.TelefonoTrabajo)) {
    errors.push('Teléfono Trabajo solo puede contener números, espacios y símbolos comunes.');
  }

  if (payload.ClaveUsuario && payload.ClaveUsuario.length > 3) {
    errors.push('ClaveUsuario no puede exceder 3 caracteres.');
  }

  if (payload.IdSistema && !/^[0-9]+$/.test(payload.IdSistema)) {
    errors.push('IdSistema debe ser numérico.');
  }

  return errors;
}

async function showValidationErrors(title, errors) {
  const html = `<div class="text-left"><ul class="list-disc pl-5 space-y-1">${errors.map(error => `<li>${escapeHtml(error)}</li>`).join('')}</ul></div>`;
  if (typeof Swal !== 'undefined') {
    await Swal.fire({
      icon: 'error',
      title,
      html,
      confirmButtonText: 'Entendido'
    });
    return;
  }
  if (notify) {
    await notify.error(title, errors.join('\n'));
    return;
  }
  alert(`${title}\n\n${errors.join('\n')}`);
}

function buildPrintableAltaHtml(info) {
  const fields = [
    ['IdContribuyente', info.idContribuyente],
    ['RFC', info.rfc],
    ['Tipo persona', info.tipoPersona],
    ['Nombre', info.nombre],
    ['Apellido paterno', info.apellidoPaterno],
    ['Apellido materno', info.apellidoMaterno],
    ['Domicilio', info.domicilio],
    ['Colonia', info.colonia],
    ['CP', info.cp],
    ['Ciudad', info.ciudad],
    ['Municipio', info.municipio],
    ['Estado', info.estado],
    ['Pais', info.pais],
    ['Email', info.email],
    ['Telefono casa', info.telefonoCasa],
    ['Telefono trabajo', info.telefonoTrabajo],
    ['Clave usuario', info.claveUsuario],
    ['Fecha registro', info.fechaRegistro]
  ];

  const rows = fields.map(([label, value]) => `
    <tr>
      <td style="padding:8px;border:1px solid #d1d5db;font-weight:600;background:#f8fafc;">${escapeHtml(label)}</td>
      <td style="padding:8px;border:1px solid #d1d5db;">${escapeHtml(toText(value))}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Comprobante de Alta</title></head>
<body style="font-family:Arial,sans-serif;padding:20px;color:#0f172a;">
  <h2 style="margin:0 0 8px 0;">Comprobante de Alta de Contribuyente</h2>
  <p style="margin:0 0 16px 0;color:#475569;">Sistema Tauro Web</p>
  <table style="width:100%;border-collapse:collapse;font-size:14px;">${rows}</table>
  <script>window.onload=function(){window.print();}</script>
</body>
</html>`;
}

function printAltaComprobante(info) {
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) throw new Error('No se pudo abrir la ventana de impresión. Revisa el bloqueador de ventanas emergentes.');
  printWindow.document.write(buildPrintableAltaHtml(info));
  printWindow.document.close();
}

function buildAltaInfoForDialog(payload, data) {
  const saved = data?.data || {};
  return {
    idContribuyente: saved.IdContribuyente ?? payload.IdContribuyente,
    rfc: saved.RFC ?? payload.RFC,
    tipoPersona: Number(saved.PersonaMoral ?? payload.PersonaMoral) === 1 ? 'Moral' : 'Fisica',
    nombre: saved.Nombre ?? payload.Nombre,
    apellidoPaterno: saved.ApellidoPaterno ?? payload.ApellidoPaterno,
    apellidoMaterno: saved.ApellidoMaterno ?? payload.ApellidoMaterno,
    domicilio: saved.Domicilio ?? payload.Domicilio,
    colonia: saved.Colonia ?? payload.Colonia,
    cp: saved.CP ?? payload.CP,
    ciudad: saved.Ciudad ?? payload.Ciudad,
    municipio: saved.Municipio ?? payload.Municipio,
    estado: saved.Estado ?? payload.Estado,
    pais: saved.Pais ?? payload.Pais,
    email: saved.Email ?? payload.Email,
    telefonoCasa: saved.TelefonoCasa ?? payload.TelefonoCasa,
    telefonoTrabajo: saved.TelefonoTrabajo ?? payload.TelefonoTrabajo,
    claveUsuario: saved.ClaveUsuario ?? payload.ClaveUsuario,
    fechaRegistro: formatDate(saved.FechaAlta || new Date().toISOString())
  };
}

async function showAltaSuccessDialog(info) {
  const html = `
    <div class="text-left text-sm text-slate-700 space-y-1">
      <p><strong>IdContribuyente:</strong> ${escapeHtml(toText(info.idContribuyente))}</p>
      <p><strong>RFC:</strong> ${escapeHtml(toText(info.rfc))}</p>
      <p><strong>Tipo persona:</strong> ${escapeHtml(toText(info.tipoPersona))}</p>
      <p><strong>Nombre:</strong> ${escapeHtml(toText([info.nombre, info.apellidoPaterno, info.apellidoMaterno].filter(Boolean).join(' ')))}</p>
      <p><strong>Domicilio:</strong> ${escapeHtml(toText(info.domicilio))}</p>
      <p><strong>Colonia:</strong> ${escapeHtml(toText(info.colonia))}</p>
      <p><strong>CP:</strong> ${escapeHtml(toText(info.cp))}</p>
      <p><strong>Ciudad:</strong> ${escapeHtml(toText(info.ciudad))}</p>
      <p><strong>Fecha registro:</strong> ${escapeHtml(toText(info.fechaRegistro))}</p>
    </div>
  `;

  if (typeof Swal !== 'undefined') {
    const result = await Swal.fire({
      icon: 'success',
      title: 'Contribuyente registrado',
      html,
      showDenyButton: true,
      confirmButtonText: 'Cerrar',
      denyButtonText: 'Imprimir comprobante'
    });
    if (result.isDenied) {
      printAltaComprobante(info);
    }
    return;
  }

  if (notify) {
    await notify.success('Contribuyente registrado', `IdContribuyente: ${toText(info.idContribuyente)}`);
    return;
  }

  alert(`Contribuyente registrado\nIdContribuyente: ${toText(info.idContribuyente)}`);
}

async function parseApiResponse(response) {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (contentType.includes('application/json')) {
    return { isJson: true, data: await response.json() };
  }
  return { isJson: false, raw: await response.text() };
}

function getCurrentAdminUser() {
  return sessionStorage.getItem('tauro_admin_usuario') || '';
}

function getAuthToken() {
  return sessionStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '';
}

function clearAuthSession() {
  sessionStorage.removeItem('tauro_admin_usuario');
  sessionStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
}

function buildApiHeaders(extraHeaders = {}) {
  const headers = { ...extraHeaders };
  const token = getAuthToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  const usuario = getCurrentAdminUser();
  if (usuario) {
    headers['x-admin-usuario'] = usuario;
  }
  return headers;
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: buildApiHeaders(options.headers || {}),
  });

  if (response.status === 401) {
    clearAuthSession();
    window.location.href = '/';
    throw new Error('Sesión expirada o token inválido. Vuelve a iniciar sesión.');
  }

  return response;
}

async function registrarAuditoria(movimiento) {
  const usuario = getCurrentAdminUser();
  if (!usuario) return;
  try {
    await apiRequest('/api/auditoria', {
      method: 'POST',
      headers: buildApiHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ movimiento, usuario }),
    });
  } catch (error) {
    console.warn('No se pudo enviar auditoría:', error.message);
  }
}

async function cerrarSesion() {
  await registrarAuditoria('salida_plataforma');
  try {
    await fetch('/logout', { method: 'POST' });
  } catch (error) {
    console.warn('No se pudo cerrar la sesión en servidor:', error.message);
  }
  clearAuthSession();
  window.location.href = '/';
}

// ==================== Contribuyente helpers ====================
function getContribuyenteName(row) {
  return row.NombreCompleto || [row.Nombre, row.ApellidoPaterno, row.ApellidoMaterno].filter(Boolean).join(' ') || 'Sin nombre';
}

function getTipoPersona(row) {
  return Number(row.PersonaMoral) === 1 ? 'Empresa' : 'Persona Fisica';
}

function buildCalleNumero(row) {
  return [row.Domicilio, row.Exterior, row.Interior].filter(Boolean).join(' ').trim() || '-';
}

function buildUbicacion(row) {
  return [row.Ciudad, row.Municipio, row.Estado, row.Pais].filter(Boolean).join(' / ') || '-';
}

function buildReferencias(row) {
  return row.Cruce1 || row.Cruce2 ? `Entre ${toText(row.Cruce1)} y ${toText(row.Cruce2)}` : '-';
}

function getHistorialNombre(row) {
  const nombre = row?.Nombre;
  if (typeof nombre === 'string' && nombre.trim() && nombre.trim() !== '0') return nombre.trim();
  if (typeof nombre === 'number' && nombre !== 0) return String(nombre);
  if (row?.Contribuyente && typeof row.Contribuyente === 'string' && row.Contribuyente.trim() && row.Contribuyente.trim() !== '0') {
    return row.Contribuyente.trim();
  }
  return '-';
}

// ==================== Adeudos helpers ====================
function getAdeudoImporte(row) {
  const base = Number(row.TotalAdeudo ?? row.ImporteBase ?? row.Importe ?? row.Total ?? row.Saldo ?? row.SaldoActual ?? row.Monto ?? 0);
  const recargos = Number(row.Recargos ?? row.ImporteRecargo ?? 0);
  if (Number.isFinite(Number(row.TotalAdeudo))) return Number(row.TotalAdeudo ?? 0);
  return base + recargos;
}

function getAdeudoCuenta(row) {
  return row.CuentaDepto ?? row.NumeroLicencia ?? row.CuentaOLicencia ?? '-';
}

function getAdeudoConcepto(row) {
  return row.Concepto ?? row.Descripcion ?? row.ConceptoAdeudo ?? row.Tipo ?? row.Clave ?? 'Adeudo';
}

function getAdeudoContribuyente(row) {
  return row.NombreCompleto ?? row.Contribuyente ?? row.Nombre ?? 'Sin nombre';
}

// ==================== Renderers ====================
function renderContribuyentes(rows) {
  const tbody = document.getElementById('tblContribuyentes');
  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="px-3 py-3 text-slate-500">Sin resultados.</td></tr>';
    updateDetalleContribuyente(null);
    return;
  }

  tbody.innerHTML = rows.map((row, index) => `
    <tr class="border-b border-slate-100">
      <td class="px-3 py-2">${escapeHtml(toText(row.IdContribuyente))}</td>
      <td class="px-3 py-2">${escapeHtml(toText(row.RFC))}</td>
      <td class="px-3 py-2">${escapeHtml(toText(getContribuyenteName(row)))}</td>
      <td class="px-3 py-2">${escapeHtml(toText(getTipoPersona(row)))}</td>
      <td class="px-3 py-2 flex flex-wrap gap-2">
        <button class="px-2 py-1 rounded bg-slate-200 text-slate-800" onclick="verDetalleBusqueda(${index})">Ver ficha</button>
        <button class="px-2 py-1 rounded bg-indigo-700 text-white" onclick="irAHistorialDesdeBusqueda(${index})">Historial</button>
        <button class="px-2 py-1 rounded bg-slate-900 text-white" onclick="seleccionarContribuyenteDesdeBusqueda(${index})">Seleccionar</button>
      </td>
    </tr>
  `).join('');

  currentSelectedRow = rows[0];
  updateDetalleContribuyente(currentSelectedRow);
}

function renderAdeudos(rows) {
  const tbody = document.getElementById('tblAdeudos');
  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="9" class="px-3 py-3 text-slate-500">Sin adeudos.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map((row, index) => {
    const contribuyente = escapeHtml(toText(getAdeudoContribuyente(row)));
    const cuentaDepto = escapeHtml(toText(getAdeudoCuenta(row)));
    const concepto = escapeHtml(toText(row.Concepto ?? '-'));
    const descripcion = escapeHtml(toText(row.ConceptoAdeudo ?? row.Descripcion ?? row.Tipo ?? row.Clave ?? 'Adeudo'));
    const importeBase = Number(row.ImporteBase ?? row.Importe ?? 0);
    const recargos = Number(row.Recargos ?? row.ImporteRecargo ?? 0);
    const total = getAdeudoImporte(row);
    return `
      <tr class="border-b border-slate-100">
        <td class="px-3 py-2"><input type="checkbox" class="adeudo-check" data-index="${index}" checked></td>
        <td class="px-3 py-2">${contribuyente}</td>
        <td class="px-3 py-2">${cuentaDepto}</td>
        <td class="px-3 py-2">${concepto}</td>
        <td class="px-3 py-2">${descripcion}</td>
        <td class="px-3 py-2">${currency(importeBase)}</td>
        <td class="px-3 py-2">${currency(recargos)}</td>
        <td class="px-3 py-2">${currency(total)}</td>
        <td class="px-3 py-2">${formatDate(row.FechaVence)}</td>
      </tr>
    `;
  }).join('');
}

function renderHistorialPagos(rows) {
  const tbody = document.getElementById('tblHistorialPagos');
  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="10" class="px-3 py-3 text-slate-500">Sin pagos para los filtros capturados.</td></tr>';
    return;
  }

  tbody.innerHTML = rows.map((row, index) => {
    const descripcion = escapeHtml(toText(row.Descripcion ?? row.Concepto ?? '-'));
    return `
      <tr class="border-b border-slate-100">
        <td class="px-3 py-2">${escapeHtml(toText(row.Recibo))}</td>
        <td class="px-3 py-2">${escapeHtml(toText(row.CuentaDepto))}</td>
        <td class="px-3 py-2">${escapeHtml(toText(getHistorialNombre(row)))}</td>
        <td class="px-3 py-2">${escapeHtml(toText(row.Departamento))}</td>
        <td class="px-3 py-2">${toText(descripcion)}</td>
        <td class="px-3 py-2">${currency(row.Importe)}</td>
        <td class="px-3 py-2">${formatDate(row.FechaPago)}</td>
        <td class="px-3 py-2">${escapeHtml(toText(row.Caja))}</td>
        <td class="px-3 py-2">${escapeHtml(toText(row.Estado))}</td>
        <td class="px-3 py-2">
          <div class="flex gap-2">
            <button class="px-2 py-1 rounded bg-slate-200 text-slate-800" onclick="verDetallePagoHistorial(${index})">Detalle</button>
            <button class="px-2 py-1 rounded bg-indigo-700 text-white" onclick="imprimirPagoHistorial(${index})">Imprimir</button>
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

function renderPagoDetalleGrid(row) {
  const container = document.getElementById('pagoDetalleGrid');
  if (!container) return;

  const preferredOrder = [
    'Recibo', 'CuentaDepto', 'Nombre', 'Contribuyente', 'Departamento',
    'DepartamentoDescripcion', 'Concepto', 'Descripcion', 'Importe', 'FechaPago',
    'FechaVence', 'Estado', 'Caja', 'ClaveUsuario', 'Direccion', 'Colonia'
  ];

  const keys = Object.keys(row ?? {});
  const ordered = [
    ...preferredOrder.filter(k => keys.includes(k)),
    ...keys.filter(k => !preferredOrder.includes(k))
  ];

  container.innerHTML = ordered.map(key => {
    const rawValue = key === 'Nombre' ? getHistorialNombre(row) : row[key];
    let value;
    if (key === 'Importe') value = currency(rawValue);
    else if (key.toLowerCase().includes('fecha')) value = formatDate(rawValue);
    else value = toText(rawValue);
    const safeLabel = escapeHtml(fieldLabelFromKey(key));
    return `
      <div class="rounded-xl border border-slate-200 p-3">
        <p class="text-xs font-bold uppercase tracking-wide text-slate-500">${safeLabel}</p>
        <p class="mt-1 text-sm text-slate-900 break-words">${escapeHtml(value)}</p>
      </div>
    `;
  }).join('');
}

// ==================== Detalle contribuyente ====================
function updateDetalleContribuyente(row) {
  const panel = document.getElementById('detalleContribuyente');
  if (!row) {
    panel?.classList.add('hidden');
    return;
  }

  panel.classList.remove('hidden');
  document.getElementById('detIdContribuyente').textContent = toText(row.IdContribuyente);
  document.getElementById('detRFC').textContent = toText(row.RFC);
  document.getElementById('detNombreCompleto').textContent = getContribuyenteName(row);
  document.getElementById('detTipoPersona').textContent = getTipoPersona(row);
  document.getElementById('detRegimenFiscal').textContent = toText(row.RegimenFiscal);
  document.getElementById('detSexo').textContent = toText(row.Sexo);
  document.getElementById('detCalleNumero').textContent = buildCalleNumero(row);
  document.getElementById('detColonia').textContent = toText(row.Colonia);
  document.getElementById('detCP').textContent = toText(row.CP);
  document.getElementById('detUbicacion').textContent = buildUbicacion(row);
  document.getElementById('detReferencias').textContent = buildReferencias(row);
  document.getElementById('detTelefonoCasa').textContent = toText(row.TelefonoCasa);
  document.getElementById('detTelefonoTrabajo').textContent = toText(row.TelefonoTrabajo);
  document.getElementById('detEmail').textContent = toText(row.Email);
  document.getElementById('detFechaAlta').textContent = formatDate(row.FechaAlta);
  document.getElementById('detFechaModificacion').textContent = formatDate(row.FechaModificacion);
  document.getElementById('detClaveUsuario').textContent = toText(row.ClaveUsuario);
  document.getElementById('detIdSistema').textContent = toText(row.IdSistema);
}

// ==================== Módulos y tabs ====================
function openModule(moduleName) {
  const modules = {
    busqueda: document.getElementById('modBusqueda'),
    alta: document.getElementById('modAlta'),
    pagos: document.getElementById('modPagos'),
    historial: document.getElementById('modHistorial')
  };
  const tabs = {
    busqueda: document.getElementById('tabBusqueda'),
    alta: document.getElementById('tabAlta'),
    pagos: document.getElementById('tabPagos'),
    historial: document.getElementById('tabHistorial')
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

  syncPagoClaveUsuario();
}

// ==================== Diálogos ====================
async function showAboutDialog() {
  const html = `
    <div class="text-left space-y-2">
      <p class="font-semibold text-slate-900">Tauro Web</p>
      <p class="text-sm text-slate-600">Módulo de contribuyentes, adeudos e historial de pagos.</p>
      <p class="text-sm text-slate-600">Incluye una reparación compatible de BD para equipos con triggers legacy desactualizados.</p>
      <div class="pt-2 text-sm text-slate-500">
        <p class="font-semibold text-slate-700">Créditos</p>
        <p>Desarrollo y soporte:<br>Eduardo Isaias Parra Marquez<br>Carlos Alonso Delgado Murillo</p>
      </div>
    </div>
  `;
  if (typeof Swal !== 'undefined') {
    await Swal.fire({ title: 'Acerca de', html, icon: 'info', confirmButtonText: 'Cerrar' });
  } else {
    alert('Tauro Web\n\nMódulo de contribuyentes, adeudos e historial de pagos.\n\nCréditos: Eduardo Isaias Parra Marquez (GitHub Copilot)');
  }
}

async function repairDatabase() {
  const confirmed = typeof notify !== 'undefined'
    ? await notify.confirm({
        title: 'Reparar base de datos',
        text: 'Esto desactiva triggers legacy incompatibles para que el flujo de pagos funcione en este equipo.',
        confirmButtonText: 'Sí, reparar',
        cancelButtonText: 'Cancelar',
        icon: 'warning'
      })
    : confirm('Esto desactiva triggers legacy incompatibles. ¿Continuar?');

  if (!confirmed) return;

  showMessage('pagoStatus', 'Reparando base de datos...');
  try {
    const response = await apiRequest('/api/db/repair', { method: 'POST' });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No se pudo reparar la base de datos.');

    const stepsText = Array.isArray(data.steps) && data.steps.length
      ? data.steps.map(step => `${step.table}: ${step.action}`).join('<br>')
      : 'Sin pasos reportados.';

    showMessage('pagoStatus', 'Base de datos reparada correctamente.');
    if (typeof Swal !== 'undefined') {
      await Swal.fire({
        icon: 'success',
        title: 'BD reparada',
        html: `${data.message}<hr class="my-3 border-slate-200">${stepsText}`,
        confirmButtonText: 'Aceptar'
      });
    }
  } catch (error) {
    console.error('Error en repairDatabase:', error);
    showMessage('pagoStatus', error.message, true);
    if (typeof notify !== 'undefined') await notify.error('No se pudo reparar la BD', error.message);
  }
}

// ==================== Pago detalle (modal) ====================
function abrirDetallePago(row) {
  const modal = document.getElementById('pagoDetalleModal');
  if (!modal || !row) return;
  currentPagoDetalle = row;
  renderPagoDetalleGrid(row);
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function cerrarDetallePago() {
  const modal = document.getElementById('pagoDetalleModal');
  modal?.classList.add('hidden');
  modal?.classList.remove('flex');
}

function verDetallePagoHistorial(index) {
  const row = currentHistorialPagos[index];
  if (row) abrirDetallePago(row);
}

// ==================== Impresión ====================
function buildPrintablePagoHtml(row) {
  const fields = Object.entries(row ?? {}).map(([key, value]) => {
    let formatted;
    if (key === 'Importe') formatted = currency(value);
    else if (key.toLowerCase().includes('fecha')) formatted = formatDate(value);
    else formatted = toText(value);
    const safeLabel = escapeHtml(fieldLabelFromKey(key));
    const safeValue = escapeHtml(formatted);
    return `<tr><td style="padding:8px;border:1px solid #d1d5db;font-weight:600;background:#f8fafc;">${safeLabel}</td><td style="padding:8px;border:1px solid #d1d5db;">${safeValue}</td></tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="es">
<head><meta charset="UTF-8"><title>Detalle de Pago</title></head>
<body style="font-family:Arial,sans-serif;padding:20px;color:#0f172a;">
  <h1 style="margin:0 0 8px 0;font-size:20px;">Detalle de Pago</h1>
  <p style="margin:0 0 16px 0;color:#334155;">Generado el ${escapeHtml(new Date().toLocaleString('es-MX'))}</p>
  <table style="width:100%;border-collapse:collapse;font-size:13px;">${fields}</table>
</body>
</html>`;
}

function imprimirPago(row) {
  if (!row) return;
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) {
    showMessage('historialStatus', 'No se pudo abrir la ventana de impresión. Verifica el bloqueador de ventanas.', true);
    return;
  }
  printWindow.document.open();
  printWindow.document.write(buildPrintablePagoHtml(row));
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

function imprimirPagoHistorial(index) {
  const row = currentHistorialPagos[index];
  if (row) imprimirPago(row);
}

function imprimirDetallePagoActual() {
  if (!currentPagoDetalle) {
    showMessage('historialStatus', 'No hay un pago seleccionado para imprimir.', true);
    return;
  }
  imprimirPago(currentPagoDetalle);
}

async function obtenerPagoPorRecibo(recibo) {
  if (!recibo) return null;
  const response = await apiRequest(`/api/contribuyentes/historial-pagos?recibo=${encodeURIComponent(recibo)}&limit=1`);
  const parsed = await parseApiResponse(response);
  if (!parsed.isJson) throw new Error('La API devolvió HTML al consultar el recibo.');
  if (!response.ok || !parsed.data.success) throw new Error(parsed.data.message || 'No se pudo obtener el recibo para imprimir.');
  return (parsed.data.data ?? [])[0] ?? null;
}

async function imprimirReciboDePago(recibo) {
  const pago = await obtenerPagoPorRecibo(recibo);
  if (!pago) throw new Error('No se encontró el recibo para imprimir.');
  await registrarAuditoria('reimpresion_recibo');
  imprimirPago(pago);
}

// ==================== Búsqueda y selección ====================
async function buscarContribuyentes() {
  const term = document.getElementById('searchTerm').value.trim();
  if (!term) {
    showMessage('searchStatus', 'Debes capturar un RFC o nombre antes de buscar.', true);
    return;
  }
  showMessage('searchStatus', 'Buscando...');
  try {
    const response = await apiRequest(`/api/contribuyentes?term=${encodeURIComponent(term)}`);
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No fue posible buscar contribuyentes.');
    currentSearchResults = data.data ?? [];
    renderContribuyentes(currentSearchResults);
    showMessage('searchStatus', `Resultados encontrados: ${data.total ?? 0}`);
  } catch (error) {
    showMessage('searchStatus', error.message, true);
  }
}

function verDetalleBusqueda(index) {
  const row = currentSearchResults[index];
  if (row) {
    currentSelectedRow = row;
    updateDetalleContribuyente(row);
    const panel = document.getElementById('detalleContribuyente');
    panel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function toggleOpcionesMenu(forceOpen = null) {
  const menu = document.getElementById('opcionesMenu');
  const btn = document.getElementById('btnOpcionesMenu');
  if (!menu) return;
  const shouldOpen = forceOpen === null ? menu.classList.contains('hidden') : Boolean(forceOpen);
  menu.classList.toggle('hidden', !shouldOpen);
  document.body.classList.toggle('overflow-hidden', shouldOpen);
  if (btn) btn.setAttribute('aria-expanded', String(shouldOpen));
}

function cerrarOpcionesMenu() {
  toggleOpcionesMenu(false);
}

document.addEventListener('DOMContentLoaded', () => {
  const logoutButton = document.getElementById('btnCerrarSesion');
  if (logoutButton) {
    logoutButton.addEventListener('click', cerrarSesion);
  }
});

async function seleccionarContribuyenteYConsultar(idContribuyente) {
  currentContribuyenteId = Number(idContribuyente);
  document.getElementById('adeudosIdContribuyente').value = currentContribuyenteId;
  openModule('pagos');
  showMessage('pagoStatus', `Contribuyente seleccionado: ${currentContribuyenteId}`);
  await consultarAdeudos();
}

async function seleccionarContribuyenteYConsultarHistorial(idContribuyente) {
  currentContribuyenteId = Number(idContribuyente);
  // Limpiar filtros del historial
  ['histCuentaDepto', 'histRecibo', 'histTermino', 'histEstado', 'histFechaInicio', 'histFechaFin'].forEach(id => {
    const field = document.getElementById(id);
    if (field) field.value = '';
  });
  openModule('historial');
  showMessage('historialStatus', `Consultando historial para contribuyente: ${currentContribuyenteId}`);
  await consultarHistorialPagos(true);
}

async function irAHistorialDesdePagos() {
  if (!currentContribuyenteId) {
    showMessage('pagoStatus', 'Selecciona un contribuyente para abrir su historial.', true);
    return;
  }
  await seleccionarContribuyenteYConsultarHistorial(currentContribuyenteId);
}

async function seleccionarContribuyenteDesdeBusqueda(index) {
  const row = currentSearchResults[index];
  if (!row) return;
  currentSelectedRow = row;
  updateDetalleContribuyente(row);
  await seleccionarContribuyenteYConsultar(row.IdContribuyente);
}

async function irAHistorialDesdeBusqueda(index) {
  const row = currentSearchResults[index];
  if (!row) return;
  currentSelectedRow = row;
  updateDetalleContribuyente(row);
  await seleccionarContribuyenteYConsultarHistorial(row.IdContribuyente);
}

async function seleccionarDesdeDetalle() {
  if (!currentSelectedRow?.IdContribuyente) {
    showMessage('searchStatus', 'Selecciona primero un contribuyente de la búsqueda.', true);
    return;
  }
  await seleccionarContribuyenteYConsultar(currentSelectedRow.IdContribuyente);
}

async function seleccionarHistorialDesdeDetalle() {
  if (!currentSelectedRow?.IdContribuyente) {
    showMessage('searchStatus', 'Selecciona primero un contribuyente de la búsqueda.', true);
    return;
  }
  await seleccionarContribuyenteYConsultarHistorial(currentSelectedRow.IdContribuyente);
}

// ==================== Adeudos y pagos ====================
async function buscarAdeudosContribuyente() {
  const term = document.getElementById('adeudosTermino').value.trim();
  if (!term) {
    showMessage('pagoStatus', 'Debes capturar un nombre para buscar adeudos.', true);
    return;
  }
  showMessage('pagoStatus', 'Buscando adeudos por nombre...');
  try {
    const response = await apiRequest(`/api/contribuyentes/adeudos/buscar?term=${encodeURIComponent(term)}`, {
      headers: buildApiHeaders(),
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No fue posible buscar adeudos.');
    currentAdeudos = data.data ?? [];
    renderAdeudos(currentAdeudos);

    const uniqueIds = [...new Set(currentAdeudos.map(row => Number(row.IdContribuyente)).filter(Boolean))];
    if (uniqueIds.length === 1) {
      currentContribuyenteId = uniqueIds[0];
      document.getElementById('adeudosIdContribuyente').value = String(currentContribuyenteId);
    } else {
      currentContribuyenteId = null;
      document.getElementById('adeudosIdContribuyente').value = '';
    }

    const total = Number(data.totalAdeudo ?? 0);
    document.getElementById('adeudosTotal').textContent = `Total adeudos: ${currency(total)}`;
    showMessage('pagoStatus', `Adeudos encontrados: ${data.total ?? 0}`);
    openModule('pagos');
  } catch (error) {
    showMessage('pagoStatus', error.message, true);
  }
}

async function consultarAdeudos() {
  const idInput = document.getElementById('adeudosIdContribuyente').value;
  const idContribuyente = Number(idInput || currentContribuyenteId || 0);
  if (!idContribuyente) {
    showMessage('pagoStatus', 'Ingresa un IdContribuyente válido para consultar adeudos.', true);
    return;
  }
  currentContribuyenteId = idContribuyente;
  showMessage('pagoStatus', 'Consultando adeudos...');
  try {
    const response = await apiRequest(`/api/contribuyentes/${idContribuyente}/adeudos`, {
      headers: buildApiHeaders(),
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No fue posible consultar adeudos.');
    currentAdeudos = data.adeudos ?? [];
    renderAdeudos(currentAdeudos);
    const total = Number(data.totalAdeudos ?? 0);
    document.getElementById('adeudosTotal').textContent = `Total adeudos: ${currency(total)}`;
    showMessage('pagoStatus', `Adeudos cargados: ${currentAdeudos.length}`);
  } catch (error) {
    showMessage('pagoStatus', error.message, true);
  }
}

function toggleSeleccionTodos() {
  const checks = Array.from(document.querySelectorAll('.adeudo-check'));
  if (!checks.length) return;
  const allChecked = checks.every(c => c.checked);
  checks.forEach(c => { c.checked = !allChecked; });
}

async function pagarSeleccionados() {
  const idContribuyente = Number(currentContribuyenteId || document.getElementById('adeudosIdContribuyente').value);
  if (!idContribuyente) {
    showMessage('pagoStatus', 'Debes seleccionar un contribuyente primero.', true);
    return;
  }

  const checks = Array.from(document.querySelectorAll('.adeudo-check'));
  const seleccionados = checks
    .filter(input => input.checked)
    .map(input => {
      const row = currentAdeudos[Number(input.dataset.index)];
      if (!row) return null;
      return {
        cuentaDepto: row.CuentaDepto ?? getAdeudoCuenta(row),
        concepto: row.Concepto ?? getAdeudoConcepto(row),
        referencia: row.Referencia ?? row.ReferenciaPago ?? row.ReferenciaAdeudo ?? '',
        fechaVence: row.FechaVence ?? null,
        descripcion: row.ConceptoAdeudo ?? row.Descripcion ?? getAdeudoConcepto(row),
        importe: getAdeudoImporte(row)
      };
    })
    .filter(Boolean)
    .filter(item => Number(item.importe) > 0);

  if (!seleccionados.length) {
    showMessage('pagoStatus', 'Selecciona al menos un adeudo con importe positivo.', true);
    return;
  }

  const totalSeleccionado = seleccionados.reduce((sum, item) => sum + Number(item.importe), 0);
  if (typeof notify !== 'undefined') {
    const confirmed = await notify.confirm({
      title: 'Confirmar pago',
      text: `Se aplicará un pago por ${currency(totalSeleccionado)} en ${seleccionados.length} adeudo(s).`,
      confirmButtonText: 'Sí, pagar',
      cancelButtonText: 'Cancelar',
      icon: 'question'
    });
    if (!confirmed) return;
  }

  const caja = document.getElementById('pagoCaja')?.value || '';
  if (!caja) {
    showMessage('pagoStatus', 'Debe seleccionar una caja para registrar el pago', true);
    if (notify?.warning) {
      await notify.warning('Caja requerida', 'Debe seleccionar una caja para registrar el pago');
    }
    return;
  }

  const payload = {
    adeudos: seleccionados,
    Caja: caja,
    ClaveUsuario: getAdminClave(),
    Referencia: document.getElementById('pagoReferencia')?.value.trim() || ''
  };

  showMessage('pagoStatus', 'Registrando pago...');
  try {
    const response = await apiRequest(`/api/contribuyentes/${idContribuyente}/pagos`, {
      method: 'POST',
      headers: buildApiHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No fue posible registrar el pago.');

    const folio = data.recibo ?? data.data?.recibo ?? 'N/A';
    showMessage('pagoStatus', `Pago registrado. Folio: ${folio}`);

    if (typeof Swal !== 'undefined') {
      const result = await Swal.fire({
        icon: 'success',
        title: 'Pago registrado',
        html: `El recibo generado es <strong>${escapeHtml(folio)}</strong>.`,
        showDenyButton: true,
        confirmButtonText: 'Cerrar',
        denyButtonText: 'Imprimir recibo'
      });
      if (result.isDenied) {
        try {
          await imprimirReciboDePago(folio);
        } catch (printError) {
          showMessage('pagoStatus', printError.message, true);
          if (notify) await notify.error('No se pudo imprimir', printError.message);
        }
      }
    } else if (typeof notify !== 'undefined') {
      await notify.success('Pago registrado', `Folio de recibo: ${folio}`);
    }

    await consultarAdeudos();
    if (currentContribuyenteId) await consultarHistorialPagos();
  } catch (error) {
    console.error('Error en pagarSeleccionados:', error);
    showMessage('pagoStatus', error.message, true);
    if (typeof notify !== 'undefined') await notify.error('Error al pagar', error.message);
  }
}

// ==================== Historial de pagos ====================
async function consultarHistorialPagos(soloIdContribuyente = false) {
  const idContribuyente = Number(currentContribuyenteId || 0);
  const cuentaDepto = document.getElementById('histCuentaDepto').value.trim();
  const recibo = document.getElementById('histRecibo').value.trim();
  const termino = document.getElementById('histTermino').value.trim();
  const estado = document.getElementById('histEstado').value.trim();
  const fechaInicio = document.getElementById('histFechaInicio').value;
  const fechaFin = document.getElementById('histFechaFin').value;
  const limit = Number(document.getElementById('histLimit').value || 100);

  if (soloIdContribuyente) {
    if (!idContribuyente) {
      showMessage('historialStatus', 'No se pudo identificar al contribuyente.', true);
      return;
    }
  } else {
    if (!cuentaDepto && !recibo && !termino && !estado && !fechaInicio && !fechaFin) {
      showMessage('historialStatus', 'Captura al menos un filtro para consultar historial.', true);
      return;
    }
  }

  const params = new URLSearchParams();
  if (idContribuyente) params.set('idContribuyente', String(idContribuyente));
  if (cuentaDepto) params.set('cuentaDepto', cuentaDepto);
  if (recibo) params.set('recibo', recibo);
  if (termino) params.set('termino', termino);
  if (estado) params.set('estado', estado);
  if (fechaInicio) params.set('fechaInicio', fechaInicio);
  if (fechaFin) params.set('fechaFin', fechaFin);
  if (Number.isFinite(limit)) params.set('limit', String(limit));

  showMessage('historialStatus', 'Consultando historial de pagos...');
  try {
    const response = await apiRequest(`/api/contribuyentes/historial-pagos?${params.toString()}`);
    const parsed = await parseApiResponse(response);
    if (!parsed.isJson) throw new Error('La API devolvió HTML en lugar de JSON. Verifica que el servidor esté reiniciado y que la ruta exista.');
    const data = parsed.data;
    if (!response.ok || !data.success) throw new Error(data.message || 'No fue posible consultar historial de pagos.');
    currentHistorialPagos = data.data ?? [];
    renderHistorialPagos(currentHistorialPagos);
    showMessage('historialStatus', `Pagos encontrados: ${data.total ?? 0}`);
  } catch (error) {
    showMessage('historialStatus', error.message, true);
    if (notify) await notify.error('Error en historial', error.message);
  }
}

// ==================== Alta contribuyente ====================
async function guardarContribuyente(event) {
  event.preventDefault();
  const formData = new FormData(event.target);
  const payload = normalizeAltaPayload(Object.fromEntries(formData.entries()));
  const errors = validateAltaPayload(payload);

  if (errors.length) {
    showMessage('altaStatus', 'Revisa los datos capturados.', true);
    await showValidationErrors('Error de validación', errors);
    return;
  }

  payload.IdContribuyente = Number(payload.IdContribuyente);
  payload.PersonaMoral = Number(payload.PersonaMoral);
  if (payload.IdSistema !== '') {
    payload.IdSistema = Number(payload.IdSistema);
  } else {
    delete payload.IdSistema;
  }

  showMessage('altaStatus', 'Guardando contribuyente...');
  try {
    const response = await apiRequest('/api/contribuyentes', {
      method: 'POST',
      headers: buildApiHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload)
    });
    const data = await response.json();
    if (!response.ok || !data.success) throw new Error(data.message || 'No fue posible guardar el contribuyente.');
    currentContribuyenteId = payload.IdContribuyente;
    showMessage('altaStatus', 'Contribuyente guardado correctamente.');
    const altaInfo = buildAltaInfoForDialog(payload, data);
    await showAltaSuccessDialog(altaInfo);
    event.target.reset();
  } catch (error) {
    showMessage('altaStatus', error.message, true);
    if (notify) await notify.error('No se pudo guardar', error.message);
  }
}

// ==================== Inicialización y eventos ====================
function setupTabs() {
  document.getElementById('tabBusqueda').addEventListener('click', () => openModule('busqueda'));
  document.getElementById('tabAlta').addEventListener('click', () => openModule('alta'));
  document.getElementById('tabPagos').addEventListener('click', () => openModule('pagos'));
  document.getElementById('tabHistorial').addEventListener('click', () => openModule('historial'));
}

function bindEvents() {
  document.getElementById('btnBuscar')?.addEventListener('click', buscarContribuyentes);
  document.getElementById('btnSeleccionarDesdeDetalle')?.addEventListener('click', seleccionarDesdeDetalle);
  document.getElementById('btnHistorialDesdeDetalle')?.addEventListener('click', seleccionarHistorialDesdeDetalle);
  document.getElementById('formAlta')?.addEventListener('submit', guardarContribuyente);
  document.getElementById('btnBuscarAdeudosContribuyente')?.addEventListener('click', buscarAdeudosContribuyente);
  document.getElementById('btnConsultarAdeudos')?.addEventListener('click', consultarAdeudos);
  document.getElementById('btnPagar')?.addEventListener('click', pagarSeleccionados);
  document.getElementById('btnToggleSeleccion')?.addEventListener('click', toggleSeleccionTodos);
  document.getElementById('btnOpcionesMenu')?.addEventListener('click', (event) => {
    event.stopPropagation();
    toggleOpcionesMenu();
  });
  document.getElementById('btnCerrarOpcionesMenu')?.addEventListener('click', cerrarOpcionesMenu);
  document.getElementById('btnAcercaDe')?.addEventListener('click', async () => {
    cerrarOpcionesMenu();
    await showAboutDialog();
  });
  document.getElementById('btnIniciarTourPrueba')?.addEventListener('click', async () => {
    cerrarOpcionesMenu();
    if (typeof window.startTourPrueba === 'function') {
      try {
        await window.startTourPrueba();
      } catch (error) {
        console.error('Error al iniciar el tour de prueba:', error);
        const message = error?.message || 'No fue posible iniciar el tour de prueba.';
        showMessage('pagoStatus', message, true);
        if (notify) await notify.error('No se pudo iniciar el tour', message);
      }
      return;
    }

    const message = 'Driver.js no está disponible en este momento.';
    showMessage('pagoStatus', message, true);
    if (notify) await notify.error('Tour no disponible', message);
  });
  document.getElementById('btnRepararBD')?.addEventListener('click', async () => {
    cerrarOpcionesMenu();
    await repairDatabase();
  });
  document.getElementById('btnHistorialPagos')?.addEventListener('click', () => consultarHistorialPagos(false));
  document.getElementById('btnIrHistorialDesdePagos')?.addEventListener('click', irAHistorialDesdePagos);
  document.getElementById('btnCerrarDetallePago')?.addEventListener('click', cerrarDetallePago);
  document.getElementById('btnImprimirDetallePago')?.addEventListener('click', imprimirDetallePagoActual);

  const modal = document.getElementById('pagoDetalleModal');
  modal?.addEventListener('click', (event) => {
    if (event.target.id === 'pagoDetalleModal') cerrarDetallePago();
  });

  document.getElementById('searchTerm')?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      buscarContribuyentes();
    }
  });

  document.getElementById('opcionesMenu')?.addEventListener('click', (event) => {
    if (event.target?.id === 'opcionesMenu') cerrarOpcionesMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') cerrarOpcionesMenu();
  });
}

history.pushState(null, null, window.location.href);
window.addEventListener('popstate', async () => {
  history.pushState(null, null, window.location.href);

  if (typeof notify !== 'undefined') {
    const confirmed = await notify.confirm({
      title: '¿Deseas cerrar sesión?',
      text: 'Si sales ahora, tendrás que iniciar sesión otra vez.',
      confirmButtonText: 'Sí, cerrar sesión',
      cancelButtonText: 'Permanecer aquí',
      icon: 'question'
    });

    if (confirmed) {
      await cerrarSesion();
    }
  }
});

// Exponer funciones globales necesarias para onclick en HTML
window.verDetalleBusqueda = verDetalleBusqueda;
window.seleccionarContribuyenteDesdeBusqueda = seleccionarContribuyenteDesdeBusqueda;
window.irAHistorialDesdeBusqueda = irAHistorialDesdeBusqueda;
window.verDetallePagoHistorial = verDetallePagoHistorial;
window.imprimirPagoHistorial = imprimirPagoHistorial;

// Inicializar
setupTabs();
bindEvents();
syncPagoClaveUsuario();
openModule('busqueda');
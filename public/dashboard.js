let currentContribuyenteId = null;
let currentAdeudos = [];
let currentSearchResults = [];
let currentSelectedRow = null;
let currentHistorialPagos = [];
let currentPagoDetalle = null;
const notify = window.TauroSwal;

function currency(value) {
  const number = Number(value || 0);
  return number.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' });
}

function toText(value) {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  return String(value);
}

function getHistorialNombre(row) {
  const nombre = row?.Nombre;
  if (typeof nombre === 'string' && nombre.trim() && nombre.trim() !== '0') {
    return nombre.trim();
  }

  if (typeof nombre === 'number' && nombre !== 0) {
    return String(nombre);
  }

  if (typeof row?.Contribuyente === 'string' && row.Contribuyente.trim() && row.Contribuyente.trim() !== '0') {
    return row.Contribuyente.trim();
  }

  return '-';
}

function fieldLabelFromKey(key) {
  return String(key || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/_/g, ' ')
    .trim();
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
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

function showMessage(elementId, message, isError = false) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = message;
  el.className = `mt-3 text-sm ${isError ? 'text-red-700' : 'text-emerald-700'}`;
}

async function parseApiResponse(response) {
  const contentType = (response.headers.get('content-type') || '').toLowerCase();

  if (contentType.includes('application/json')) {
    return { isJson: true, data: await response.json() };
  }

  const raw = await response.text();
  return { isJson: false, raw };
}

function getContribuyenteName(row) {
  return (
    row.NombreCompleto ||
    [row.Nombre, row.ApellidoPaterno, row.ApellidoMaterno].filter(Boolean).join(' ') ||
    'Sin nombre'
  );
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
  if (!row.Cruce1 && !row.Cruce2) return '-';
  return `Entre ${toText(row.Cruce1)} y ${toText(row.Cruce2)}`;
}

function openModule(moduleName) {
  const modules = {
    busqueda: document.getElementById('modBusqueda'),
    alta: document.getElementById('modAlta'),
    pagos: document.getElementById('modPagos'),
    historial: document.getElementById('modHistorial'),
  };

  const tabs = {
    busqueda: document.getElementById('tabBusqueda'),
    alta: document.getElementById('tabAlta'),
    pagos: document.getElementById('tabPagos'),
    historial: document.getElementById('tabHistorial'),
  };

  Object.keys(modules).forEach((key) => {
    if (key === moduleName) {
      modules[key].classList.remove('hidden');
      tabs[key].classList.remove('bg-slate-100', 'text-slate-700');
      tabs[key].classList.add('bg-teal-700', 'text-white');
    } else {
      modules[key].classList.add('hidden');
      tabs[key].classList.add('bg-slate-100', 'text-slate-700');
      tabs[key].classList.remove('bg-teal-700', 'text-white');
    }
  });
}

function updateDetalleContribuyente(row) {
  const panel = document.getElementById('detalleContribuyente');
  if (!row) {
    panel.classList.add('hidden');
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

function getAdeudoId(row) {
  return row.IdAdeudo || row.AdeudoId || row.Id || row.Folio || '';
}

function getAdeudoImporte(row) {
  const base = Number(row.TotalAdeudo || row.ImporteBase || row.Importe || row.Total || row.Saldo || row.SaldoActual || row.Monto || 0);
  const recargos = Number(row.Recargos || row.ImporteRecargo || 0);
  if (Number.isFinite(Number(row.TotalAdeudo))) {
    return Number(row.TotalAdeudo || 0);
  }
  return base + recargos;
}

function getAdeudoContribuyente(row) {
  return row.NombreCompleto || row.Contribuyente || row.Nombre || 'Sin nombre';
}

function getAdeudoCuenta(row) {
  return row.CuentaDepto || row.NumeroLicencia || row.CuentaOLicencia || '-';
}

function getAdeudoConcepto(row) {
  return row.Concepto || row.Descripcion || row.ConceptoAdeudo || row.Tipo || row.Clave || 'Adeudo';
}

function renderContribuyentes(rows) {
  const tbody = document.getElementById('tblContribuyentes');
  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="5" class="px-3 py-3 text-slate-500">Sin resultados.</td></tr>';
    updateDetalleContribuyente(null);
    return;
  }

  tbody.innerHTML = rows
    .map((row, index) => {
      const tipo = getTipoPersona(row);
      return `
        <tr class="border-b border-slate-100">
          <td class="px-3 py-2">${row.IdContribuyente || ''}</td>
          <td class="px-3 py-2">${row.RFC || ''}</td>
          <td class="px-3 py-2">${getContribuyenteName(row)}</td>
          <td class="px-3 py-2">${tipo}</td>
          <td class="px-3 py-2 flex flex-wrap gap-2">
            <button class="px-2 py-1 rounded bg-slate-200 text-slate-800" onclick="verDetalleBusqueda(${index})">Ver ficha</button>
            <button class="px-2 py-1 rounded bg-indigo-700 text-white" onclick="irAHistorialDesdeBusqueda(${index})">Historial</button>
            <button class="px-2 py-1 rounded bg-slate-900 text-white" onclick="seleccionarContribuyenteDesdeBusqueda(${index})">Seleccionar</button>
          </td>
        </tr>
      `;
    })
    .join('');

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

  tbody.innerHTML = rows
    .map((row, index) => {
      const contribuyente = getAdeudoContribuyente(row);
      const cuentaDepto = getAdeudoCuenta(row);
      const concepto = row.Concepto || '-';
      const descripcion = row.ConceptoAdeudo || row.Descripcion || row.Tipo || row.Clave || 'Adeudo';
      const importeBase = Number(row.ImporteBase || row.Importe || 0);
      const recargos = Number(row.Recargos || row.ImporteRecargo || 0);
      const total = getAdeudoImporte(row);
      return `
        <tr class="border-b border-slate-100">
          <td class="px-3 py-2">
            <input type="checkbox" class="adeudo-check" data-index="${index}" checked>
          </td>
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
    })
    .join('');
}

function renderHistorialPagos(rows) {
  const tbody = document.getElementById('tblHistorialPagos');
  if (!tbody) return;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="10" class="px-3 py-3 text-slate-500">Sin pagos para los filtros capturados.</td></tr>';
    return;
  }

  tbody.innerHTML = rows
    .map((row, index) => {
      const descripcion = row.Descripcion || row.Concepto || '-';
      // ✅ OBTÉN EL NOMBRE: primero intenta NombreCompleto, luego Nombre
      const nombre = row.NombreCompleto || row.Nombre || getHistorialNombre(row) || '-';
      
      return `
        <tr class="border-b border-slate-100">
          <td class="px-3 py-2">${toText(row.Recibo)}</td>
          <td class="px-3 py-2">${toText(row.CuentaDepto)}</td>
          <td class="px-3 py-2">${nombre}</td>  <!-- ✅ AQUÍ MOSTRARÁ EL NOMBRE -->
          <td class="px-3 py-2">${toText(row.Departamento)}</td>
          <td class="px-3 py-2">${toText(descripcion)}</td>
          <td class="px-3 py-2">${currency(row.Importe)}</td>
          <td class="px-3 py-2">${formatDate(row.FechaPago)}</td>
          <td class="px-3 py-2">${toText(row.Caja)}</td>
          <td class="px-3 py-2">${toText(row.Estado)}</td>
          <td class="px-3 py-2">
            <div class="flex gap-2">
              <button class="px-2 py-1 rounded bg-slate-200 text-slate-800" onclick="verDetallePagoHistorial(${index})">Detalle</button>
              <button class="px-2 py-1 rounded bg-indigo-700 text-white" onclick="imprimirPagoHistorial(${index})">Imprimir</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderPagoDetalleGrid(row) {
  const container = document.getElementById('pagoDetalleGrid');
  if (!container) return;

  const preferredOrder = [
    'IdContribuyente',        // ✅ AÑADE ESTO PRIMERO
    'NombreCompleto',         // ✅ RENOMBRA PARA QUE APAREZCA COMO "Contribuyente"
    'Recibo',
    'CuentaDepto',
    'Departamento',
    'DepartamentoDescripcion',
    'Concepto',
    'Descripcion',
    'Importe',
    'FechaPago',
    'FechaVence',
    'Estado',
    'Caja',
    'ClaveUsuario',
    'Direccion',
    'Colonia',
    // ❌ Quita 'Nombre' de aquí
  ];

  const keys = Object.keys(row || {});
  const ordered = [
    ...preferredOrder.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !preferredOrder.includes(k)),
  ];

  container.innerHTML = ordered
    .map((key) => {
      // ✅ PERSONALIZA LAS ETIQUETAS
      let label = fieldLabelFromKey(key);
      if (key === 'IdContribuyente') label = 'ID Contribuyente';
      if (key === 'NombreCompleto') label = 'Contribuyente';
      
      const rawValue = key === 'NombreCompleto' ? (row.NombreCompleto || row.Nombre || row.Contribuyente || '-') : row[key];
      const value =
        key === 'Importe' ? currency(rawValue) : (key.toLowerCase().includes('fecha') ? formatDate(rawValue) : toText(rawValue));
      return `
        <div class="rounded-xl border border-slate-200 p-3">
          <p class="text-xs font-bold uppercase tracking-wide text-slate-500">${label}</p>
          <p class="mt-1 text-sm text-slate-900 break-words">${escapeHtml(value)}</p>
        </div>
      `;
    })
    .join('');
}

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
  if (!modal) return;
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function verDetallePagoHistorial(index) {
  const row = currentHistorialPagos[index];
  if (!row) return;
  abrirDetallePago(row);
}

function buildPrintablePagoHtml(row) {
  const fields = Object.entries(row || {})
    .map(([key, value]) => {
      const formatted = key === 'Importe' ? currency(value) : (key.toLowerCase().includes('fecha') ? formatDate(value) : toText(value));
      const safeLabel = escapeHtml(fieldLabelFromKey(key));
      const safeValue = escapeHtml(formatted);
      return `<tr><td style="padding:8px;border:1px solid #d1d5db;font-weight:600;background:#f8fafc;">${safeLabel}</td><td style="padding:8px;border:1px solid #d1d5db;">${safeValue}</td></tr>`;
    })
    .join('');

  return `
    <!doctype html>
    <html lang="es">
      <head>
        <meta charset="UTF-8">
        <title>Detalle de Pago</title>
      </head>
      <body style="font-family:Arial,sans-serif;padding:20px;color:#0f172a;">
        <h1 style="margin:0 0 8px 0;font-size:20px;">Detalle de Pago</h1>
        <p style="margin:0 0 16px 0;color:#334155;">Generado el ${escapeHtml(new Date().toLocaleString('es-MX'))}</p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">${fields}</table>
      </body>
    </html>
  `;
}

function imprimirPago(row) {
  if (!row) return;
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) {
    showMessage('historialStatus', 'No se pudo abrir la ventana de impresion. Verifica el bloqueador de ventanas.', true);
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
  if (!row) return;
  imprimirPago(row);
}

function imprimirDetallePagoActual() {
  if (!currentPagoDetalle) {
    showMessage('historialStatus', 'No hay un pago seleccionado para imprimir.', true);
    return;
  }
  imprimirPago(currentPagoDetalle);
}

async function buscarContribuyentes() {
  const term = document.getElementById('searchTerm').value.trim();

  if (!term) {
    showMessage('searchStatus', 'Debes capturar un RFC o nombre antes de buscar.', true);
    return;
  }

  showMessage('searchStatus', 'Buscando...');

  try {
    const response = await fetch(`/api/contribuyentes?term=${encodeURIComponent(term)}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'No fue posible buscar contribuyentes.');
    }

    currentSearchResults = data.data || [];
    renderContribuyentes(currentSearchResults);
    showMessage('searchStatus', `Resultados encontrados: ${data.total || 0}`);
  } catch (error) {
    showMessage('searchStatus', error.message, true);
  }
}

async function buscarAdeudosContribuyente() {
  const term = document.getElementById('adeudosTermino').value.trim();

  if (!term) {
    showMessage('pagoStatus', 'Debes capturar un nombre para buscar adeudos.', true);
    return;
  }

  showMessage('pagoStatus', 'Buscando adeudos por nombre...');

  try {
    const response = await fetch(`/api/contribuyentes/adeudos/buscar?term=${encodeURIComponent(term)}`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'No fue posible buscar adeudos.');
    }

    currentAdeudos = data.data || [];
    renderAdeudos(currentAdeudos);

    const uniqueIds = [...new Set(currentAdeudos.map((row) => Number(row.IdContribuyente)).filter(Boolean))];
    if (uniqueIds.length === 1) {
      currentContribuyenteId = uniqueIds[0];
      document.getElementById('adeudosIdContribuyente').value = String(currentContribuyenteId);
    } else {
      currentContribuyenteId = null;
      document.getElementById('adeudosIdContribuyente').value = '';
    }

    const total = Number(data.totalAdeudo || 0);
    document.getElementById('adeudosTotal').textContent = `Total adeudos: ${currency(total)}`;
    showMessage('pagoStatus', `Adeudos encontrados: ${data.total || 0}`);
    openModule('pagos');
  } catch (error) {
    showMessage('pagoStatus', error.message, true);
  }
}

function verDetalleBusqueda(index) {
  const row = currentSearchResults[index];
  if (!row) return;
  currentSelectedRow = row;
  updateDetalleContribuyente(row);
}

async function seleccionarContribuyenteYConsultar(idContribuyente) {
  currentContribuyenteId = Number(idContribuyente);
  document.getElementById('adeudosIdContribuyente').value = currentContribuyenteId;
  openModule('pagos');
  showMessage('pagoStatus', `Contribuyente seleccionado: ${currentContribuyenteId}`);
  await consultarAdeudos();
}

async function seleccionarContribuyenteYConsultarHistorial(idContribuyente) {
  try {
    // ✅ Obtener el CuentaDepto del backend
    const cuentaDeptoResponse = await fetch(`/api/contribuyentes/${idContribuyente}/cuenta-depto`);
    const cuentaDeptoData = await cuentaDeptoResponse.json();

    if (!cuentaDeptoResponse.ok || !cuentaDeptoData.success) {
      throw new Error(cuentaDeptoData.message || 'No se pudo obtener la cuenta.');
    }

    const cuentaDepto = cuentaDeptoData.cuentaDepto;

    currentContribuyenteId = Number(idContribuyente);
    document.getElementById('histCuentaDepto').value = cuentaDepto; // ✅ CORRECTO
    
    openModule('historial');
    showMessage('historialStatus', `Consultando historial para: ${idContribuyente}`);
    
    await consultarHistorialPagos();
    
  } catch (error) {
    showMessage('historialStatus', error.message, true);
    if (notify) {
      await notify.error('Error', error.message);
    }
  }
}

async function seleccionarContribuyenteDesdeBusqueda(index) {
  const row = currentSearchResults[index];
  if (!row) return;
  currentSelectedRow = row;
  updateDetalleContribuyente(row);
  await seleccionarContribuyenteYConsultar(row.IdContribuyente);
}

async function seleccionarDesdeDetalle() {
  if (!currentSelectedRow || !currentSelectedRow.IdContribuyente) {
    showMessage('searchStatus', 'Selecciona primero un contribuyente de la busqueda.', true);
    return;
  }

  await seleccionarContribuyenteYConsultar(currentSelectedRow.IdContribuyente);
}

async function seleccionarHistorialDesdeDetalle() {
  if (!currentSelectedRow || !currentSelectedRow.IdContribuyente) {
    showMessage('searchStatus', 'Selecciona primero un contribuyente de la busqueda.', true);
    return;
  }

  await seleccionarContribuyenteYConsultarHistorial(currentSelectedRow.IdContribuyente);
}

async function irAHistorialDesdeBusqueda(index) {
  const row = currentSearchResults[index];
  if (!row) return;
  currentSelectedRow = row;
  updateDetalleContribuyente(row);
  await seleccionarContribuyenteYConsultarHistorial(row.IdContribuyente);
}

async function guardarContribuyente(event) {
  event.preventDefault();

  const formData = new FormData(event.target);
  const payload = Object.fromEntries(formData.entries());

  payload.IdContribuyente = Number(payload.IdContribuyente || 0);
  payload.PersonaMoral = payload.PersonaMoral === '' ? null : Number(payload.PersonaMoral);

  showMessage('altaStatus', 'Guardando contribuyente...');

  try {
    const response = await fetch('/api/contribuyentes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    if (!response.ok || !data.success) {
      throw new Error(data.message || 'No fue posible guardar el contribuyente.');
    }

    currentContribuyenteId = payload.IdContribuyente;
    showMessage('altaStatus', 'Contribuyente guardado correctamente.');
    if (notify) {
      notify.toast('Contribuyente guardado correctamente.', 'success');
    }
    event.target.reset();
  } catch (error) {
    showMessage('altaStatus', error.message, true);
    if (notify) {
      await notify.error('No se pudo guardar', error.message);
    }
  }
}

async function consultarAdeudos() {
  const idInput = document.getElementById('adeudosIdContribuyente').value;
  const idContribuyente = Number(idInput || currentContribuyenteId || 0);

  if (!idContribuyente) {
    showMessage('pagoStatus', 'Ingresa un IdContribuyente valido para consultar adeudos.', true);
    return;
  }

  currentContribuyenteId = idContribuyente;
  showMessage('pagoStatus', 'Consultando adeudos...');

  try {
    const response = await fetch(`/api/contribuyentes/${idContribuyente}/adeudos`);
    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'No fue posible consultar adeudos.');
    }

    currentAdeudos = data.adeudos || [];
    renderAdeudos(currentAdeudos);

    const total = Number(data.totalAdeudos || 0);
    document.getElementById('adeudosTotal').textContent = `Total adeudos: ${currency(total)}`;
    showMessage('pagoStatus', `Adeudos cargados: ${currentAdeudos.length}`);
  } catch (error) {
    showMessage('pagoStatus', error.message, true);
  }
}

async function pagarSeleccionados() {
  const idContribuyente = Number(currentContribuyenteId || document.getElementById('adeudosIdContribuyente').value);
  
  if (!idContribuyente) {
    showMessage('pagoStatus', 'Debes seleccionar un contribuyente primero.', true);
    return;
  }

  const checks = Array.from(document.querySelectorAll('.adeudo-check'));
  
  const seleccionados = checks
    .filter((input) => input.checked)
    .map((input) => {
      const index = Number(input.dataset.index);
      const row = currentAdeudos[index];
      
      console.log(`Adeudo ${index}:`, row);
      
      return {
        cuentaDepto: row.CuentaDepto || '',
        concepto: row.Concepto || '',           // ✅ '03001'
        referencia: row.Referencia || '',       // Si existe
        fechaVence: row.FechaVence || '',
        descripcion: row.ConceptoAdeudo || '',  // ✅ 'AGUA POTABLE CUOTA FIJA'
        importe: row.TotalAdeudo || 0           // ✅ 44.5
      };
    })
    .filter((item) => {
      console.log('Item:', item, 'Importe > 0?', item.importe > 0);
      return item.importe > 0;
    });

  console.log('Adeudos seleccionados:', seleccionados);

  if (!seleccionados.length) {
    showMessage('pagoStatus', 'Selecciona al menos un adeudo con importe mayor a cero.', true);
    if (typeof notify !== 'undefined') {
      await notify.warning('Sin adeudos', 'Selecciona al menos un adeudo con importe mayor a cero.');
    }
    return;
  }

  const totalSeleccionado = seleccionados.reduce((total, item) => total + Number(item.importe || 0), 0);

  if (typeof notify !== 'undefined') {
    const confirmed = await notify.confirm({
      title: 'Confirmar pago',
      text: `Se aplicará un pago por ${currency(totalSeleccionado)} en ${seleccionados.length} adeudo(s).`,
      confirmButtonText: 'Si, pagar',
      cancelButtonText: 'Cancelar',
      icon: 'question',
    });

    if (!confirmed) {
      showMessage('pagoStatus', 'Pago cancelado por el usuario.', true);
      return;
    }
  }

  const payload = {
    adeudos: seleccionados,
    Referencia: document.getElementById('pagoReferencia')?.value.trim() || '1',
    ClaveUsuario: document.getElementById('pagoClaveUsuario')?.value.trim() || 'WEB',
  };

  console.log('Payload enviando:', JSON.stringify(payload, null, 2));

  showMessage('pagoStatus', 'Registrando pago...');

  try {
    const response = await fetch(`/api/contribuyentes/${idContribuyente}/pagos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'No fue posible registrar el pago.');
    }

    showMessage('pagoStatus', `Pago registrado. Folio: ${data.recibo}`);
    
    if (typeof notify !== 'undefined') {
      await notify.success('Pago registrado', `Folio de recibo: ${data.recibo}`);
    }

    // Fuerza recarga de datos después del pago
currentAdeudos = [];
document.getElementById('adeudosTotal').textContent = 'Total adeudos: $0.00';

// Limpia la tabla
const tbody = document.querySelector('table tbody');
if (tbody) tbody.innerHTML = '';

// Espera 1 segundo y recarga
setTimeout(async () => {
  await consultarAdeudos();
}, 1000);
    
  } catch (error) {
    console.error('Error en pagarSeleccionados:', error);
    showMessage('pagoStatus', error.message, true);
    if (typeof notify !== 'undefined') {
      await notify.error('Error al pagar', error.message);
    }
  }
}

async function consultarHistorialPagos() {
  const cuentaDepto = document.getElementById('histCuentaDepto').value.trim();
  const recibo = document.getElementById('histRecibo').value.trim();
  const termino = document.getElementById('histTermino').value.trim();
  const estado = document.getElementById('histEstado').value.trim();
  const fechaInicio = document.getElementById('histFechaInicio').value;
  const fechaFin = document.getElementById('histFechaFin').value;
  const limit = Number(document.getElementById('histLimit').value || 100);

  if (!cuentaDepto && !recibo && !termino && !estado && !fechaInicio && !fechaFin) {
    showMessage('historialStatus', 'Captura al menos un filtro para consultar historial.', true);
    return;
  }

  const params = new URLSearchParams();
  if (cuentaDepto) params.set('cuentaDepto', cuentaDepto);
  if (recibo) params.set('recibo', recibo);
  if (termino) params.set('termino', termino);
  if (estado) params.set('estado', estado);
  if (fechaInicio) params.set('fechaInicio', fechaInicio);
  if (fechaFin) params.set('fechaFin', fechaFin);
  if (Number.isFinite(limit)) params.set('limit', String(limit));

  showMessage('historialStatus', 'Consultando historial de pagos...');

  try {
    const response = await fetch(`/api/contribuyentes/historial-pagos?${params.toString()}`);
    const parsed = await parseApiResponse(response);

    if (!parsed.isJson) {
      throw new Error(
        'La API devolvio HTML en lugar de JSON. Verifica que el servidor este reiniciado y que la ruta exista: /api/contribuyentes/historial-pagos.'
      );
    }

    const data = parsed.data;

    if (!response.ok || !data.success) {
      throw new Error(data.message || 'No fue posible consultar historial de pagos.');
    }

    currentHistorialPagos = data.data || [];
    renderHistorialPagos(currentHistorialPagos);
    showMessage('historialStatus', `Pagos encontrados: ${data.total || 0}`);
  } catch (error) {
    showMessage('historialStatus', error.message, true);
    if (notify) {
      await notify.error('Error en historial', error.message);
    }
  }
}

function setupTabs() {
  document.getElementById('tabBusqueda').addEventListener('click', () => openModule('busqueda'));
  document.getElementById('tabAlta').addEventListener('click', () => openModule('alta'));
  document.getElementById('tabPagos').addEventListener('click', () => openModule('pagos'));
  document.getElementById('tabHistorial').addEventListener('click', () => openModule('historial'));
}

document.getElementById('btnBuscar').addEventListener('click', buscarContribuyentes);
document.getElementById('btnSeleccionarDesdeDetalle').addEventListener('click', seleccionarDesdeDetalle);
document.getElementById('btnHistorialDesdeDetalle').addEventListener('click', seleccionarHistorialDesdeDetalle);
document.getElementById('formAlta').addEventListener('submit', guardarContribuyente);
document.getElementById('btnBuscarAdeudosContribuyente').addEventListener('click', buscarAdeudosContribuyente);
document.getElementById('btnConsultarAdeudos').addEventListener('click', consultarAdeudos);
document.getElementById('btnPagar').addEventListener('click', pagarSeleccionados);
document.getElementById('btnHistorialPagos').addEventListener('click', consultarHistorialPagos);
document.getElementById('btnCerrarDetallePago').addEventListener('click', cerrarDetallePago);
document.getElementById('btnImprimirDetallePago').addEventListener('click', imprimirDetallePagoActual);

document.getElementById('pagoDetalleModal').addEventListener('click', (event) => {
  if (event.target.id === 'pagoDetalleModal') {
    cerrarDetallePago();
  }
});

document.getElementById('searchTerm').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    buscarContribuyentes();
  }
});

setupTabs();
openModule('busqueda');

window.verDetalleBusqueda = verDetalleBusqueda;
window.seleccionarContribuyenteDesdeBusqueda = seleccionarContribuyenteDesdeBusqueda;
window.irAHistorialDesdeBusqueda = irAHistorialDesdeBusqueda;
window.verDetallePagoHistorial = verDetallePagoHistorial;
window.imprimirPagoHistorial = imprimirPagoHistorial;

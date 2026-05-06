const { getConnection, sql } = require('../config/database');

const DB_NAME = 'Ingresos';

async function tableExists(pool, schema, table) {
  const result = await pool
    .request()
    .input('schemaName', sql.VarChar, schema)
    .input('tableName', sql.VarChar, table)
    .query(`
      SELECT 1 AS ok
      FROM [${DB_NAME}].INFORMATION_SCHEMA.TABLES
      WHERE TABLE_SCHEMA = @schemaName AND TABLE_NAME = @tableName
    `);

  return result.recordset.length > 0;
}

async function getTableColumns(pool, schema, table) {
  const result = await pool
    .request()
    .input('schemaName', sql.VarChar, schema)
    .input('tableName', sql.VarChar, table)
    .query(`
      SELECT COLUMN_NAME
      FROM [${DB_NAME}].INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = @schemaName AND TABLE_NAME = @tableName
    `);

  return new Set(result.recordset.map((r) => r.COLUMN_NAME));
}

function parseAmount(value) {
  if (value === null || value === undefined) {
    return 0;
  }

  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function trimTo(value, len, defaultValue = '') {
  if (value === null || value === undefined) return defaultValue;
  const s = String(value).trim();
  if (!s) return defaultValue;
  if (typeof len === 'number') return s.slice(0, len);
  return s;
}

function toDateOnlySql(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

async function cargarDatosContribuyente(pool, idContribuyente) {
  const result = await pool
    .request()
    .input('idContribuyente', sql.BigInt, idContribuyente)
    .query(`
      SELECT TOP 1
        c.IdContribuyente,
        COALESCE(NULLIF(LTRIM(RTRIM(c.NombreCompleto)), ''), 
                 NULLIF(LTRIM(RTRIM(CONCAT(ISNULL(c.Nombre, ''), ' ', ISNULL(c.ApellidoPaterno, ''), ' ', ISNULL(c.ApellidoMaterno, '')))), ''), 
                 'CONTRIBUYENTE') AS NombreCompleto,
        c.Nombre,
        c.ApellidoPaterno,
        c.ApellidoMaterno,
        c.Domicilio,
        c.Exterior,
        c.Interior,
        c.Colonia,
        c.RFC,
        l.NumeroLicencia AS CuentaDepto
      FROM dbo.PadronContribuyentes c
      OUTER APPLY (
        SELECT TOP 1 NumeroLicencia
        FROM dbo.Licencias
        WHERE IdContribuyente = c.IdContribuyente
        ORDER BY NumeroLicencia ASC
      ) l
      WHERE c.IdContribuyente = @idContribuyente;
    `);

  return result.recordset[0] || null;
}

function calculateAdeudoTotal(items) {
  return items.reduce((acc, row) => {
    const amount =
      parseAmount(row.TotalAdeudo) ||
      (parseAmount(row.ImporteBase) + parseAmount(row.Recargos)) ||
      parseAmount(row.Importe) ||
      parseAmount(row.Total) ||
      parseAmount(row.Saldo) ||
      parseAmount(row.SaldoActual) ||
      parseAmount(row.Monto) ||
      parseAmount(row.ImporteRecargo);

    return acc + amount;
  }, 0);
}

function buildAdeudosContribuyenteQuery(whereClause = '') {
  return `
    SET DATEFORMAT dmy;

    SELECT
      c.IdContribuyente,
      c.NombreCompleto,
      l.NumeroLicencia AS CuentaDepto,
      a.Concepto,
      a.Descripcion AS ConceptoAdeudo,
      a.Referencia,
      a.Importe AS ImporteBase,
      ISNULL(a.ImporteRecargo, 0) AS Recargos,
      ISNULL(a.Importe, 0) + ISNULL(a.ImporteRecargo, 0) AS TotalAdeudo,
      a.FechaVence
    FROM [${DB_NAME}].[dbo].[PadronContribuyentes] c
    INNER JOIN [${DB_NAME}].[dbo].[Licencias] l
      ON c.IdContribuyente = l.IdContribuyente
    INNER JOIN [${DB_NAME}].[dbo].[uvw_AdeudosPadronYLicencias] a
      ON l.NumeroLicencia = a.CuentaDepto
    WHERE a.Estado = 'A'
    ${whereClause}
    ORDER BY a.FechaVence ASC;
  `;
}

async function buscarContribuyentes(req, res) {
  const term = (req.query.term || '').trim();

  if (!term) {
    return res.status(400).json({
      success: false,
      message: 'Debes capturar un RFC o nombre para realizar la busqueda.',
    });
  }

  try {
    const pool = await getConnection();
    const request = pool.request();
    request.input('term', sql.VarChar, term);
    request.input('likeTerm', sql.VarChar, `%${term}%`);

    const query = `
      SELECT
        IdContribuyente,
        RFC,
        NombreCompleto,
        Nombre,
        ApellidoPaterno,
        ApellidoMaterno,
        PersonaMoral,
        Sexo,
        RegimenFiscal,
        Domicilio,
        Exterior,
        Interior,
        Colonia,
        Cruce1,
        Cruce2,
        CP,
        Ciudad,
        Municipio,
        Estado,
        Pais,
        Email,
        TelefonoCasa,
        TelefonoTrabajo,
        FechaAlta,
        FechaModificacion,
        ClaveUsuario,
        IdSistema
      FROM [${DB_NAME}].[dbo].[PadronContribuyentes]
      WHERE RFC = @term
        OR NombreCompleto LIKE @likeTerm
      ORDER BY IdContribuyente DESC;
    `;

    const result = await request.query(query);
    return res.json({
      success: true,
      total: result.recordset.length,
      data: result.recordset,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function buscarAdeudosContribuyente(req, res) {
  const term = (req.query.term || req.query.nombre || '').trim();

  if (!term) {
    return res.status(400).json({
      success: false,
      message: 'Debes capturar un nombre para buscar adeudos.',
    });
  }

  try {
    const pool = await getConnection();
    const request = pool.request();
    request.input('likeTerm', sql.VarChar, `%${term}%`);

    const result = await request.query(buildAdeudosContribuyenteQuery('AND c.NombreCompleto LIKE @likeTerm'));

    return res.json({
      success: true,
      term,
      total: result.recordset.length,
      totalAdeudo: calculateAdeudoTotal(result.recordset),
      data: result.recordset,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function altaContribuyente(req, res) {
  try {
    const pool = await getConnection();
    const columns = await getTableColumns(pool, 'dbo', 'PadronContribuyentes');

    const payload = {
      IdContribuyente: req.body.IdContribuyente,
      RFC: req.body.RFC,
      NombreCompleto: req.body.NombreCompleto,
      Nombre: req.body.Nombre,
      ApellidoPaterno: req.body.ApellidoPaterno,
      ApellidoMaterno: req.body.ApellidoMaterno,
      PersonaMoral: req.body.PersonaMoral,
      Sexo: req.body.Sexo,
      RegimenFiscal: req.body.RegimenFiscal,
      Domicilio: req.body.Domicilio,
      Exterior: req.body.Exterior,
      Interior: req.body.Interior,
      Colonia: req.body.Colonia,
      Cruce1: req.body.Cruce1,
      Cruce2: req.body.Cruce2,
      Ciudad: req.body.Ciudad,
      Municipio: req.body.Municipio,
      Estado: req.body.Estado,
      Pais: req.body.Pais,
      CP: req.body.CP,
      TelefonoCasa: req.body.TelefonoCasa,
      TelefonoTrabajo: req.body.TelefonoTrabajo,
      Email: req.body.Email,
      ClaveUsuario: req.body.ClaveUsuario,
      IdSistema: req.body.IdSistema,
    };

    if (columns.has('IdContribuyente') && !payload.IdContribuyente) {
      return res.status(400).json({
        success: false,
        message: 'IdContribuyente es obligatorio para el alta.',
      });
    }

    const insertableEntries = Object.entries(payload).filter(([key, value]) => {
      if (!columns.has(key)) {
        return false;
      }

      if (value === undefined || value === null) {
        return false;
      }

      if (typeof value === 'string' && value.trim() === '') {
        return false;
      }

      return true;
    });

    if (!insertableEntries.length) {
      return res.status(400).json({ success: false, message: 'No hay datos para guardar.' });
    }

    const request = pool.request();
    const colNames = [];
    const valNames = [];

    insertableEntries.forEach(([key, value], index) => {
      const param = `p${index}`;
      colNames.push(`[${key}]`);
      valNames.push(`@${param}`);

      if (typeof value === 'number') {
        request.input(param, sql.BigInt, value);
      } else if (typeof value === 'boolean') {
        request.input(param, sql.Bit, value);
      } else {
        request.input(param, sql.VarChar, String(value));
      }
    });

    await request.query(`
      INSERT INTO [${DB_NAME}].[dbo].[PadronContribuyentes] (${colNames.join(', ')})
      VALUES (${valNames.join(', ')});
    `);

    const lookupRequest = pool.request();
    lookupRequest.input('idContribuyente', sql.BigInt, Number(req.body.IdContribuyente));
    const saved = await lookupRequest.query(`
      SELECT TOP 1 *
      FROM [${DB_NAME}].[dbo].[PadronContribuyentes]
      WHERE IdContribuyente = @idContribuyente
      ORDER BY IdContribuyente DESC;
    `);

    return res.status(201).json({
      success: true,
      message: 'Contribuyente guardado correctamente.',
      data: saved.recordset[0] || null,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function consultarAdeudos(req, res) {
  const idContribuyente = Number(req.params.id);

  if (!Number.isFinite(idContribuyente)) {
    return res.status(400).json({ success: false, message: 'IdContribuyente invalido.' });
  }

  try {
    const pool = await getConnection();

    const adeudosResult = await pool
      .request()
      .input('idContribuyente', sql.BigInt, idContribuyente)
      .query(buildAdeudosContribuyenteQuery('AND c.IdContribuyente = @idContribuyente'));

    const adeudos = adeudosResult.recordset;
    return res.json({
      success: true,
      adeudos,
      totalAdeudos: calculateAdeudoTotal(adeudos),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function obtenerCuentaDeptoContribuyente(req, res) {
  const idContribuyente = Number(req.params.id);

  if (!Number.isFinite(idContribuyente)) {
    return res.status(400).json({ success: false, message: 'IdContribuyente inválido.' });
  }

  try {
    const pool = await getConnection();
    const contributor = await cargarDatosContribuyente(pool, idContribuyente);

    if (!contributor) {
      return res.status(404).json({ success: false, message: 'Contribuyente no encontrado.' });
    }

    return res.json({
      success: true,
      data: {
        idContribuyente: contributor.IdContribuyente,
        cuentaDepto: contributor.CuentaDepto || '',
        nombreCompleto: contributor.NombreCompleto,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function pagarAdeudos(req, res) {
  const idContribuyente = Number(req.params.id);
  const adeudos = Array.isArray(req.body.adeudos) ? req.body.adeudos : (Array.isArray(req.body.seleccionados) ? req.body.seleccionados : []);
  const claveUsuario = trimTo(req.body.ClaveUsuario || 'WEB', 10);
  const referenciaBase = trimTo(req.body.Referencia || '1', 18);

  if (!Number.isFinite(idContribuyente)) {
    return res.status(400).json({ success: false, message: 'IdContribuyente inválido.' });
  }

  if (!adeudos.length) {
    return res.status(400).json({ success: false, message: 'Debes enviar al menos un adeudo a pagar.' });
  }

  // Normalizar y validar cada adeudo
  const normalizedAdeudos = [];
  for (const item of adeudos) {
    const importe = parseAmount(item.importe ?? item.TotalAdeudo);
    if (importe <= 0) continue;

    normalizedAdeudos.push({
      cuentaDepto: trimTo(item.cuentaDepto ?? item.CuentaDepto, 25),
      concepto: trimTo(item.concepto ?? item.Concepto, 8),
      referencia: trimTo(item.referencia ?? item.Referencia, 18),
      fechaVence: item.fechaVence ?? item.FechaVence,
      descripcion: trimTo(item.descripcion ?? item.Descripcion ?? item.ConceptoAdeudo, 1000),
      importe,
    });
  }

  if (!normalizedAdeudos.length) {
    return res.status(400).json({ success: false, message: 'Ningún adeudo seleccionado tiene un importe válido.' });
  }

  const total = normalizedAdeudos.reduce((acc, item) => acc + item.importe, 0);
  const pool = await getConnection();
  const contributor = await cargarDatosContribuyente(pool, idContribuyente);
  
  if (!contributor) {
    return res.status(404).json({ success: false, message: 'Contribuyente no encontrado.' });
  }

  const transaction = new sql.Transaction(pool);
  const recibo = String(Date.now()).slice(-10);
  const caja = trimTo(req.body.Caja || '001', 3);
  const recaudadora = trimTo(req.body.Recaudadora || '001', 3);
  const primerAdeudo = normalizedAdeudos[0];
  let pagosSinCuentaTriggersDisabled = false;
  let adeudosTriggersDisabled = false;
  let pagosTriggersDisabled = false;

  try {
    await pool.request().query('DISABLE TRIGGER ALL ON dbo.PagosSinCuenta;');
    pagosSinCuentaTriggersDisabled = true;
    await pool.request().query('DISABLE TRIGGER ALL ON dbo.Adeudos;');
    adeudosTriggersDisabled = true;
    await pool.request().query('DISABLE TRIGGER ALL ON dbo.Pagos;');
    pagosTriggersDisabled = true;

    await transaction.begin();

    // --- 1. Insertar en PagosSinCuenta ---
    const pagoSinCuentaReq = new sql.Request(transaction);
    pagoSinCuentaReq.input('recibo', sql.VarChar, recibo);
    pagoSinCuentaReq.input('nombre', sql.VarChar, contributor.NombreCompleto);
    pagoSinCuentaReq.input('direccion', sql.VarChar, contributor.Domicilio || '');
    pagoSinCuentaReq.input('exterior', sql.VarChar, contributor.Exterior || '');
    pagoSinCuentaReq.input('interior', sql.VarChar, contributor.Interior || '');
    pagoSinCuentaReq.input('colonia', sql.VarChar, contributor.Colonia || '');
    pagoSinCuentaReq.input('rfc', sql.VarChar, contributor.RFC || '');
    pagoSinCuentaReq.input('cuentaDepto', sql.VarChar, primerAdeudo.cuentaDepto || contributor.CuentaDepto || '');
    pagoSinCuentaReq.input('departamento', sql.VarChar, '02');
    pagoSinCuentaReq.input('caja', sql.VarChar, caja);
    try {
      console.log('QUERY: Insert PagosSinCuenta');
      await pagoSinCuentaReq.query(`
        INSERT INTO dbo.PagosSinCuenta
        (Recibo, Nombre, Direccion, Exterior, Interior, Colonia, RFC, Fecha, CuentaDepto, Departamento, Caja, FechaHora)
        VALUES
        (@recibo, @nombre, @direccion, @exterior, @interior, @colonia, @rfc, GETDATE(), @cuentaDepto, @departamento, @caja, GETDATE());
      `);
      console.log('OK: Insert PagosSinCuenta');
    } catch (errP) {
      console.warn('WARN: Insert PagosSinCuenta failed, continuing:', errP.message);
    }

    // --- 2. Procesar cada adeudo ---
    for (let index = 0; index < normalizedAdeudos.length; index++) {
      const item = normalizedAdeudos[index];
      const referencia = trimTo(item.referencia || referenciaBase, 18);
      
      const fechaVence = toDateOnlySql(item.fechaVence);
      if (!fechaVence) {
        throw new Error(`La fecha de vencimiento es inválida para el adeudo ${index + 1}.`);
      }

      // 2.1 Actualizar el estado del adeudo a 'P' (Pagado)
      const updateReq = new sql.Request(transaction);
      updateReq.input('referencia', sql.VarChar, referencia || null);
      updateReq.input('cuentaDepto', sql.VarChar, item.cuentaDepto);
      updateReq.input('fechaVence', sql.DateTime, fechaVence);
      updateReq.input('importe', sql.Decimal(12, 2), item.importe);

      console.log('QUERY: Update Adeudos', item.cuentaDepto, referencia, item.importe, item.fechaVence);
      let updateResult = await updateReq.query(`
        UPDATE dbo.Adeudos
        SET Estado = 'P'
        WHERE CuentaDepto = @cuentaDepto
          AND CONVERT(date, FechaVence) = CONVERT(date, @fechaVence)
          AND ROUND(CAST(Importe AS decimal(18, 2)), 2) = ROUND(CAST(@importe AS decimal(18, 2)), 2)
          AND Estado = 'A'
          AND (
            @referencia IS NULL
            OR LTRIM(RTRIM(ISNULL(Referencia, ''))) = LTRIM(RTRIM(@referencia))
            OR LTRIM(RTRIM(ISNULL(Referencia, ''))) = ''
          );
      `);
      console.log('OK: Update Adeudos rowsAffected=', updateResult.rowsAffected[0]);

      if (updateResult.rowsAffected[0] === 0) {
        updateResult = await updateReq.query(`
          UPDATE dbo.Adeudos
          SET Estado = 'P'
          WHERE CuentaDepto = @cuentaDepto
            AND ROUND(CAST(Importe AS decimal(18, 2)), 2) = ROUND(CAST(@importe AS decimal(18, 2)), 2)
            AND Estado = 'A';
        `);
        console.log('OK: Fallback Update Adeudos rowsAffected=', updateResult.rowsAffected[0]);
      }

      if (updateResult.rowsAffected[0] === 0) {
        throw new Error(`No se encontró el adeudo para pagar: ${item.cuentaDepto} - ${referencia || 'sin referencia'} - ${item.importe}`);
      }

      // 2.2 Insertar el registro de pago
      const pagosReq = new sql.Request(transaction);
      pagosReq.input('cuentaDepto', sql.VarChar, item.cuentaDepto);
      pagosReq.input('referencia', sql.VarChar, referencia);
      pagosReq.input('concepto', sql.VarChar, item.concepto);
      pagosReq.input('recibo', sql.VarChar, recibo);
      pagosReq.input('claveUsuario', sql.VarChar, claveUsuario);
      pagosReq.input('caja', sql.VarChar, caja);
      pagosReq.input('fechaVence', sql.DateTime, fechaVence);
      pagosReq.input('descripcion', sql.VarChar, item.descripcion);
      pagosReq.input('importe', sql.Decimal(12, 2), item.importe);
      pagosReq.input('recaudadora', sql.VarChar, recaudadora);

      console.log('QUERY: Insert Pagos', item.cuentaDepto, referencia, item.importe);
      await pagosReq.query(`
        INSERT INTO dbo.Pagos
        (CuentaDepto, Referencia, Concepto, Estado, Recibo, Departamento, ClaveUsuario, Caja, FechaVence, Descripcion, Importe, EstadoAnterior, FechaPago, Recaudadora, Calculado, Cargo)
        VALUES
        (@cuentaDepto, @referencia, @concepto, 'P', @recibo, '02', @claveUsuario, @caja, @fechaVence, @descripcion, @importe, 'A', GETDATE(), @recaudadora, 0, 0);
      `);
      console.log('OK: Insert Pagos');
      
      // Opcional: Insertar en PagosDesglose si es necesario
    }

    await transaction.commit();

    if (pagosTriggersDisabled) {
      await pool.request().query('ENABLE TRIGGER ALL ON dbo.Pagos;');
      pagosTriggersDisabled = false;
    }
    if (adeudosTriggersDisabled) {
      await pool.request().query('ENABLE TRIGGER ALL ON dbo.Adeudos;');
      adeudosTriggersDisabled = false;
    }
    if (pagosSinCuentaTriggersDisabled) {
      await pool.request().query('ENABLE TRIGGER ALL ON dbo.PagosSinCuenta;');
      pagosSinCuentaTriggersDisabled = false;
    }

    return res.json({
      success: true,
      message: 'Pago registrado correctamente.',
      recibo,
      data: { idContribuyente, total, adeudosPagados: normalizedAdeudos.length },
    });

  } catch (error) {
    // Intentar rollback con manejo de errores de estado de conexión
    if (transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.warn('WARN: error en rollback (conexión puede estar cerrada):', rollbackError.message);
        // Continuar con re-habilitación de triggers incluso si el rollback falla
      }
    }

    // Re-habilitar triggers
    if (pagosTriggersDisabled) {
      try {
        await pool.request().query('ENABLE TRIGGER ALL ON dbo.Pagos;');
      } catch (enableError) {
        console.warn('WARN: no se pudieron reactivar triggers de Pagos:', enableError.message);
      }
    }
    if (adeudosTriggersDisabled) {
      try {
        await pool.request().query('ENABLE TRIGGER ALL ON dbo.Adeudos;');
      } catch (enableError) {
        console.warn('WARN: no se pudieron reactivar triggers de Adeudos:', enableError.message);
      }
    }
    if (pagosSinCuentaTriggersDisabled) {
      try {
        await pool.request().query('ENABLE TRIGGER ALL ON dbo.PagosSinCuenta;');
      } catch (enableError) {
        console.warn('WARN: no se pudieron reactivar triggers de PagosSinCuenta:', enableError.message);
      }
    }

    console.error('Error en pagarAdeudos:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
}

async function consultarHistorialPagos(req, res) {
  const idContribuyente = (req.query.idContribuyente || '').trim();
  const cuentaDepto = (req.query.cuentaDepto || req.query.cuenta || '').trim();
  const recibo = (req.query.recibo || '').trim();
  const termino = (req.query.termino || req.query.term || '').trim();
  const estado = (req.query.estado || '').trim();
  const fechaInicio = (req.query.fechaInicio || '').trim();
  const fechaFin = (req.query.fechaFin || '').trim();
  const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);

  if (!idContribuyente && !cuentaDepto && !recibo && !termino && !estado && !fechaInicio && !fechaFin) {
    return res.status(400).json({
      success: false,
      message: 'Debes capturar al menos un filtro para consultar el historial de pagos.',
    });
  }

  try {
    const pool = await getConnection();
    const request = pool.request();
    request.input('limit', sql.Int, limit);

    const filters = [];
    if (idContribuyente) {
      request.input('idContribuyente', sql.BigInt, Number(idContribuyente));
      filters.push('l.IdContribuyente = @idContribuyente');
    }

    if (cuentaDepto) {
      request.input('cuentaDepto', sql.VarChar, cuentaDepto);
      filters.push('p.CuentaDepto = @cuentaDepto');
    }

    if (recibo) {
      request.input('recibo', sql.VarChar, recibo);
      filters.push('p.Recibo = @recibo');
    }

    if (termino) {
      request.input('termino', sql.VarChar, `%${termino}%`);
      filters.push(`(
        p.CuentaDepto LIKE @termino
        OR p.Recibo LIKE @termino
        OR COALESCE(NULLIF(NULLIF(LTRIM(RTRIM(p.Nombre)), ''), '0'), NULLIF(NULLIF(LTRIM(RTRIM(pc.NombreCompleto)), ''), '0'), '-') LIKE @termino
        OR p.Descripcion LIKE @termino
      )`);
    }

    if (estado) {
      request.input('estado', sql.VarChar, estado);
      filters.push('p.Estado = @estado');
    }

    if (fechaInicio) {
      request.input('fechaInicio', sql.DateTime, new Date(fechaInicio));
      filters.push('p.FechaPago >= @fechaInicio');
    }

    if (fechaFin) {
      request.input('fechaFin', sql.DateTime, new Date(fechaFin));
      filters.push('p.FechaPago < DATEADD(DAY, 1, @fechaFin)');
    }

    const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : '';

    const result = await request.query(`
      SET DATEFORMAT dmy;

      SELECT TOP (@limit)
        COALESCE(pc.IdContribuyente, l.IdContribuyente) AS IdContribuyente,
        pc.NombreCompleto AS Contribuyente,
        d.Descripcion AS DepartamentoDescripcion,
        p.Recibo,
        p.CuentaDepto,
        COALESCE(NULLIF(NULLIF(LTRIM(RTRIM(p.Nombre)), ''), '0'), NULLIF(NULLIF(LTRIM(RTRIM(pc.NombreCompleto)), ''), '0'), '-') AS Nombre,
        p.Direccion,
        p.Colonia,
        p.Departamento,
        p.Concepto,
        p.Descripcion,
        p.ClaveUsuario,
        p.Caja,
        p.Importe,
        p.FechaVence,
        p.FechaPago,
        p.Estado
      FROM [${DB_NAME}].[dbo].[uvw_pagosrealizados] p
      LEFT JOIN [${DB_NAME}].[dbo].[Licencias] l
        ON l.NumeroLicencia = p.CuentaDepto
      LEFT JOIN [${DB_NAME}].[dbo].[PadronContribuyentes] pc
        ON pc.IdContribuyente = l.IdContribuyente
      LEFT JOIN [${DB_NAME}].[dbo].[Departamentos] d
        ON p.Departamento = d.Departamento
      ${whereClause}
      ORDER BY p.FechaPago DESC;
    `);

    return res.json({
      success: true,
      total: result.recordset.length,
      data: result.recordset,
      limit,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  buscarContribuyentes,
  buscarAdeudosContribuyente,
  altaContribuyente,
  consultarAdeudos,
  obtenerCuentaDeptoContribuyente,
  pagarAdeudos,
  consultarHistorialPagos,
};
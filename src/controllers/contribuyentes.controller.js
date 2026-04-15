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

async function pagarAdeudos(req, res) {
  const idContribuyente = Number(req.params.id);
  const adeudos = Array.isArray(req.body.adeudos) ? req.body.adeudos : [];
  const claveUsuario = req.body.ClaveUsuario || 'WEB';
  const referencia = req.body.Referencia || null;

  if (!Number.isFinite(idContribuyente)) {
    return res.status(400).json({ success: false, message: 'IdContribuyente invalido.' });
  }

  if (!adeudos.length) {
    return res.status(400).json({ success: false, message: 'Debes enviar al menos un adeudo a pagar.' });
  }

  const total = adeudos.reduce((acc, item) => acc + parseAmount(item.importe), 0);
  if (total <= 0) {
    return res.status(400).json({ success: false, message: 'El total de pago debe ser mayor a cero.' });
  }

  try {
    const pool = await getConnection();
    const usePagosTemporal = await tableExists(pool, 'pagoenlinea', 'PagosTemporal');
    const headerSchema = usePagosTemporal ? 'pagoenlinea' : 'dbo';
    const headerTable = usePagosTemporal ? 'PagosTemporal' : 'Pagos';
    const headerColumns = await getTableColumns(pool, headerSchema, headerTable);

    const headerPayload = {
      IdContribuyente: idContribuyente,
      Total: total,
      ImporteTotal: total,
      Referencia: referencia,
      ClaveUsuario: claveUsuario,
      Estatus: 'PENDIENTE',
      FechaPago: new Date(),
      FechaAlta: new Date(),
    };

    const headerEntries = Object.entries(headerPayload).filter(([key, value]) => {
      if (!headerColumns.has(key)) {
        return false;
      }
      return value !== null && value !== undefined;
    });

    if (!headerEntries.length) {
      return res.status(500).json({
        success: false,
        message: `No se encontraron columnas compatibles para registrar el pago en ${headerSchema}.${headerTable}.`,
      });
    }

    const headerRequest = pool.request();
    const headerCols = [];
    const headerVals = [];

    headerEntries.forEach(([key, value], index) => {
      const param = `h${index}`;
      headerCols.push(`[${key}]`);
      headerVals.push(`@${param}`);

      if (typeof value === 'number') {
        headerRequest.input(param, sql.Decimal(18, 2), value);
      } else if (value instanceof Date) {
        headerRequest.input(param, sql.DateTime, value);
      } else {
        headerRequest.input(param, sql.VarChar, String(value));
      }
    });

    await headerRequest.query(`
      INSERT INTO [${DB_NAME}].[${headerSchema}].[${headerTable}] (${headerCols.join(', ')})
      VALUES (${headerVals.join(', ')});
    `);

    // Intento de registro de desglose, solo si la tabla existe y hay columnas compatibles.
    const hasDesglose = await tableExists(pool, 'dbo', 'PagosDesglose');
    if (hasDesglose) {
      const desgloseColumns = await getTableColumns(pool, 'dbo', 'PagosDesglose');

      for (let i = 0; i < adeudos.length; i += 1) {
        const item = adeudos[i];
        const amount = parseAmount(item.importe);
        if (amount <= 0) {
          // Saltar renglones invalidos sin bloquear todo el pago.
          // eslint-disable-next-line no-continue
          continue;
        }

        const payload = {
          IdContribuyente: idContribuyente,
          IdAdeudo: item.idAdeudo || item.IdAdeudo || null,
          Importe: amount,
          Total: amount,
          Referencia: referencia,
          ClaveUsuario: claveUsuario,
          FechaAlta: new Date(),
        };

        const entries = Object.entries(payload).filter(([key, value]) => {
          if (!desgloseColumns.has(key)) {
            return false;
          }
          return value !== null && value !== undefined;
        });

        if (!entries.length) {
          // eslint-disable-next-line no-continue
          continue;
        }

        const req = pool.request();
        const cols = [];
        const vals = [];
        entries.forEach(([key, value], idx) => {
          const param = `d${i}_${idx}`;
          cols.push(`[${key}]`);
          vals.push(`@${param}`);

          if (typeof value === 'number') {
            req.input(param, sql.Decimal(18, 2), value);
          } else if (value instanceof Date) {
            req.input(param, sql.DateTime, value);
          } else {
            req.input(param, sql.VarChar, String(value));
          }
        });

        await req.query(`
          INSERT INTO [${DB_NAME}].[dbo].[PagosDesglose] (${cols.join(', ')})
          VALUES (${vals.join(', ')});
        `);
      }
    }

    return res.json({
      success: true,
      message: 'Pago registrado correctamente.',
      data: {
        idContribuyente,
        total,
        adeudosPagados: adeudos.length,
        tablaEncabezado: `${headerSchema}.${headerTable}`,
      },
    });
  } catch (error) {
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
      request.input('idContribuyente', sql.VarChar, idContribuyente);
      filters.push('p.CuentaDepto = @idContribuyente');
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
        pc.IdContribuyente,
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
      LEFT JOIN [${DB_NAME}].[dbo].[PadronContribuyentes] pc
        ON CAST(pc.IdContribuyente AS VARCHAR(50)) = p.CuentaDepto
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
  pagarAdeudos,
  consultarHistorialPagos,
};
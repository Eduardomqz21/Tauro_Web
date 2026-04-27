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

    // ✅ QUERY CON NOMBRE DEL CONTRIBUYENTE
    const adeudosResult = await pool
      .request()
      .input('idContribuyente', sql.BigInt, idContribuyente)
      .query(`
        SET DATEFORMAT dmy;

        SELECT
          c.IdContribuyente,
          c.Nombre,
          c.ApellidoPaterno,
          c.ApellidoMaterno,
          LTRIM(RTRIM(
            ISNULL(c.Nombre, '') + ' ' +
            ISNULL(c.ApellidoPaterno, '') + ' ' +
            ISNULL(c.ApellidoMaterno, '')
          )) AS NombreCompleto,
          a.CuentaDepto,
          a.Concepto,
          a.Descripcion AS ConceptoAdeudo,
          a.Importe AS ImporteBase,
          0 AS Recargos,
          a.Importe AS TotalAdeudo,
          a.FechaVence,
          a.Referencia,
          a.Estado
        FROM dbo.Adeudos a
        INNER JOIN dbo.Licencias l
          ON a.CuentaDepto = l.NumeroLicencia
        INNER JOIN dbo.PadronContribuyentes c
          ON l.IdContribuyente = c.IdContribuyente
        WHERE a.Estado = 'A'
          AND c.IdContribuyente = @idContribuyente
        ORDER BY a.FechaVence ASC
      `);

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
  const referencia = req.body.Referencia || '1';

  console.log('=== INICIO pagarAdeudos ===');
  console.log('Adeudos a procesar:', adeudos.length);

  if (!Number.isFinite(idContribuyente)) {
    return res.status(400).json({ success: false, message: 'IdContribuyente inválido.' });
  }

  if (!adeudos.length) {
    return res.status(400).json({ success: false, message: 'Debes enviar al menos un adeudo a pagar.' });
  }

  const parseAmount = (val) => parseFloat(val) || 0;
  const total = adeudos.reduce((acc, item) => acc + parseAmount(item.importe), 0);

  if (total <= 0) {
    return res.status(400).json({ success: false, message: 'El total de pago debe ser mayor a cero.' });
  }

  const pool = await getConnection();
  let transaction;

  try {
    transaction = new sql.Transaction(pool);
    await transaction.begin();

    const recibo = String(Date.now()).slice(-10);
    const primerAdeudo = adeudos[0];

    // 1. INSERTAR EN PagosSinCuenta
    const pagosSinCuentaRequest = new sql.Request(transaction);
    pagosSinCuentaRequest.input('recibo', sql.VarChar, recibo);
    pagosSinCuentaRequest.input('nombre', sql.VarChar, 'CONTRIBUYENTE');
    pagosSinCuentaRequest.input('direccion', sql.VarChar, '');
    pagosSinCuentaRequest.input('colonia', sql.VarChar, '');
    pagosSinCuentaRequest.input('cuenta', sql.VarChar, primerAdeudo.cuentaDepto || '');

    await pagosSinCuentaRequest.query(`
      INSERT INTO dbo.PagosSinCuenta
      (Recibo, Nombre, Direccion, Colonia, Fecha, CuentaDepto, Departamento, Caja, FechaHora)
      VALUES
      (@recibo, @nombre, @direccion, @colonia, GETDATE(), @cuenta, '01', '001', GETDATE())
    `);

    console.log('✅ PagosSinCuenta insertado');

    // 2. PROCESAR CADA ADEUDO
    for (let i = 0; i < adeudos.length; i += 1) {
      const item = adeudos[i];
      const amount = parseAmount(item.importe);

      if (amount <= 0) continue;

      console.log(`\n=== Adeudo ${i + 1}/${adeudos.length} ===`);
      console.log('Concepto:', item.concepto);
      console.log('Descripción:', item.descripcion);
      console.log('Importe:', amount);

      // 2.1 ACTUALIZAR Adeudos (por Referencia, CuentaDepto, FechaVence, Importe)
      const updateRequest = new sql.Request(transaction);

      updateRequest.input('referencia', sql.VarChar, item.referencia || '');
      updateRequest.input('cuenta', sql.VarChar, item.cuentaDepto || '');
      updateRequest.input('fechaVence', sql.DateTime, item.fechaVence ? new Date(item.fechaVence) : null);
      updateRequest.input('importe', sql.Decimal(12, 2), amount);

      const updateResult = await updateRequest.query(`
        UPDATE dbo.Adeudos
        SET Estado = 'P'
        WHERE Referencia = @referencia
          AND CuentaDepto = @cuenta
          AND FechaVence = @fechaVence
          AND Importe = @importe
          AND Estado = 'A'
      `);

      console.log(`✅ UPDATE Adeudos: ${updateResult.rowsAffected[0]} filas actualizadas`);

      if (updateResult.rowsAffected[0] === 0) {
        throw new Error(
          `No se encontró adeudo: Ref=${item.referencia}, Cuenta=${item.cuentaDepto}, FechaVence=${item.fechaVence}, Importe=${amount}`
        );
      }

      // 2.2 INSERTAR EN Pagos (usa el concepto válido 03001)
      const pagosRequest = new sql.Request(transaction);

      pagosRequest.input('recibo', sql.VarChar, recibo);
      pagosRequest.input('cuenta', sql.VarChar, item.cuentaDepto || '');
      pagosRequest.input('referencia', sql.VarChar, `${referencia}_${i + 1}`);
      pagosRequest.input('concepto', sql.VarChar, item.concepto || ''); // ✅ 03001
      pagosRequest.input('usuario', sql.VarChar, claveUsuario);
      pagosRequest.input('descripcion', sql.VarChar, item.descripcion || '');
      pagosRequest.input('importe', sql.Decimal(12, 2), amount);

      await pagosRequest.query(`
        INSERT INTO dbo.Pagos
        (CuentaDepto, Referencia, Concepto, Estado, Recibo, Departamento, ClaveUsuario, Caja, FechaVence, Descripcion, Importe, EstadoAnterior, FechaPago, Recaudadora, Calculado, Cargo, Exportado)
        VALUES
        (@cuenta, @referencia, @concepto, 'P', @recibo, '01', @usuario, '001', GETDATE(), @descripcion, @importe, 'A', GETDATE(), '001', 0, 0, 0)
      `);

      console.log('✅ Pago insertado');

      // 2.3 INSERTAR EN PagosDesglose
      const desgloseRequest = new sql.Request(transaction);

      desgloseRequest.input('recibo', sql.VarChar, recibo);
      desgloseRequest.input('ref', sql.VarChar, `${referencia}_${i + 1}`);
      desgloseRequest.input('user', sql.VarChar, claveUsuario);
      desgloseRequest.input('importe', sql.Decimal(18, 2), amount);

      await desgloseRequest.query(`
        INSERT INTO dbo.PagosDesglose
        (Recibo, TipoPago, Referencia, Banco, FechaPago, Caja, ClaveUsuario, Autorizacion, Importe, Departamento, Estado)
        VALUES
        (@recibo, '01', @ref, '002', GETDATE(), '001', @user, '1', @importe, '01', 'B')
      `);

      console.log('✅ PagosDesglose insertado');
    }

    await transaction.commit();
    console.log('\n✅ COMMIT exitoso - Transacción completada');

    return res.json({
      success: true,
      message: 'Pago registrado correctamente.',
      recibo,
      data: {
        idContribuyente,
        total,
        adeudosPagados: adeudos.length
      }
    });

  } catch (error) {
    console.error('\n❌ Error en pagarAdeudos:', error.message);

    if (transaction) {
      try {
        await transaction.rollback();
        console.log('✅ ROLLBACK completado');
      } catch (rollbackError) {
        console.error('Error en rollback:', rollbackError.message);
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message
    });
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

    // ✅ QUERY MEJORADA CON NOMBRE
    const result = await request.query(`
      SET DATEFORMAT dmy;

      SELECT TOP (@limit)
        c.IdContribuyente,                                                    -- ✅ AÑADE ESTO
        LTRIM(RTRIM(
          ISNULL(c.Nombre, '') + ' ' +
          ISNULL(c.ApellidoPaterno, '') + ' ' +
          ISNULL(c.ApellidoMaterno, '')
        )) AS NombreCompleto,                                               -- ✅ AÑADE ESTO
        p.Recibo,
        p.CuentaDepto,
        p.Concepto,
        p.Descripcion,
        p.ClaveUsuario,
        p.Caja,
        p.Importe,
        p.FechaVence,
        p.FechaPago,
        p.Estado,
        p.Departamento
      FROM dbo.Pagos p
      LEFT JOIN dbo.Licencias l
        ON p.CuentaDepto = l.NumeroLicencia
      LEFT JOIN dbo.PadronContribuyentes c
        ON l.IdContribuyente = c.IdContribuyente
      ${whereClause}
      ORDER BY p.FechaPago DESC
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

async function obtenerCuentaDeptoContribuyente(req, res) {
  const idContribuyente = Number(req.params.id);

  if (!Number.isFinite(idContribuyente)) {
    return res.status(400).json({ success: false, message: 'IdContribuyente inválido.' });
  }

  try {
    const pool = await getConnection();

    // Obtener la licencia del contribuyente
    const result = await pool
      .request()
      .input('idContribuyente', sql.BigInt, idContribuyente)
      .query(`
        SELECT TOP 1 NumeroLicencia AS CuentaDepto
        FROM dbo.Licencias
        WHERE IdContribuyente = @idContribuyente
        ORDER BY NumeroLicencia ASC
      `);

    if (!result.recordset.length) {
      return res.status(404).json({
        success: false,
        message: 'No se encontró licencia para este contribuyente.'
      });
    }

    const cuentaDepto = result.recordset[0].CuentaDepto;

    return res.json({
      success: true,
      idContribuyente,
      cuentaDepto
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
  obtenerCuentaDeptoContribuyente
};
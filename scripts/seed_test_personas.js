require('dotenv').config();
const { getConnection, sql } = require('../src/config/database');

const seedPeople = [
  {
    idContribuyente: 910001,
    nombreCompleto: 'PRUEBA UNO',
    nombre: 'PRUEBA',
    apellidoPaterno: 'UNO',
    apellidoMaterno: 'TEST',
    rfc: 'PUNO910001AA1',
    domicilio: 'CALLE PRUEBA 1',
    exterior: '1',
    interior: '',
    colonia: 'CENTRO',
    ciudad: 'CIUDAD TEST',
    cp: '00001',
    municipio: 'MUNICIPIO TEST',
    estado: 'ESTADO TEST',
    pais: 'MEXICO',
    telefonoCasa: '0000000001',
    telefonoTrabajo: '0000000002',
    email: 'prueba.uno@example.com',
    claveUsuario: 'WEB',
    idSistema: 1,
    numeroLicencia: '9100000001',
    folioLicencia: 910001,
    adeudos: [
      { concepto: '03001', descripcion: 'AGUA POTABLE CUOTA FIJA', referencia: '910001-01', importe: 52.64, fechaVence: '2026-05-31', departamento: '02', cargo: 1 },
      { concepto: '03003', descripcion: '3% INFRAESTRUCTURA', referencia: '910001-02', importe: 1.58, fechaVence: '2026-05-31', departamento: '02', cargo: 1 },
    ],
  },
  {
    idContribuyente: 910002,
    nombreCompleto: 'PRUEBA DOS',
    nombre: 'PRUEBA',
    apellidoPaterno: 'DOS',
    apellidoMaterno: 'TEST',
    rfc: 'PDOS910002AA2',
    domicilio: 'CALLE PRUEBA 2',
    exterior: '2',
    interior: '',
    colonia: 'CENTRO',
    ciudad: 'CIUDAD TEST',
    cp: '00002',
    municipio: 'MUNICIPIO TEST',
    estado: 'ESTADO TEST',
    pais: 'MEXICO',
    telefonoCasa: '0000000003',
    telefonoTrabajo: '0000000004',
    email: 'prueba.dos@example.com',
    claveUsuario: 'WEB',
    idSistema: 1,
    numeroLicencia: '9100000002',
    folioLicencia: 910002,
    adeudos: [
      { concepto: '02001', descripcion: 'GIRO NUEVO (FORMA IMPRESA)', referencia: '910002-01', importe: 80.00, fechaVence: '2026-06-15', departamento: '02', cargo: 1 },
      { concepto: '03002', descripcion: '20% AGUA RESIDUALES', referencia: '910002-02', importe: 10.53, fechaVence: '2026-06-15', departamento: '02', cargo: 1 },
    ],
  },
  {
    idContribuyente: 910003,
    nombreCompleto: 'PRUEBA TRES',
    nombre: 'PRUEBA',
    apellidoPaterno: 'TRES',
    apellidoMaterno: 'TEST',
    rfc: 'PTRES910003AA3',
    domicilio: 'CALLE PRUEBA 3',
    exterior: '3',
    interior: '',
    colonia: 'CENTRO',
    ciudad: 'CIUDAD TEST',
    cp: '00003',
    municipio: 'MUNICIPIO TEST',
    estado: 'ESTADO TEST',
    pais: 'MEXICO',
    telefonoCasa: '0000000005',
    telefonoTrabajo: '0000000006',
    email: 'prueba.tres@example.com',
    claveUsuario: 'WEB',
    idSistema: 1,
    numeroLicencia: '9100000003',
    folioLicencia: 910003,
    adeudos: [
      { concepto: '03001', descripcion: 'AGUA POTABLE CUOTA FIJA', referencia: '910003-01', importe: 52.64, fechaVence: '2026-07-15', departamento: '02', cargo: 1 },
      { concepto: '03003', descripcion: '3% INFRAESTRUCTURA', referencia: '910003-02', importe: 1.58, fechaVence: '2026-07-15', departamento: '02', cargo: 1 },
      { concepto: '03002', descripcion: '20% AGUA RESIDUALES', referencia: '910003-03', importe: 10.53, fechaVence: '2026-07-15', departamento: '02', cargo: 1 },
    ],
  },
];

function nullableString(value) {
  return value === undefined || value === null || value === '' ? null : String(value);
}

async function upsertContribuyente(pool, person) {
  const exists = await pool.request()
    .input('idContribuyente', sql.BigInt, person.idContribuyente)
    .query('SELECT 1 AS ok FROM dbo.PadronContribuyentes WHERE IdContribuyente = @idContribuyente');

  const request = pool.request();
  request.input('idContribuyente', sql.BigInt, person.idContribuyente);
  request.input('nombre', sql.VarChar, person.nombre);
  request.input('apellidoPaterno', sql.VarChar, person.apellidoPaterno);
  request.input('apellidoMaterno', sql.VarChar, person.apellidoMaterno);
  request.input('sexo', sql.VarChar, 'M');
  request.input('personaMoral', sql.Bit, false);
  request.input('rfc', sql.VarChar, person.rfc);
  request.input('domicilio', sql.VarChar, person.domicilio);
  request.input('exterior', sql.VarChar, person.exterior);
  request.input('interior', sql.VarChar, person.interior);
  request.input('colonia', sql.VarChar, person.colonia);
  request.input('cruce1', sql.VarChar, 'AV. UNO');
  request.input('cruce2', sql.VarChar, 'AV. DOS');
  request.input('ciudad', sql.VarChar, person.ciudad);
  request.input('cp', sql.VarChar, person.cp);
  request.input('municipio', sql.VarChar, person.municipio);
  request.input('estado', sql.VarChar, person.estado);
  request.input('pais', sql.VarChar, person.pais);
  request.input('telefonoCasa', sql.VarChar, person.telefonoCasa);
  request.input('telefonoTrabajo', sql.VarChar, person.telefonoTrabajo);
  request.input('email', sql.VarChar, person.email);
  request.input('claveUsuario', sql.VarChar, person.claveUsuario);
  request.input('idSistema', sql.Int, person.idSistema);
  request.input('fechaAlta', sql.DateTime, new Date());
  request.input('fechaModificacion', sql.DateTime, new Date());
  request.input('regimenFiscal', sql.NVarChar, '601');

  if (exists.recordset.length) {
    await request.query(`
      UPDATE dbo.PadronContribuyentes
      SET Nombre = @nombre,
          ApellidoPaterno = @apellidoPaterno,
          ApellidoMaterno = @apellidoMaterno,
          Sexo = @sexo,
          PersonaMoral = @personaMoral,
          RFC = @rfc,
          Domicilio = @domicilio,
          Exterior = @exterior,
          Interior = @interior,
          Colonia = @colonia,
          Cruce1 = @cruce1,
          Cruce2 = @cruce2,
          Ciudad = @ciudad,
          CP = @cp,
          Municipio = @municipio,
          Estado = @estado,
          Pais = @pais,
          TelefonoCasa = @telefonoCasa,
          TelefonoTrabajo = @telefonoTrabajo,
          Email = @email,
          FechaModificacion = @fechaModificacion,
          ClaveUsuario = @claveUsuario,
          IdSistema = @idSistema,
          RegimenFiscal = @regimenFiscal
      WHERE IdContribuyente = @idContribuyente;
    `);
  } else {
    await request.query(`
      INSERT INTO dbo.PadronContribuyentes (
        IdContribuyente, Nombre, ApellidoPaterno, ApellidoMaterno, Sexo, PersonaMoral, RFC,
        Domicilio, Exterior, Interior, Colonia, Cruce1, Cruce2, Ciudad, CP, Municipio, Estado, Pais,
        TelefonoCasa, TelefonoTrabajo, Email, FechaAlta, ClaveUsuario, IdSistema, FechaModificacion, RegimenFiscal
      ) VALUES (
        @idContribuyente, @nombre, @apellidoPaterno, @apellidoMaterno, @sexo, @personaMoral, @rfc,
        @domicilio, @exterior, @interior, @colonia, @cruce1, @cruce2, @ciudad, @cp, @municipio, @estado, @pais,
        @telefonoCasa, @telefonoTrabajo, @email, @fechaAlta, @claveUsuario, @idSistema, @fechaModificacion, @regimenFiscal
      );
    `);
  }
}

async function upsertLicencia(pool, person) {
  const exists = await pool.request()
    .input('numeroLicencia', sql.VarChar, person.numeroLicencia)
    .query('SELECT 1 AS ok FROM dbo.Licencias WHERE NumeroLicencia = @numeroLicencia');

  const request = pool.request();
  request.input('numeroLicencia', sql.VarChar, person.numeroLicencia);
  request.input('idContribuyente', sql.BigInt, person.idContribuyente);
  request.input('fechaAlta', sql.DateTime, new Date());
  request.input('fechaSolicitud', sql.DateTime, new Date());
  request.input('folioLicencia', sql.Int, person.folioLicencia);
  request.input('folioAnterior', sql.Int, null);
  request.input('nombreNegocio', sql.VarChar, person.nombreCompleto);
  request.input('linderos', sql.VarChar, `TEST DE ${person.nombreCompleto}`);
  request.input('observaciones', sql.VarChar, 'Registro de prueba para Tauro Web');
  request.input('idColonia', sql.Int, 1);
  request.input('idCalle', sql.Int, 1);
  request.input('exterior', sql.VarChar, person.exterior || 'S/N');
  request.input('interior', sql.VarChar, nullableString(person.interior) || ' ');
  request.input('idCruce1', sql.Int, null);
  request.input('idCruce2', sql.Int, null);
  request.input('idZona', sql.Int, 1);
  request.input('idPoblacion', sql.SmallInt, 1);
  request.input('superficie', sql.Decimal(18, 2), 0);
  request.input('empleosCreados', sql.SmallInt, null);
  request.input('fechaImpresion', sql.DateTime, new Date());
  request.input('fechaTramite', sql.DateTime, new Date());
  request.input('claveUsuario', sql.VarChar, 'WEB');

  if (exists.recordset.length) {
    await request.query(`
      UPDATE dbo.Licencias
      SET IdContribuyente = @idContribuyente,
          FechaSolicitud = @fechaSolicitud,
          FolioLicencia = @folioLicencia,
          FolioAnterior = @folioAnterior,
          NombreNegocio = @nombreNegocio,
          Linderos = @linderos,
          Observaciones = @observaciones,
          IdColonia = @idColonia,
          IdCalle = @idCalle,
          Exterior = @exterior,
          Interior = @interior,
          IdCruce1 = @idCruce1,
          IdCruce2 = @idCruce2,
          IdZona = @idZona,
          IdPoblacion = @idPoblacion,
          Superficie = @superficie,
          EmpleosCreados = @empleosCreados,
          FechaImpresion = @fechaImpresion,
          FechaTramite = @fechaTramite,
          ClaveUsuario = @claveUsuario
      WHERE NumeroLicencia = @numeroLicencia;
    `);
  } else {
    await request.query(`
      INSERT INTO dbo.Licencias (
        NumeroLicencia, IdContribuyente, FechaAlta, FechaSolicitud, FolioLicencia, FolioAnterior, NombreNegocio,
        Linderos, Observaciones, IdColonia, IdCalle, Exterior, Interior, IdCruce1, IdCruce2, IdZona, IdPoblacion,
        Superficie, EmpleosCreados, FechaImpresion, FechaTramite, ClaveUsuario
      ) VALUES (
        @numeroLicencia, @idContribuyente, @fechaAlta, @fechaSolicitud, @folioLicencia, @folioAnterior, @nombreNegocio,
        @linderos, @observaciones, @idColonia, @idCalle, @exterior, @interior, @idCruce1, @idCruce2, @idZona, @idPoblacion,
        @superficie, @empleosCreados, @fechaImpresion, @fechaTramite, @claveUsuario
      );
    `);
  }
}

async function replaceAdeudos(pool, person) {
  await pool.request()
    .input('numeroLicencia', sql.VarChar, person.numeroLicencia)
    .query('DELETE FROM dbo.Adeudos WHERE CuentaDepto = @numeroLicencia;');

  for (const adeudo of person.adeudos) {
    const request = pool.request();
    request.input('departamento', sql.VarChar, adeudo.departamento || '02');
    request.input('concepto', sql.VarChar, adeudo.concepto);
    request.input('cuentaDepto', sql.VarChar, person.numeroLicencia);
    request.input('referencia', sql.VarChar, adeudo.referencia);
    request.input('fechaMovto', sql.DateTime, new Date());
    request.input('numeroLicencia', sql.VarChar, person.numeroLicencia);
    request.input('fechaVence', sql.DateTime, new Date(adeudo.fechaVence));
    request.input('descripcion', sql.VarChar, adeudo.descripcion);
    request.input('importe', sql.Decimal(18, 2), adeudo.importe);
    request.input('estado', sql.VarChar, 'A');
    request.input('cargo', sql.SmallInt, adeudo.cargo || 1);
    request.input('ejecutor', sql.VarChar, 'WEB');
    request.input('folio', sql.VarChar, `T${String(person.idContribuyente).slice(-4)}${adeudo.referencia.slice(-2)}`);
    request.input('requerimiento', sql.VarChar, null);
    request.input('referencia2', sql.VarChar, null);
    request.input('referencia3', sql.VarChar, null);

    await request.query(`
      INSERT INTO dbo.Adeudos (
        Departamento, Concepto, CuentaDepto, Referencia, FechaMovto, NumeroLicencia, FechaVence,
        Descripcion, Importe, Estado, Cargo, Ejecutor, Folio, Requerimiento, Referencia2, Referencia3
      ) VALUES (
        @departamento, @concepto, @cuentaDepto, @referencia, @fechaMovto, @numeroLicencia, @fechaVence,
        @descripcion, @importe, @estado, @cargo, @ejecutor, @folio, @requerimiento, @referencia2, @referencia3
      );
    `);
  }
}

async function main() {
  const pool = await getConnection();

  const tables = ['dbo.Adeudos', 'dbo.Licencias', 'dbo.PadronContribuyentes'];

  for (const tableName of tables) {
    await pool.request().query(`DISABLE TRIGGER ALL ON ${tableName};`);
  }

  try {
    for (const person of seedPeople) {
      await upsertContribuyente(pool, person);
      await upsertLicencia(pool, person);
      await replaceAdeudos(pool, person);
      console.log(`Seed OK: ${person.idContribuyente} - ${person.nombreCompleto} - ${person.numeroLicencia}`);
    }

    console.log('Seed completado: 3 contribuyentes de prueba listos para buscar, consultar adeudos y pagar.');
  } finally {
    for (const tableName of tables) {
      await pool.request().query(`ENABLE TRIGGER ALL ON ${tableName};`);
    }
  }
}

main().catch((error) => {
  console.error('ERROR en seed_test_personas:', error.message);
  process.exit(1);
});
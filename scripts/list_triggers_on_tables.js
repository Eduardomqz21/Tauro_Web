const { getConnection, sql } = require('../src/config/database');

async function run() {
  try {
    const pool = await getConnection();
    const tables = ['Pagos', 'PagosSinCuenta', 'Adeudos', 'PagoEnLineaPadron', 'PagoEnLineaPagos'];

    for (const t of tables) {
      const req = pool.request();
      req.input('tableName', sql.VarChar, t);
      const res = await req.query(`
        SELECT tr.name, OBJECT_DEFINITION(tr.object_id) AS definition
        FROM [Ingresos].sys.triggers tr
        WHERE tr.parent_id = OBJECT_ID('[Ingresos].dbo.' + @tableName);
      `);

      console.log('Table:', t, 'Triggers:', res.recordset.length);
      for (const r of res.recordset) {
        console.log('---', r.name);
        console.log(r.definition ? r.definition.substring(0, 800).replace(/\r?\n/g, ' ') : '(no definition)');
      }
    }

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();

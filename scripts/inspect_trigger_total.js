const { getConnection, sql } = require('../src/config/database');

async function run() {
  try {
    const pool = await getConnection();
    const names = ['utgr_ActulizaConvenio', 'tI_PagosSinCuenta', 'tU_PagosSinCuenta', 'tI_Pagos', 'tU_Pagos', 'utrg_BorraAdeudo'];

    for (const name of names) {
      const req = pool.request();
      req.input('triggerName', sql.VarChar, name);
      const result = await req.query(`
        SELECT OBJECT_DEFINITION(OBJECT_ID(@triggerName)) AS definition;
      `);

      const def = result.recordset[0] && result.recordset[0].definition;
      console.log('===', name, '===');
      if (!def) {
        console.log('(no definition)');
        continue;
      }
      const lower = def.toLowerCase();
      const idx = lower.indexOf('total');
      if (idx >= 0) {
        const start = Math.max(0, idx - 250);
        const end = Math.min(def.length, idx + 400);
        console.log(def.substring(start, end).replace(/\r?\n/g, ' '));
      } else {
        console.log('No Total reference found. First 900 chars:');
        console.log(def.substring(0, 900).replace(/\r?\n/g, ' '));
      }
    }

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();

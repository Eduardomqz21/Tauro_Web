const { getConnection, sql } = require('../src/config/database');

async function run() {
  try {
    const pool = await getConnection();
    const request = pool.request();
    request.input('term', sql.VarChar, '%Total%');

    const result = await request.query(`
      SELECT
        o.name AS object_name,
        o.type_desc,
        m.definition
      FROM [Ingresos].sys.sql_modules m
      INNER JOIN [Ingresos].sys.objects o ON m.object_id = o.object_id
      WHERE m.definition LIKE @term
      ORDER BY o.name;
    `);

    console.log('Matches:', result.recordset.length);
    for (const r of result.recordset) {
      const def = r.definition;
      let idx = def.indexOf('Total');
      while (idx >= 0) {
        const start = Math.max(0, idx - 80);
        const end = Math.min(def.length, idx + 80);
        console.log('---');
        console.log(r.object_name, r.type_desc);
        console.log(def.substring(start, end).replace(/\r?\n/g, ' '));
        idx = def.indexOf('Total', idx + 5);
      }
    }

    process.exit(0);
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
}

run();

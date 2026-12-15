import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { pool } from '../src/config/db.js';

const carpeta = path.join('db', 'migrations');

if (!fs.existsSync(carpeta)) {
  console.log('[db:migrate] no hay carpeta db/migrations; nada que aplicar.');
  await pool.end();
  process.exit(0);
}

const archivos = fs
  .readdirSync(carpeta)
  .filter((archivo) => archivo.endsWith('.sql'))
  .sort();

if (archivos.length === 0) {
  console.log('[db:migrate] no hay migraciones pendientes.');
  await pool.end();
  process.exit(0);
}

const cliente = await pool.connect();
try {
  for (const archivo of archivos) {
    const ruta = path.join(carpeta, archivo);
    const sql = fs.readFileSync(ruta, 'utf8');
    console.log(`[db:migrate] aplicando ${archivo}...`);
    await cliente.query('BEGIN');
    await cliente.query(sql);
    await cliente.query('COMMIT');
  }
  console.log(`[db:migrate] listo: ${archivos.length} archivo(s) aplicado(s).`);
} catch (error) {
  await cliente.query('ROLLBACK').catch(() => {});
  console.error('[db:migrate] error:', error.message);
  process.exitCode = 1;
} finally {
  cliente.release();
  await pool.end();
}

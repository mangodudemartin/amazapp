import fs from 'node:fs/promises';
import path from 'node:path';
import sql from 'mssql';
const required = ['SQL_SERVER_FQDN', 'SQL_DATABASE', 'SQL_USERNAME', 'SQL_PASSWORD'];
for (const key of required) if (!process.env[key]) throw new Error(`${key} is required`);
const config = {
  server: process.env.SQL_SERVER_FQDN,
  database: process.env.SQL_DATABASE,
  user: process.env.SQL_USERNAME,
  password: process.env.SQL_PASSWORD,
  port: 1433,
  options: { encrypt: true, trustServerCertificate: false, connectTimeout: 60_000 },
};
const directory = path.dirname(new URL(import.meta.url).pathname);
const names = (await fs.readdir(directory)).filter((x) => /^\d{3}_.*\.sql$/.test(x)).sort();
const pool = await new sql.ConnectionPool(config).connect();
try {
  for (const name of names) {
    const script = await fs.readFile(path.join(directory, name), 'utf8');
    console.log(`Applying ${name}`);
    await pool.request().batch(script);
  }
} finally {
  await pool.close();
}

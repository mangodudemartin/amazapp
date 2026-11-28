import sql from 'mssql';
let pool: sql.ConnectionPool | undefined;
export async function database() {
  if (!pool) {
    const cs = process.env.SQL_CONNECTION_STRING;
    if (!cs) throw new Error('SQL_CONNECTION_STRING is not configured');
    pool = new sql.ConnectionPool(cs);
    await pool.connect();
  }
  if (pool.connected) return pool;
  throw new Error('Azure SQL is reconnecting');
}
export async function closeDatabase() {
  await pool?.close();
  pool = undefined;
}

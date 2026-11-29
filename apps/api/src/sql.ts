import sql from 'mssql';
let pool: sql.ConnectionPool | undefined;
let connecting: Promise<sql.ConnectionPool> | undefined;
export async function database() {
  if (pool?.connected) return pool;
  if (connecting) return connecting;
  connecting = (async () => {
    if (pool) {
      await pool.close().catch(() => undefined);
      pool = undefined;
    }
    const cs = process.env.SQL_CONNECTION_STRING;
    if (!cs) throw new Error('SQL_CONNECTION_STRING is not configured');
    const candidate = new sql.ConnectionPool(cs);
    try {
      await candidate.connect();
      pool = candidate;
      return candidate;
    } catch (error) {
      await candidate.close().catch(() => undefined);
      throw error;
    }
  })().finally(() => {
    connecting = undefined;
  });
  return connecting;
}
export async function databaseAvailable() {
  const connection = await database();
  await connection.request().query('SELECT 1 AS available');
  return true;
}
export async function closeDatabase() {
  await pool?.close();
  pool = undefined;
  connecting = undefined;
}

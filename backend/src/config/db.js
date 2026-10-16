import { databaseSslOptions } from "./db-ssl.js";
import mysql from "mysql2/promise";
import { env } from "./env.js";

let pool = null;
let databaseReady = false;

const createPool = () => mysql.createPool({
  ...(env.dbSocket ? { socketPath: env.dbSocket } : { host: env.dbHost, port: env.dbPort }),
  ssl: databaseSslOptions({ enabled: env.dbSsl, ca: env.dbSslCa, caFile: env.dbSslCaFile }),
  user: env.dbUser,
  password: env.dbPassword,
  database: env.dbName,
  waitForConnections: true,
  connectionLimit: env.dbConnectionLimit,
  queueLimit: 0,
  charset: "utf8mb4",
  timezone: "Z",
  decimalNumbers: true,
  enableKeepAlive: true,
});

const isDatabaseConfigured = () => Boolean((env.dbHost || env.dbSocket) && env.dbUser && env.dbName);
export const isDatabaseReady = () => databaseReady;

const connectDB = async () => {
  if (!isDatabaseConfigured()) {
    console.warn("MySQL is not configured; data features are unavailable.");
    return false;
  }

  try {
    pool ||= createPool();
    await pool.query("SELECT 1");
    databaseReady = true;
    const location = env.dbSocket || `${env.dbHost}:${env.dbPort}`;
    console.log(`MySQL connected: ${location}/${env.dbName}`);
    return true;
  } catch (error) {
    databaseReady = false;
    console.error(`MySQL unavailable: ${error.message}`);
    return false;
  }
};

const disconnectDB = async () => {
  databaseReady = false;
  if (pool) await pool.end();
  pool = null;
};

export const getPool = () => {
  if (!pool || !databaseReady) {
    const error = new Error("Database is unavailable.");
    error.status = 503;
    throw error;
  }
  return pool;
};

export const query = async (sql, parameters = []) => {
  const [rows] = await getPool().execute(sql, parameters);
  return rows;
};

export const withTransaction = async (work, { isolationLevel } = {}) => {
  const connection = await getPool().getConnection();
  try {
    if (isolationLevel === "READ COMMITTED") await connection.query("SET TRANSACTION ISOLATION LEVEL READ COMMITTED");
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const execute = (connection, sql, parameters = []) => connection.execute(sql, parameters);

export { connectDB, disconnectDB };

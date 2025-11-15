import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "crm_user",
  password: process.env.DB_PASSWORD || "secure_password",
  database: process.env.DB_NAME || "crm_game",
  port: parseInt(process.env.DB_PORT || "3306"),
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
});

export const getConnection = async () => {
  return await pool.getConnection();
};

export const query = async (sql: string, values?: any[]) => {
  const [results] = await pool.execute(sql, values);
  return results;
};

export const transaction = async (
  callback: (connection: mysql.PoolConnection) => Promise<void>
) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await callback(connection);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export default pool;

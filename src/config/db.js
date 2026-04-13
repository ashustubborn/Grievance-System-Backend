import mysql from "mysql2/promise";
import "dotenv/config";

const pool = mysql.createPool({
  host:               process.env.DB_HOST,
  user:               process.env.DB_USER,
  password:           process.env.DB_PASSWORD,
  database:           process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
});

// Verify connection on startup
const connection = await pool.getConnection();
console.log("✅ MySQL connected successfully");
connection.release();

export default pool;

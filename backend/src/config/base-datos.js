const mysql = require('mysql2/promise');
const entorno = require('./entorno');

const pool = mysql.createPool({
  host: entorno.dbHost,
  port: entorno.dbPort,
  user: entorno.dbUser,
  password: entorno.dbPassword,
  database: entorno.dbName,
  waitForConnections: true,
  connectionLimit: entorno.dbConnectionLimit,
  queueLimit: 0,
});

async function cerrarPool() {
  await pool.end();
}

module.exports = {
  pool,
  cerrarPool,
};

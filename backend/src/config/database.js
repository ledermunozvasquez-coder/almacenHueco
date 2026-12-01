/**
 * Clase Database que encapsula el pool de conexiones de mysql2/promise.
 * Centraliza la creación del pool, la ejecución de consultas parametrizadas
 * y el manejo de transacciones para operaciones multi-tabla.
 */

const mysql = require('mysql2/promise');
const env = require('./env');

class Database {
  constructor() {
    this.pool = null;
    this.connection = null;
  }

  async conectar() {
    this.pool = mysql.createPool({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
    });

    await this.probarConexion();
  }

  async probarConexion() {
    const [rows] = await this.pool.query('SELECT 1 AS resultado');
    if (!rows || rows.length === 0) {
      throw new Error('La prueba de conexión a MySQL no devolvió filas');
    }
  }

  async obtenerConexion() {
    this.connection = await this.pool.getConnection();
    return this.connection;
  }

  async ejecutarConsulta(sql, parametros = [], conexion = null) {
    const ejecutor = conexion || this.pool;
    const [rows] = await ejecutor.query(sql, parametros);
    return rows;
  }

  async iniciarTransaccion() {
    if (!this.connection) {
      await this.obtenerConexion();
    }
    await this.connection.beginTransaction();
  }

  async confirmarTransaccion() {
    if (this.connection) {
      await this.connection.commit();
    }
  }

  async revertirTransaccion() {
    if (this.connection) {
      await this.connection.rollback();
    }
  }

  async liberarConexion() {
    if (this.connection) {
      this.connection.release();
      this.connection = null;
    }
  }

  async cerrar() {
    await this.liberarConexion();
    if (this.pool) {
      await this.pool.end();
    }
  }
}

module.exports = { Database };

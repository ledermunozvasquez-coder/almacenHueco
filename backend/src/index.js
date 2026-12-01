/**
 * Punto de entrada de la aplicación.
 * Conecta la base de datos, arranca el servidor Express y gestiona
 * el cierre ordenado (SIGINT/SIGTERM) liberando la conexión de MySQL.
 */

const { Database } = require('./config/database');
const env = require('./config/env');

const db = new Database();

async function iniciar() {
  try {
    await db.conectar();

    const { app } = require('./config/app');

    const servidor = app.listen(env.PORT, () => {
      console.log(`🚀 Servidor escuchando en http://localhost:${env.PORT}`);
    });

    // Cierre ordenado ante SIGINT / SIGTERM
    async function cerrar(senal) {
      console.log(`\n🛑 Señal ${senal} recibida. Cerrando servidor...`);
      servidor.close(() => {
        console.log('🔌 Servidor HTTP cerrado.');
      });
      await db.cerrar();
      console.log('💾 Conexión a MySQL liberada.');
      process.exit(0);
    }

    process.on('SIGINT', () => cerrar('SIGINT'));
    process.on('SIGTERM', () => cerrar('SIGTERM'));
  } catch (error) {
    console.error('❌ No se pudo iniciar el servidor:', error.message);
    process.exit(1);
  }
}

iniciar();

module.exports = { app: require('./config/app'), db };

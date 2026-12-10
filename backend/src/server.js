
const app = require('./config/app');
const entorno = require('./config/entorno');

const {
  probarConexion,
  cerrarPool,
} = require('./config/db');
const { iniciarTareasProgramadas } = require('./jobs/tareas-programadas');

let server;
let cerrando = false;
let detenerTareas;

async function iniciarServidor() {
  try {
    await probarConexion();

    console.info('MySQL conectado correctamente');

    server = app.listen(entorno.port, () => {
      console.info(`API escuchando en el puerto ${entorno.port}`);
      console.info(`URL base: http://localhost:${entorno.port}/api/v1`);
      detenerTareas = iniciarTareasProgramadas();
    });
  } catch (error) {
    console.error('Error al iniciar la aplicación:', error.message);
    process.exitCode = 1;

    try {
      await cerrarPool();
    } catch (poolError) {
      console.error('Error al cerrar MySQL:', poolError.message);
    }
  }
}

async function detener(signal) {
  if (cerrando) return;

  cerrando = true;
  console.info(`Señal ${signal} recibida; cerrando servidor`);

  try {
    if (detenerTareas) detenerTareas();

    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) reject(error);
          else resolve();
        });
      });
    }

    await cerrarPool();

    console.info('Servidor y MySQL cerrados correctamente');
  } catch (error) {
    console.error('Error durante el cierre:', error.message);
    process.exitCode = 1;
  }
}

process.once('SIGINT', () => detener('SIGINT'));
process.once('SIGTERM', () => detener('SIGTERM'));

iniciarServidor();

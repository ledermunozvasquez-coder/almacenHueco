const app = require('./app');
const entorno = require('./config/entorno');
const { cerrarPool } = require('./config/base-datos');

const server = app.listen(entorno.port, () => {
  console.info(`API escuchando en el puerto ${entorno.port}`);
});

let cerrando = false;

function detener(signal) {
  if (cerrando) {
    return;
  }
  cerrando = true;
  console.info(`Señal ${signal} recibida; cerrando servidor`);

  server.close((error) => {
    if (error) {
      console.error('Error al cerrar el servidor HTTP', error);
      process.exitCode = 1;
    }

    cerrarPool()
      .then(() => {
        if (error) {
          process.exitCode = 1;
        }
      })
      .catch((poolError) => {
        console.error('Error al cerrar el pool de MySQL', poolError);
        process.exitCode = 1;
      });
  });
}

process.once('SIGINT', () => detener('SIGINT'));
process.once('SIGTERM', () => detener('SIGTERM'));

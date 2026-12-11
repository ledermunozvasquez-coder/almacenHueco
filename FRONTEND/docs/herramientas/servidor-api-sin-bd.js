// Levanta la API real sin MySQL para probar la capa HTTP y la UI.
// Solo se sustituye el repositorio de roles (los guardias de rol responden «sí»);
// cualquier consulta a datos responde 500 ERROR_INTERNO porque no hay base de datos.
// Uso: node servidor-api-sin-bd.js <ruta-backend>   (escucha en el puerto 3999)
const path = require('path');

const backend = path.resolve(process.argv[2]);
process.chdir(backend);
process.env.JWT_SECRET = 'x'.repeat(40);
process.env.DB_PORT = '1';
const repositorioRoles = require(path.join(backend, 'src/repositories/roles.repository'));
for (const clave of Object.keys(repositorioRoles)) {
  if (typeof repositorioRoles[clave] === 'function') repositorioRoles[clave] = async () => true;
}
const app = require(path.join(backend, 'src/config/app'));
app.listen(3999, () => console.log('API sin BD escuchando en http://localhost:3999/api/v1'));

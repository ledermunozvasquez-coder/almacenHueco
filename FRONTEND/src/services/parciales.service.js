/**
 * Carga de fragmentos HTML fijos (plantillas y organismos) del propio frontend.
 * Las rutas son relativas a /src. El HTML devuelto es estático: no se
 * construye con datos del usuario ni de la API.
 */
const cache = new Map();

export async function cargarParcial(rutaRelativaASrc) {
  const url = new URL(`../${rutaRelativaASrc}`, import.meta.url).href;
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((respuesta) => {
      if (!respuesta.ok) throw new Error(`No se pudo cargar el fragmento ${rutaRelativaASrc}`);
      return respuesta.text();
    }));
  }
  return cache.get(url);
}

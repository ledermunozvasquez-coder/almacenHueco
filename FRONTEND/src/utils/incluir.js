import { cargarParcial } from '../services/parciales.service.js';

/**
 * Sustituye cada [data-incluir="ruta/relativa/a/src.html"] por el contenido
 * del fragmento HTML fijo correspondiente (plantillas y organismos).
 */
export async function resolverInclusiones(raiz = document) {
  const propios = raiz.matches?.('[data-incluir]') ? [raiz] : [];
  const pendientes = [...propios, ...raiz.querySelectorAll('[data-incluir]')];
  for (const contenedor of pendientes) {
    const ruta = contenedor.dataset.incluir;
    contenedor.removeAttribute('data-incluir');
    contenedor.innerHTML = await cargarParcial(ruta);
    await resolverInclusiones(contenedor);
  }
}

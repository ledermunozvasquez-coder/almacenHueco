import { clonarPlantilla, rellenar, mostrarEstado, asignarIdAcciones } from '../../utils/dom.js';
import { actualizarPaginacion, alCambiarPagina } from '../../molecules/paginacion/paginacion.js';
import { aplicarPermisos } from '../../molecules/grupo-acciones/grupo-acciones.js';
import { mensajeDeError } from '../../molecules/alerta/alerta.js';
import { CONFIG } from '../../config.js';

/**
 * Organismo tabla de datos.
 * - cargar(consulta) → { data, meta } desde un servicio.
 * - Cada fila se clona de <template id="{plantilla}"> y se rellena con [data-campo].
 * - Los botones [data-accion] reciben data-id y disparan alAccion(accion, registro).
 */
export function crearTablaDatos({ raiz, plantilla = 'plantilla-fila', cargar, idDe, usuario, alAccion, alRellenar, paginada = true }) {
  const cuerpo = raiz.querySelector('[data-tabla-cuerpo]');
  const paginacion = raiz.querySelector('[data-paginacion]');
  const registros = new Map();
  let filtros = {};
  let pagina = 1;

  async function recargar() {
    mostrarEstado(raiz, 'cargando');
    try {
      const consulta = paginada ? { ...filtros, page: pagina, limit: CONFIG.LIMITE_PAGINA } : { ...filtros };
      const { data, meta } = await cargar(consulta);
      const filas = Array.isArray(data) ? data : [];
      registros.clear();
      cuerpo.replaceChildren(...filas.map((registro) => {
        const id = idDe(registro);
        registros.set(String(id), registro);
        const fila = rellenar(clonarPlantilla(plantilla), registro);
        asignarIdAcciones(fila, id);
        aplicarPermisos(fila, usuario);
        alRellenar?.(fila, registro);
        return fila;
      }));
      mostrarEstado(raiz, filas.length ? 'datos' : 'vacio');
      if (paginada) actualizarPaginacion(paginacion, meta);
      return filas;
    } catch (error) {
      raiz.querySelector('[data-tabla-error]').textContent = mensajeDeError(error);
      mostrarEstado(raiz, 'error');
      if (paginacion) paginacion.hidden = true;
      return [];
    }
  }

  alCambiarPagina(paginacion, (paso) => {
    pagina = Math.max(1, pagina + paso);
    recargar();
  });

  cuerpo.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-accion]');
    if (!boton || !alAccion) return;
    alAccion(boton.dataset.accion, registros.get(boton.dataset.id), boton);
  });

  return {
    recargar,
    filtrar(nuevosFiltros) {
      filtros = nuevosFiltros;
      pagina = 1;
      return recargar();
    },
    obtener: (id) => registros.get(String(id)),
  };
}

/**
 * Variante para listas que ya vienen dentro del detalle de un registro.
 * Devuelve una función que pinta el arreglo recibido.
 */
export function crearTablaLocal({ raiz, plantilla, usuario, alRellenar, alAccion }) {
  let filas = [];
  const tabla = crearTablaDatos({
    raiz,
    plantilla,
    usuario,
    alRellenar,
    alAccion,
    paginada: false,
    idDe: (registro) => filas.indexOf(registro),
    cargar: async () => ({ data: filas, meta: null }),
  });
  return (datos = []) => {
    filas = datos;
    return tabla.recargar();
  };
}

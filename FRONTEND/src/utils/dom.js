import { FORMATEADORES } from './formato.js';
import { pintarEstado } from '../atoms/insignia/insignia.js';

/**
 * Utilidades de DOM permitidas por la guía del proyecto:
 * - clonar <template> existentes en el HTML,
 * - rellenar textContent / value / src / href / atributos aria,
 * - mostrar u ocultar bloques de estado ya escritos en el HTML.
 * Nunca se arma HTML con cadenas.
 */
export function clonarPlantilla(id, raiz = document) {
  const plantilla = raiz.querySelector(`template#${id}`) || document.getElementById(id);
  if (!plantilla) throw new Error(`No existe la plantilla #${id}`);
  return plantilla.content.firstElementChild.cloneNode(true);
}

export function leerRuta(objeto, ruta) {
  return ruta.split('.').reduce((actual, clave) => (actual == null ? undefined : actual[clave]), objeto);
}

/**
 * Rellena los elementos [data-campo] de un nodo con los datos.
 * data-formato: moneda | numero | fecha | fecha-hora | porcentaje | estado
 * data-atributo: src | href | value | aria-label (en lugar de textContent)
 */
export function rellenar(nodo, datos) {
  const elementos = nodo.matches?.('[data-campo]') ? [nodo, ...nodo.querySelectorAll('[data-campo]')] : nodo.querySelectorAll('[data-campo]');
  elementos.forEach((elemento) => {
    const valor = leerRuta(datos, elemento.dataset.campo);
    const formato = elemento.dataset.formato || 'texto';
    if (formato === 'estado') {
      pintarEstado(elemento, valor);
      return;
    }
    const atributo = elemento.dataset.atributo;
    if (atributo === 'value') {
      elemento.value = valor ?? '';
    } else if (atributo) {
      if (valor) elemento.setAttribute(atributo, valor);
      else elemento.removeAttribute(atributo);
    } else {
      elemento.textContent = (FORMATEADORES[formato] || FORMATEADORES.texto)(valor);
    }
  });
  return nodo;
}

export function mostrar(elemento, visible = true) {
  if (elemento) elemento.hidden = !visible;
}

export function ocultar(elemento) {
  mostrar(elemento, false);
}

export function vaciar(contenedor) {
  contenedor.replaceChildren();
}

/** Muestra solo el bloque [data-estado=<estado>] dentro de la raíz. */
export function mostrarEstado(raiz, estado) {
  raiz.querySelectorAll(':scope [data-estado]').forEach((bloque) => {
    const contenedor = bloque.parentElement?.closest('[data-estado]');
    if (contenedor && raiz.contains(contenedor)) return;
    bloque.hidden = bloque.dataset.estado !== estado;
  });
}

/** Llena un <select> clonando el <option> de la plantilla indicada. */
export function llenarSelect(select, elementos, { valor, texto, plantilla = 'plantilla-opcion', conservarPrimera = true } = {}) {
  const primera = conservarPrimera ? select.querySelector('option[value=""]') : null;
  select.replaceChildren(...(primera ? [primera] : []));
  elementos.forEach((elemento) => {
    const opcion = clonarPlantilla(plantilla);
    opcion.value = String(elemento[valor]);
    opcion.textContent = typeof texto === 'function' ? texto(elemento) : elemento[texto];
    select.append(opcion);
  });
}

/** Asigna el id del registro a los botones [data-accion] de una fila. */
export function asignarIdAcciones(fila, id) {
  fila.querySelectorAll('[data-accion]').forEach((boton) => {
    boton.dataset.id = String(id);
  });
}

/**
 * Descarga un Blob (PDF) usando el enlace oculto [data-enlace-descarga] que
 * ya existe en la plantilla: solo se le asignan href y download.
 */
export function descargarBlob(blob, nombre) {
  const enlace = document.querySelector('[data-enlace-descarga]');
  const url = URL.createObjectURL(blob);
  enlace.href = url;
  enlace.download = nombre;
  enlace.click();
  setTimeout(() => {
    URL.revokeObjectURL(url);
    enlace.removeAttribute('href');
  }, 1000);
}

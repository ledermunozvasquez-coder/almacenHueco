import { clonarPlantilla, llenarSelect } from './dom.js';
import { formatearMoneda } from './formato.js';

/**
 * Líneas de productos de un formulario (compras, pedidos, ventas).
 * Cada línea se clona de <template id="plantilla-linea">; no se arma HTML.
 */
export function prepararLineas(formulario, { conPrecio = false } = {}) {
  const contenedor = formulario.querySelector('[data-lineas]');
  let productos = [];

  const textoProducto = (p) => `${p.codigo} · ${p.nombre} (${p.talla || '—'} / ${p.color || '—'}) · disp. ${p.existencia_disponible ?? p.existencia_fisica ?? 0}`;

  function agregar() {
    const linea = clonarPlantilla('plantilla-linea');
    const select = linea.querySelector('select[name="id_producto"]');
    llenarSelect(select, productos, { valor: 'id_producto', texto: textoProducto });
    if (conPrecio) {
      select.addEventListener('change', () => {
        const producto = productos.find((p) => String(p.id_producto) === select.value);
        linea.querySelector('[data-precio-linea]').textContent = formatearMoneda(producto?.precio_venta);
      });
    }
    contenedor.append(linea);
  }

  formulario.addEventListener('click', (evento) => {
    if (evento.target.closest('[data-accion="agregar-linea"]')) agregar();
    const quitar = evento.target.closest('[data-accion="quitar-linea"]');
    if (quitar && contenedor.children.length > 1) quitar.closest('[data-linea]').remove();
  });

  return {
    establecerProductos(lista) {
      productos = lista;
    },
    reiniciar() {
      contenedor.replaceChildren();
      agregar();
    },
    leer() {
      const lineas = [...contenedor.querySelectorAll('[data-linea]')].map((linea) => {
        const datos = {
          id_producto: Number(linea.querySelector('[name="id_producto"]').value),
          cantidad: Number(linea.querySelector('[name="cantidad"]').value),
        };
        const costo = linea.querySelector('[name="costo_unitario"]');
        if (costo) datos.costo_unitario = Number(costo.value);
        return datos;
      });
      const ids = lineas.map((l) => l.id_producto);
      if (new Set(ids).size !== ids.length) {
        throw new Error('Hay productos repetidos: agrupe las cantidades en una sola línea.');
      }
      return lineas;
    },
  };
}

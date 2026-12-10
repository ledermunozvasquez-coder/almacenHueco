import { rellenar } from '../../utils/dom.js';

const IMAGEN_POR_DEFECTO = new URL('../../../assets/images/hero-banner.jpg', import.meta.url).href;

/** Molécula tarjeta de producto: rellena la tarjeta clonada con un producto del catálogo. */
export function rellenarTarjetaProducto(tarjeta, producto) {
  const imagen = producto.imagenes?.[0]?.url || producto.imagen || IMAGEN_POR_DEFECTO;
  rellenar(tarjeta, { ...producto, imagen });
  tarjeta.querySelector('img')?.setAttribute('alt', producto.nombre || 'Producto');
  return tarjeta;
}

import { montarTienda } from '../../templates/tienda/tienda.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { rellenarTarjetaProducto } from '../../molecules/tarjeta-producto/tarjeta-producto.js';
import { consultarCatalogo } from '../../services/productos.service.js';

const contenido = await montarTienda();

const catalogo = crearTablaDatos({
  raiz: contenido.querySelector('[data-catalogo]'),
  cargar: consultarCatalogo,
  idDe: (p) => p.id_producto,
  alRellenar: (tarjeta, producto) => {
    rellenarTarjetaProducto(tarjeta, producto);
    tarjeta.querySelector('[data-agotado]').hidden = !producto.agotado_fisicamente;
  },
});
prepararFiltros(contenido.querySelector('[data-filtros]'), catalogo.filtrar);
await catalogo.recargar();

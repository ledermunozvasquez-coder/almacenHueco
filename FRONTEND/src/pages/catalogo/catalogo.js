import { montarTienda } from '../../templates/tienda/tienda.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { rellenarTarjetaProducto } from '../../molecules/tarjeta-producto/tarjeta-producto.js';
import { consultarCatalogo } from '../../services/productos.service.js';
import { llenarSelect } from '../../utils/dom.js';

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
// Las categorías del filtro salen de los productos publicados en el catálogo.
const productos = await catalogo.recargar();
const categorias = [...new Map(productos.map((p) => [p.id_categoria, p])).values()]
  .sort((a, b) => a.categoria.localeCompare(b.categoria, 'es'));
llenarSelect(contenido.querySelector('[name="categoria"]'), categorias, { valor: 'id_categoria', texto: 'categoria' });

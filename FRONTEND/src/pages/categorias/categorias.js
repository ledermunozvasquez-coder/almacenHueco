import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos, crearTablaLocal } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, cerrarDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { mensajeDeError } from '../../molecules/alerta/alerta.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { llenarSelect } from '../../utils/dom.js';
import * as servicio from '../../services/categorias.service.js';

const panel = await montarPanel({ roles: ['Administrador'] });
if (panel) {
  const { usuario, contenido } = panel;
  const dialogo = document.getElementById('dialogo-categoria');
  const dialogoHistorial = document.getElementById('dialogo-historial');
  const selectPadre = dialogo.querySelector('[name="id_categoria_padre"]');

  /** Solo las categorías principales activas pueden ser padre (máximo dos niveles). */
  async function cargarPadres(excluir) {
    const { data } = await servicio.listarCategorias({ estado: 'activa', limit: 100 });
    const principales = data.filter((cat) => !cat.id_categoria_padre && cat.id_categoria !== excluir);
    llenarSelect(selectPadre, principales, { valor: 'id_categoria', texto: 'nombre' });
  }

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarCategorias,
    idDe: (cat) => cat.id_categoria,
    usuario,
    alAccion,
  });
  prepararFiltros(contenido.querySelector('[data-filtros]'), tabla.filtrar);

  const formulario = crearFormularioEntidad(dialogo, {
    alGuardar: (datos, cat) => (cat ? servicio.actualizarCategoria(cat.id_categoria, datos) : servicio.crearCategoria(datos)),
    alExito: (_, cat) => { avisar('success', cat ? 'Categoría actualizada.' : 'Categoría creada.'); return tabla.recargar(); },
  });

  let categoriaHistorial = null;
  const tablaHistorial = crearTablaDatos({
    raiz: dialogoHistorial.querySelector('[data-tabla-historial]'),
    plantilla: 'plantilla-historial',
    paginada: false,
    usuario,
    cargar: async () => {
      const respuesta = await servicio.historialCategoria(categoriaHistorial.id_categoria);
      const data = respuesta.data.map((h) => ({
        ...h,
        resumen: h.valores_anteriores
          ? Object.entries(h.valores_anteriores).map(([clave, valor]) => `${clave}: ${valor ?? '—'}`).join(' · ')
          : '—',
      }));
      return { data, meta: respuesta.meta };
    },
    idDe: (h) => h.id_historial,
    alRellenar: (fila, h) => {
      const boton = fila.querySelector('[data-accion="restaurar"]');
      if (boton && !h.valores_anteriores) boton.hidden = true;
    },
    alAccion: async (accion, h) => {
      if (accion !== 'restaurar') return;
      const { confirmado } = await confirmar({ titulo: 'Restaurar versión', mensaje: `¿Restaurar los valores anteriores al cambio del ${new Date(h.fecha).toLocaleString('es-CO')}?`, textoBoton: 'Restaurar' });
      if (!confirmado) return;
      try {
        await servicio.restaurarCategoria(categoriaHistorial.id_categoria, h.id_historial);
        cerrarDialogo(dialogoHistorial);
        avisar('success', 'Versión restaurada.');
        await tabla.recargar();
      } catch (error) {
        avisar('error', mensajeDeError(error));
      }
    },
  });

  const dialogoDetalle = document.getElementById('dialogo-detalle');
  const pintarProductos = crearTablaLocal({
    raiz: dialogoDetalle.querySelector('[data-tabla-productos]'),
    plantilla: 'plantilla-producto-categoria',
    usuario,
  });

  async function alAccion(accion, cat) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerCategoria(cat.id_categoria);
        rellenarFicha(dialogoDetalle.querySelector('[data-ficha]'), data);
        abrirDialogo(dialogoDetalle);
        await pintarProductos(data.productos);
      } else if (accion === 'editar') {
        await cargarPadres(cat.id_categoria);
        // La API solo edita nombre y descripción; el padre se muestra pero no se envía.
        selectPadre.disabled = true;
        formulario.abrir({ tituloTexto: `Editar «${cat.nombre}»`, datos: cat, ctx: cat });
      } else if (accion === 'estado') {
        const nuevo = cat.estado === 'activa' ? 'inactiva' : 'activa';
        const { confirmado } = await confirmar({ titulo: 'Cambiar estado', mensaje: `¿Marcar la categoría «${cat.nombre}» como ${nuevo}?`, textoBoton: 'Cambiar' });
        if (!confirmado) return;
        await servicio.cambiarEstadoCategoria(cat.id_categoria, nuevo);
        avisar('success', `Categoría ${nuevo}.`);
        await tabla.recargar();
      } else if (accion === 'historial') {
        categoriaHistorial = cat;
        dialogoHistorial.querySelector('[data-formulario-titulo]').textContent = `Historial de «${cat.nombre}»`;
        abrirDialogo(dialogoHistorial);
        await tablaHistorial.recargar();
      } else if (accion === 'eliminar') {
        const { confirmado } = await confirmar({ titulo: 'Eliminar categoría', mensaje: `¿Eliminar «${cat.nombre}»? Solo se permite si no tiene productos ni subcategorías.`, textoBoton: 'Eliminar' });
        if (!confirmado) return;
        await servicio.eliminarCategoria(cat.id_categoria);
        avisar('success', 'Categoría eliminada.');
        await tabla.recargar();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', async () => {
    try {
      await cargarPadres();
      selectPadre.disabled = false;
      formulario.abrir({ tituloTexto: 'Nueva categoría' });
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  });

  await tabla.recargar();
}

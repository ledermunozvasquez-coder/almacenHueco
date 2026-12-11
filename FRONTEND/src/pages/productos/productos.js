import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos, crearTablaLocal } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { mensajeDeError, mostrarError, ocultarAlerta } from '../../molecules/alerta/alerta.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { llenarSelect, rellenar } from '../../utils/dom.js';
import { leerFormulario } from '../../utils/formulario.js';
import * as servicio from '../../services/productos.service.js';
import { listarCategorias } from '../../services/categorias.service.js';

const panel = await montarPanel({ roles: ['Administrador', 'Vendedor'] });
if (panel) {
  const { usuario, contenido } = panel;
  const esAdmin = usuario.rol === 'Administrador';
  const dialogoProducto = document.getElementById('dialogo-producto');
  const dialogoAjuste = document.getElementById('dialogo-ajuste');
  const dialogoImagenes = document.getElementById('dialogo-imagenes');
  const dialogoMovimientos = document.getElementById('dialogo-movimientos');
  const filtros = contenido.querySelector('[data-filtros]');

  // Las categorías solo las consulta el Administrador (spec 004); para el vendedor el filtro queda en «Todas».
  if (esAdmin) {
    try {
      const { data } = await listarCategorias({ estado: 'activa', limit: 100 });
      llenarSelect(filtros.querySelector('[name="categoria"]'), data, { valor: 'id_categoria', texto: 'nombre' });
      llenarSelect(dialogoProducto.querySelector('[name="id_categoria"]'), data, {
        valor: 'id_categoria',
        texto: (cat) => (cat.categoria_padre ? `${cat.categoria_padre} › ${cat.nombre}` : cat.nombre),
      });
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarProductos,
    idDe: (p) => p.id_producto,
    usuario,
    alAccion,
  });
  prepararFiltros(filtros, tabla.filtrar);

  const alertas = esAdmin
    ? crearTablaDatos({
      raiz: contenido.querySelector('[data-tabla-alertas]'),
      plantilla: 'plantilla-alerta',
      cargar: servicio.existenciasBajas,
      idDe: (p) => p.id_producto,
      usuario,
      paginada: false,
    })
    : null;

  // Productos sin ventas en los últimos meses, sugeridos para inactivar (HU-36).
  const formSinVentas = contenido.querySelector('[data-form-sin-ventas]');
  const sinVentas = esAdmin
    ? crearTablaDatos({
      raiz: contenido.querySelector('[data-tabla-sin-ventas]'),
      plantilla: 'plantilla-sin-ventas',
      cargar: () => servicio.productosSinVentas(formSinVentas.meses.value),
      idDe: (p) => p.id_producto,
      usuario,
      paginada: false,
      alAccion,
    })
    : null;
  formSinVentas.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (formSinVentas.reportValidity()) sinVentas?.recargar();
  });

  const recargarTodo = () => Promise.all([tabla.recargar(), alertas?.recargar(), sinVentas?.recargar()]);

  const formularioProducto = crearFormularioEntidad(dialogoProducto, {
    alGuardar: (datos, p) => (p ? servicio.actualizarProducto(p.id_producto, datos) : servicio.crearProducto(datos)),
    alExito: (_, p) => { avisar('success', p ? 'Producto actualizado.' : 'Producto creado con su inventario inicial.'); return recargarTodo(); },
  });

  const formularioAjuste = crearFormularioEntidad(dialogoAjuste, {
    alGuardar: (datos, p) => servicio.ajustarExistencias(p.id_producto, datos),
    alExito: () => { avisar('success', 'Ajuste de existencias registrado.'); return recargarTodo(); },
  });

  const formularioImagenes = crearFormularioEntidad(dialogoImagenes, {
    transformar: () => {
      const imagenes = [...dialogoImagenes.querySelectorAll('[name="imagen"]')].map((campo) => campo.value.trim()).filter(Boolean);
      if (!imagenes.length) throw new Error('Escriba al menos una URL de imagen.');
      return imagenes;
    },
    alGuardar: (imagenes, p) => servicio.agregarImagenes(p.id_producto, imagenes),
    alExito: () => avisar('success', 'Imágenes agregadas.'),
  });

  let productoMovimientos = null;
  const tablaMovimientos = crearTablaDatos({
    raiz: dialogoMovimientos.querySelector('[data-tabla-movimientos]'),
    plantilla: 'plantilla-movimiento',
    cargar: (consulta) => servicio.movimientosProducto(productoMovimientos.id_producto, consulta),
    idDe: (m) => m.id_movimiento,
    usuario,
  });

  function modoFormulario(editando) {
    const existencia = dialogoProducto.querySelector('[data-solo-crear]');
    existencia.hidden = editando;
    existencia.querySelector('input').disabled = editando;
    // El costo no viaja en el listado: al editar es opcional (vacío = no cambia).
    dialogoProducto.querySelector('[name="costo"]').required = !editando;
  }

  // Detalle del producto (HU-39) y comportamiento de ventas (HU-40).
  const dialogoDetalle = document.getElementById('dialogo-detalle');
  const alertaDetalle = dialogoDetalle.querySelector('[data-alerta]');
  const formComportamiento = dialogoDetalle.querySelector('[data-form-comportamiento]');
  let productoDetalle = null;
  const pintarImagenes = crearTablaLocal({
    raiz: dialogoDetalle.querySelector('[data-tabla-imagenes]'),
    plantilla: 'plantilla-imagen',
    usuario,
  });
  const comportamiento = crearTablaDatos({
    raiz: dialogoDetalle.querySelector('[data-tabla-comportamiento]'),
    plantilla: 'plantilla-semana',
    paginada: false,
    usuario,
    idDe: (fila) => fila.semana,
    cargar: async () => {
      const { data } = await servicio.comportamientoProducto(productoDetalle.id_producto, leerFormulario(formComportamiento));
      return { data: data.ventas_semanales, meta: null };
    },
  });
  formComportamiento.addEventListener('submit', (evento) => {
    evento.preventDefault();
    ocultarAlerta(alertaDetalle);
    const { desde, hasta } = leerFormulario(formComportamiento);
    if (!desde || !hasta || hasta < desde) {
      mostrarError(alertaDetalle, { message: 'Indique un rango de fechas válido.', status: 422, code: 'VALIDACION_LOCAL' });
      return;
    }
    comportamiento.recargar();
  });

  async function alAccion(accion, p) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerProducto(p.id_producto);
        productoDetalle = data;
        ocultarAlerta(alertaDetalle);
        rellenarFicha(dialogoDetalle.querySelector('[data-ficha]'), data);
        const hoy = new Date();
        formComportamiento.hasta.value = hoy.toISOString().slice(0, 10);
        formComportamiento.desde.value = new Date(hoy.getTime() - 90 * 24 * 3600 * 1000).toISOString().slice(0, 10);
        abrirDialogo(dialogoDetalle);
        await Promise.all([pintarImagenes(data.imagenes), comportamiento.recargar()]);
      } else if (accion === 'editar') {
        modoFormulario(true);
        formularioProducto.abrir({ tituloTexto: `Editar «${p.nombre}»`, datos: p, ctx: p });
      } else if (accion === 'ajustar') {
        rellenar(dialogoAjuste, p);
        formularioAjuste.abrir({ tituloTexto: `Ajustar existencias · ${p.codigo}`, ctx: p });
      } else if (accion === 'imagenes') {
        const { data } = await servicio.obtenerProducto(p.id_producto);
        rellenar(dialogoImagenes, { cantidad_imagenes: `${data.imagenes?.length || 0} de 5` });
        formularioImagenes.abrir({ tituloTexto: `Imágenes de «${p.nombre}»`, ctx: p });
      } else if (accion === 'movimientos') {
        productoMovimientos = p;
        dialogoMovimientos.querySelector('[data-formulario-titulo]').textContent = `Movimientos · ${p.codigo} ${p.nombre}`;
        abrirDialogo(dialogoMovimientos);
        await tablaMovimientos.filtrar({});
      } else if (accion === 'estado') {
        const nuevo = p.estado === 'activo' ? 'inactivo' : 'activo';
        const { confirmado, motivo } = await confirmar({ titulo: 'Cambiar estado', mensaje: `¿Marcar «${p.nombre}» como ${nuevo}? Un producto con reservas no se puede inactivar.`, textoBoton: 'Cambiar', pedirMotivo: true });
        if (!confirmado) return;
        await servicio.cambiarEstadoProducto(p.id_producto, nuevo, motivo);
        avisar('success', `Producto ${nuevo}.`);
        await recargarTodo();
      } else if (accion === 'eliminar') {
        const { confirmado } = await confirmar({ titulo: 'Eliminar producto', mensaje: `¿Eliminar «${p.nombre}»? Si tiene movimientos o ventas, inactívelo en su lugar.`, textoBoton: 'Eliminar' });
        if (!confirmado) return;
        await servicio.eliminarProducto(p.id_producto);
        avisar('success', 'Producto eliminado.');
        await recargarTodo();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', () => {
    modoFormulario(false);
    formularioProducto.abrir({ tituloTexto: 'Nuevo producto' });
  });

  await recargarTodo();
}

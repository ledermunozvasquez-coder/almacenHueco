import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { mensajeDeError, mostrarError, ocultarAlerta } from '../../molecules/alerta/alerta.js';
import { establecerCargando } from '../../atoms/boton/boton.js';
import { leerFormulario } from '../../utils/formulario.js';
import { llenarSelect, descargarBlob } from '../../utils/dom.js';
import { prepararLineas } from '../../utils/lineas.js';
import * as servicio from '../../services/pedidos.service.js';
import { venderPedido } from '../../services/ventas.service.js';
import { listarClientes } from '../../services/clientes.service.js';
import { listarProductos, consultarCatalogo } from '../../services/productos.service.js';

const panel = await montarPanel({ roles: ['Administrador', 'Vendedor', 'Cliente'] });
if (panel) {
  const { usuario, contenido } = panel;
  const esCliente = usuario.rol === 'Cliente';
  const dialogoPedido = document.getElementById('dialogo-pedido');
  const dialogoEstado = document.getElementById('dialogo-estado');
  const dialogoEnvio = document.getElementById('dialogo-envio');
  const dialogoDetalle = document.getElementById('dialogo-detalle');

  const ACCIONES_POR_ESTADO = {
    estado: ['pendiente', 'confirmado', 'preparando'],
    envio: ['confirmado', 'preparando'],
    cotizar: ['pendiente', 'confirmado', 'preparando'],
    vender: ['confirmado', 'preparando', 'entregado'],
    anular: ['pendiente', 'confirmado', 'preparando'],
    abonar: ['pendiente', 'confirmado', 'preparando'],
  };

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    // El backend limita el alcance según el rol (cliente: solo sus pedidos).
    cargar: esCliente ? servicio.listarMisPedidos : servicio.listarPedidos,
    idDe: (p) => p.id_pedido,
    usuario,
    alAccion,
    alRellenar: (fila, pedido) => {
      Object.entries(ACCIONES_POR_ESTADO).forEach(([accion, estados]) => {
        const boton = fila.querySelector(`[data-accion="${accion}"]`);
        if (boton && !boton.hidden) boton.hidden = !estados.includes(String(pedido.estado).toLowerCase());
      });
    },
  });
  prepararFiltros(contenido.querySelector('[data-filtros]'), tabla.filtrar);

  const porVencer = esCliente
    ? null
    : crearTablaDatos({
      raiz: contenido.querySelector('[data-tabla-por-vencer]'),
      plantilla: 'plantilla-por-vencer',
      paginada: false,
      usuario,
      cargar: () => servicio.pedidosPorVencer(24),
      idDe: (p) => p.id_pedido,
    });
  const recargarTodo = () => Promise.all([tabla.recargar(), porVencer?.recargar()]);

  let detalleActual = [];
  const tablaDetalle = crearTablaDatos({
    raiz: dialogoDetalle.querySelector('[data-tabla-detalle]'),
    plantilla: 'plantilla-detalle',
    paginada: false,
    usuario,
    cargar: async () => ({ data: detalleActual, meta: null }),
    idDe: (d) => d.id_detalle,
    alRellenar: (fila) => {
      const quitar = fila.querySelector('[data-accion="quitar-producto"]');
      if (quitar) quitar.hidden = !esModificable(pedidoDetalle);
    },
    alAccion: async (accion, linea) => {
      if (accion !== 'quitar-producto') return;
      const { confirmado } = await confirmar({ titulo: 'Quitar producto', mensaje: `¿Quitar «${linea.producto}» del pedido ${pedidoDetalle.codigo}? Se libera su reserva.`, textoBoton: 'Quitar' });
      if (confirmado) await modificarPedido(() => servicio.quitarProductoPedido(pedidoDetalle.id_pedido, linea.id_producto));
    },
  });

  // Agregar y quitar productos de un pedido (HU-69 y HU-70).
  let pedidoDetalle = null;
  const alertaDetalle = dialogoDetalle.querySelector('[data-alerta]');
  const formAgregar = dialogoDetalle.querySelector('[data-form-agregar]');
  const esModificable = (pedido) => !esCliente && ['pendiente', 'preparando'].includes(String(pedido?.estado).toLowerCase());

  async function mostrarDetalle(idPedido) {
    const { data } = await servicio.obtenerPedido(idPedido);
    pedidoDetalle = data;
    rellenarFicha(dialogoDetalle.querySelector('[data-ficha]'), data);
    detalleActual = data.detalles || [];
    formAgregar.hidden = !esModificable(data);
    if (!formAgregar.hidden) {
      const productos = await listarProductos({ estado: 'activo', limit: 100 });
      llenarSelect(formAgregar.id_producto, productos.data, {
        valor: 'id_producto',
        texto: (p) => `${p.codigo} · ${p.nombre} · disp. ${p.existencia_disponible}`,
      });
    }
    abrirDialogo(dialogoDetalle);
    await tablaDetalle.recargar();
  }

  async function modificarPedido(operacion) {
    ocultarAlerta(alertaDetalle);
    try {
      await operacion();
      await mostrarDetalle(pedidoDetalle.id_pedido);
      await recargarTodo();
    } catch (error) {
      mostrarError(alertaDetalle, error);
    }
  }

  formAgregar.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!formAgregar.reportValidity()) return;
    await modificarPedido(() => servicio.agregarProductoPedido(pedidoDetalle.id_pedido, leerFormulario(formAgregar)));
  });

  const lineas = prepararLineas(dialogoPedido.querySelector('form'), { conPrecio: true });
  const formularioPedido = crearFormularioEntidad(dialogoPedido, {
    transformar: (datos) => ({ ...datos, productos: lineas.leer() }),
    alGuardar: (datos) => (esCliente ? servicio.crearMiPedido(datos) : servicio.crearPedido(datos)),
    alExito: () => { avisar('success', 'Pedido creado: las existencias quedaron reservadas.'); return recargarTodo(); },
  });
  const formularioEstado = crearFormularioEntidad(dialogoEstado, {
    alGuardar: ({ estado }, pedido) => servicio.cambiarEstadoPedido(pedido.id_pedido, estado),
    alExito: () => { avisar('success', 'Estado del pedido actualizado.'); return recargarTodo(); },
  });
  const formularioEnvio = crearFormularioEntidad(dialogoEnvio, {
    alGuardar: (datos, pedido) => servicio.registrarEnvioPedido(pedido.id_pedido, datos),
    alExito: () => { avisar('success', 'Datos de envío registrados.'); return recargarTodo(); },
  });

  async function alAccion(accion, pedido) {
    try {
      if (accion === 'ver') {
        ocultarAlerta(alertaDetalle);
        await mostrarDetalle(pedido.id_pedido);
      } else if (accion === 'estado') {
        formularioEstado.abrir({ tituloTexto: `Estado del pedido ${pedido.codigo}`, ctx: pedido });
      } else if (accion === 'envio') {
        formularioEnvio.abrir({ tituloTexto: `Envío del pedido ${pedido.codigo}`, datos: pedido, ctx: pedido });
      } else if (accion === 'cotizar') {
        window.location.href = `../envios/envios.html?pedido=${encodeURIComponent(pedido.id_pedido)}`;
      } else if (accion === 'abonar') {
        window.location.href = `../creditos/creditos.html?pedido=${encodeURIComponent(pedido.id_pedido)}`;
      } else if (accion === 'vender') {
        const { confirmado } = await confirmar({ titulo: 'Convertir en venta', mensaje: `¿Generar la venta del pedido ${pedido.codigo}? Las existencias reservadas se descuentan del inventario.`, textoBoton: 'Generar venta' });
        if (!confirmado) return;
        await venderPedido(pedido.id_pedido);
        avisar('success', 'Venta generada a partir del pedido.');
        await recargarTodo();
      } else if (accion === 'pdf') {
        const { data } = await servicio.descargarPedidoPdf(pedido.id_pedido);
        descargarBlob(data, `pedido-${pedido.codigo || pedido.id_pedido}.pdf`);
      } else if (accion === 'anular') {
        const { confirmado, motivo } = await confirmar({ titulo: 'Anular pedido', mensaje: `¿Anular el pedido ${pedido.codigo}? Se liberan las existencias reservadas.`, textoBoton: 'Anular', pedirMotivo: true });
        if (!confirmado) return;
        await servicio.anularPedido(pedido.id_pedido, motivo);
        avisar('success', 'Pedido anulado.');
        await recargarTodo();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', async () => {
    try {
      // El cliente ve el catálogo público; la bodega, los productos activos con existencias.
      const productos = esCliente ? await consultarCatalogo({ limit: 100 }) : await listarProductos({ estado: 'activo', limit: 100 });
      lineas.establecerProductos(productos.data);
      if (!esCliente) {
        const clientes = await listarClientes({ estado: 'activo', limit: 100 });
        llenarSelect(dialogoPedido.querySelector('[name="id_cliente"]'), clientes.data, {
          valor: 'id_cliente',
          texto: (c) => `${c.documento} · ${c.razon_social || [c.nombre_registrado, c.primer_apellido].filter(Boolean).join(' ')}`,
        });
      }
      formularioPedido.abrir({ tituloTexto: 'Nuevo pedido' });
      lineas.reiniciar();
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  });

  // Informe de pedidos en PDF o Excel (HU-79).
  const formInforme = contenido.querySelector('[data-form-informe]');
  formInforme.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!formInforme.reportValidity()) return;
    const boton = evento.submitter;
    const formato = boton.value;
    const consulta = { desde: formInforme.desde.value, hasta: formInforme.hasta.value, formato };
    establecerCargando(boton, true, 'Generando…');
    try {
      const { data } = await servicio.descargarInformePedidos(consulta);
      descargarBlob(data, `pedidos-${consulta.desde}-${consulta.hasta}.${formato === 'excel' ? 'xlsx' : 'pdf'}`);
    } catch (error) {
      avisar('error', mensajeDeError(error));
    } finally {
      establecerCargando(boton, false);
    }
  });

  await recargarTodo();
}

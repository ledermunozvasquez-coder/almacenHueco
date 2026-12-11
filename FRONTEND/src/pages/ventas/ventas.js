import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { mensajeDeError, mostrarAlerta, mostrarError, ocultarAlerta } from '../../molecules/alerta/alerta.js';
import { llenarSelect, descargarBlob } from '../../utils/dom.js';
import { manejarEnvio } from '../../utils/formulario.js';
import { establecerCargando } from '../../atoms/boton/boton.js';
import { prepararLineas } from '../../utils/lineas.js';
import * as servicio from '../../services/ventas.service.js';
import { listarClientes } from '../../services/clientes.service.js';
import { listarProductos } from '../../services/productos.service.js';

const panel = await montarPanel({ roles: ['Administrador', 'Vendedor'] });
if (panel) {
  const { usuario, contenido } = panel;
  const dialogoVenta = document.getElementById('dialogo-venta');
  const dialogoDetalle = document.getElementById('dialogo-detalle');

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarVentas,
    idDe: (v) => v.id_venta,
    usuario,
    alAccion,
    alRellenar: (fila, venta) => {
      const anulada = String(venta.estado).toUpperCase() === 'ANULADA';
      ['confirmar', 'anular'].forEach((accion) => {
        const boton = fila.querySelector(`[data-accion="${accion}"]`);
        if (boton && !boton.hidden) boton.hidden = anulada;
      });
    },
  });
  prepararFiltros(contenido.querySelector('[data-filtros]'), tabla.filtrar);

  let detalleActual = [];
  let ventaAbierta = null;
  const alertaDetalle = dialogoDetalle.querySelector('[data-alerta]');
  const formAgregar = dialogoDetalle.querySelector('[data-form-agregar]');
  const esEditable = () => String(ventaAbierta?.estado).toUpperCase() === 'ACTIVA';
  const tablaDetalle = crearTablaDatos({
    raiz: dialogoDetalle.querySelector('[data-tabla-detalle]'),
    plantilla: 'plantilla-detalle',
    paginada: false,
    usuario,
    cargar: async () => ({ data: detalleActual, meta: null }),
    idDe: (d) => d.id_detalle,
    alRellenar: (fila) => { fila.querySelector('[data-accion="quitar"]').hidden = !esEditable(); },
    alAccion: quitarDelDetalle,
  });

  /** Pinta la ficha y las líneas con la venta que devuelve la API. */
  async function mostrarDetalle(venta) {
    ventaAbierta = venta;
    rellenarFicha(dialogoDetalle.querySelector('[data-ficha]'), venta);
    detalleActual = venta.detalles || [];
    formAgregar.hidden = !esEditable();
    await tablaDetalle.recargar();
  }

  // Agregar y quitar productos de una venta activa (HU-96 y HU-97).
  manejarEnvio(formAgregar, {
    alerta: alertaDetalle,
    textoCargando: 'Agregando…',
    async accion(datos) {
      const { data } = await servicio.agregarProductoVenta(ventaAbierta.id_venta, datos);
      formAgregar.reset();
      await mostrarDetalle(data);
      mostrarAlerta(alertaDetalle, 'success', 'Producto agregado; el total se recalculó.');
      await tabla.recargar();
    },
  });

  async function quitarDelDetalle(accion, linea) {
    if (accion !== 'quitar') return;
    ocultarAlerta(alertaDetalle);
    try {
      const { data } = await servicio.quitarProductoVenta(ventaAbierta.id_venta, linea.id_producto);
      await mostrarDetalle(data);
      mostrarAlerta(alertaDetalle, 'success', 'Producto retirado; las unidades volvieron al inventario.');
      await tabla.recargar();
    } catch (error) {
      mostrarError(alertaDetalle, error);
    }
  }

  const lineas = prepararLineas(dialogoVenta.querySelector('form'), { conPrecio: true });
  const formulario = crearFormularioEntidad(dialogoVenta, {
    transformar: (datos) => ({ ...datos, productos: lineas.leer() }),
    alGuardar: (datos) => servicio.crearVenta(datos),
    alExito: () => { avisar('success', 'Venta registrada.'); return tabla.recargar(); },
  });

  async function alAccion(accion, venta) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerVenta(venta.id_venta);
        const productos = await listarProductos({ estado: 'activo', limit: 100 });
        llenarSelect(formAgregar.querySelector('[name="id_producto"]'), productos.data, {
          valor: 'id_producto',
          texto: (p) => `${p.codigo} · ${p.nombre} · disp. ${p.existencia_disponible ?? 0}`,
        });
        formAgregar.reset();
        ocultarAlerta(alertaDetalle);
        abrirDialogo(dialogoDetalle);
        await mostrarDetalle(data);
      } else if (accion === 'confirmar') {
        const { confirmado } = await confirmar({ titulo: 'Confirmar venta', mensaje: `¿Confirmar la venta ${venta.codigo}?`, textoBoton: 'Confirmar' });
        if (!confirmado) return;
        await servicio.confirmarVenta(venta.id_venta);
        avisar('success', 'Venta confirmada.');
        await tabla.recargar();
      } else if (accion === 'pdf') {
        const { data } = await servicio.descargarComprobante(venta.id_venta);
        descargarBlob(data, `comprobante-${venta.codigo || venta.id_venta}.pdf`);
      } else if (accion === 'anular') {
        const { confirmado, motivo } = await confirmar({ titulo: 'Anular venta', mensaje: `¿Anular la venta ${venta.codigo}? Las unidades regresan al inventario.`, textoBoton: 'Anular', pedirMotivo: true });
        if (!confirmado) return;
        await servicio.anularVenta(venta.id_venta, motivo);
        avisar('success', 'Venta anulada.');
        await tabla.recargar();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', async () => {
    try {
      const [clientes, productos] = await Promise.all([
        listarClientes({ estado: 'activo', limit: 100 }),
        listarProductos({ estado: 'activo', limit: 100 }),
      ]);
      llenarSelect(dialogoVenta.querySelector('[name="id_cliente"]'), clientes.data, {
        valor: 'id_cliente',
        texto: (c) => `${c.documento} · ${c.razon_social || [c.nombre_registrado, c.primer_apellido].filter(Boolean).join(' ')}`,
      });
      lineas.establecerProductos(productos.data);
      formulario.abrir({ tituloTexto: 'Nueva venta' });
      lineas.reiniciar();
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  });

  // Exportación de ventas a PDF o Excel (HU-100 y HU-102).
  const formInforme = contenido.querySelector('[data-form-informe]');
  formInforme.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!formInforme.reportValidity()) return;
    const boton = evento.submitter;
    const consulta = { desde: formInforme.desde.value, hasta: formInforme.hasta.value, formato: boton.value };
    establecerCargando(boton, true, 'Generando…');
    try {
      const { data } = await servicio.descargarReporteVentas(consulta);
      descargarBlob(data, `ventas-${consulta.desde}-${consulta.hasta}.${consulta.formato}`);
    } catch (error) {
      avisar('error', mensajeDeError(error));
    } finally {
      establecerCargando(boton, false);
    }
  });

  await tabla.recargar();
}

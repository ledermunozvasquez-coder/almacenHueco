import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { mensajeDeError } from '../../molecules/alerta/alerta.js';
import { llenarSelect, descargarBlob } from '../../utils/dom.js';
import { establecerCargando } from '../../atoms/boton/boton.js';
import { prepararLineas } from '../../utils/lineas.js';
import * as servicio from '../../services/compras.service.js';
import { listarProveedores } from '../../services/proveedores.service.js';
import { listarProductos } from '../../services/productos.service.js';

const panel = await montarPanel({ roles: ['Administrador', 'Vendedor'] });
if (panel) {
  const { usuario, contenido } = panel;
  const dialogoCompra = document.getElementById('dialogo-compra');
  const dialogoDetalle = document.getElementById('dialogo-detalle');

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarCompras,
    idDe: (compra) => compra.id_compra,
    usuario,
    alAccion,
    alRellenar: (fila, compra) => {
      const anular = fila.querySelector('[data-accion="anular"]');
      if (anular && compra.estado === 'anulada') anular.hidden = true;
    },
  });
  prepararFiltros(contenido.querySelector('[data-filtros]'), tabla.filtrar);

  let detalleActual = [];
  const tablaDetalle = crearTablaDatos({
    raiz: dialogoDetalle.querySelector('[data-tabla-detalle]'),
    plantilla: 'plantilla-detalle',
    paginada: false,
    usuario,
    cargar: async () => ({ data: detalleActual, meta: null }),
    idDe: (d) => d.id_detalle ?? d.id_producto,
  });

  const lineas = prepararLineas(dialogoCompra.querySelector('form'));
  const formulario = crearFormularioEntidad(dialogoCompra, {
    transformar: (datos) => ({ ...datos, productos: lineas.leer() }),
    alGuardar: (datos) => servicio.crearCompra(datos),
    alExito: () => { avisar('success', 'Compra registrada: inventario y costos actualizados.'); return tabla.recargar(); },
  });

  async function alAccion(accion, compra) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerCompra(compra.id_compra);
        rellenarFicha(dialogoDetalle.querySelector('[data-ficha]'), data);
        detalleActual = data.detalles || [];
        abrirDialogo(dialogoDetalle);
        await tablaDetalle.recargar();
      } else if (accion === 'pdf') {
        const { data } = await servicio.descargarCompraPdf(compra.id_compra);
        descargarBlob(data, `compra-${compra.codigo || compra.id_compra}.pdf`);
      } else if (accion === 'anular') {
        const { confirmado, motivo } = await confirmar({ titulo: 'Anular compra', mensaje: `¿Anular la compra ${compra.codigo}? Se descontarán del inventario las unidades que ingresaron.`, textoBoton: 'Anular', pedirMotivo: true });
        if (!confirmado) return;
        await servicio.anularCompra(compra.id_compra, motivo);
        avisar('success', 'Compra anulada.');
        await tabla.recargar();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', async () => {
    try {
      const [proveedores, productos] = await Promise.all([
        listarProveedores({ estado: 'activo', limit: 100 }),
        listarProductos({ estado: 'activo', limit: 100 }),
      ]);
      llenarSelect(dialogoCompra.querySelector('[name="id_proveedor"]'), proveedores.data, {
        valor: 'id_proveedor',
        texto: (p) => `${p.nit} · ${p.razon_social || p.nombre_registrado}`,
      });
      lineas.establecerProductos(productos.data);
      formulario.abrir({ tituloTexto: 'Registrar compra' });
      dialogoCompra.querySelector('[name="fecha_compra"]').value = new Date().toISOString().slice(0, 10);
      lineas.reiniciar();
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  });

  // Reporte mensual de compras (HU-59).
  const formReporte = contenido.querySelector('[data-form-reporte]');
  formReporte.mes.value = new Date().toISOString().slice(0, 7);
  formReporte.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    if (!formReporte.reportValidity()) return;
    const boton = evento.submitter;
    establecerCargando(boton, true, 'Generando…');
    try {
      const mes = formReporte.mes.value;
      const { data } = await servicio.descargarReporteCompras(mes);
      descargarBlob(data, `compras-${mes}.pdf`);
    } catch (error) {
      avisar('error', mensajeDeError(error));
    } finally {
      establecerCargando(boton, false);
    }
  });

  await tabla.recargar();
}

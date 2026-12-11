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
  const tablaDetalle = crearTablaDatos({
    raiz: dialogoDetalle.querySelector('[data-tabla-detalle]'),
    plantilla: 'plantilla-detalle',
    paginada: false,
    usuario,
    cargar: async () => ({ data: detalleActual, meta: null }),
    idDe: (d) => d.id_detalle,
  });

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
        rellenarFicha(dialogoDetalle.querySelector('[data-ficha]'), data);
        detalleActual = data.detalles || [];
        abrirDialogo(dialogoDetalle);
        await tablaDetalle.recargar();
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

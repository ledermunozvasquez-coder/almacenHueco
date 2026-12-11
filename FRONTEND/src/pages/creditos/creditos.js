import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos, crearTablaLocal } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { mensajeDeError } from '../../molecules/alerta/alerta.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { llenarSelect, descargarBlob } from '../../utils/dom.js';
import { formatearMoneda } from '../../utils/formato.js';
import * as servicio from '../../services/creditos.service.js';
import { listarClientes } from '../../services/clientes.service.js';

const panel = await montarPanel({ roles: ['Administrador', 'Vendedor', 'Cliente'] });
if (panel) {
  const { usuario, contenido } = panel;
  const esCliente = usuario.rol === 'Cliente';
  const dialogoCredito = document.getElementById('dialogo-credito');
  const dialogoEstado = document.getElementById('dialogo-estado');
  const dialogoAbono = document.getElementById('dialogo-abono');

  const creditos = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: esCliente ? servicio.listarMisCreditos : servicio.listarCreditos,
    idDe: (c) => c.id_credito,
    usuario,
    alAccion: accionCredito,
    alRellenar: (fila, credito) => {
      const anulado = ['anulado', 'finalizado'].includes(String(credito.estado).toLowerCase());
      fila.querySelectorAll('[data-accion]:not([data-accion="ver"])').forEach((boton) => { if (anulado) boton.hidden = true; });
    },
  });
  prepararFiltros(contenido.querySelector('[data-filtros]'), creditos.filtrar);

  const abonos = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla-abonos]'),
    plantilla: 'plantilla-abono',
    cargar: esCliente ? servicio.listarMisAbonos : servicio.listarAbonos,
    idDe: (a) => a.id_abono,
    usuario,
    alAccion: accionAbono,
    alRellenar: (fila, abono) => {
      const estado = String(abono.estado).toLowerCase();
      ['aprobar', 'rechazar'].forEach((accion) => {
        const boton = fila.querySelector(`[data-accion="${accion}"]`);
        if (boton && !boton.hidden) boton.hidden = estado !== 'pendiente';
      });
      const anular = fila.querySelector('[data-accion="anular"]');
      if (anular && !anular.hidden) anular.hidden = estado === 'anulado';
    },
  });
  prepararFiltros(contenido.querySelector('[data-filtros-abonos]'), abonos.filtrar);

  const formularioCredito = crearFormularioEntidad(dialogoCredito, {
    alGuardar: (datos) => servicio.crearCredito(datos),
    alExito: () => { avisar('success', 'Crédito creado.'); return creditos.recargar(); },
  });
  const formularioEstado = crearFormularioEntidad(dialogoEstado, {
    alGuardar: ({ estado }, credito) => servicio.cambiarEstadoCredito(credito.id_credito, estado),
    alExito: () => { avisar('success', 'Estado del crédito actualizado.'); return creditos.recargar(); },
  });
  const formularioAbono = crearFormularioEntidad(dialogoAbono, {
    transformar(datos) {
      if (datos.metodo_pago === 'transferencia' && !datos.soporte_url) throw new Error('Adjunte la URL del soporte de la transferencia.');
      const { id_pedido: idPedido, ...cuerpo } = datos;
      return { idPedido, cuerpo };
    },
    alGuardar: ({ idPedido, cuerpo }) => (esCliente ? servicio.registrarMiAbono(idPedido, cuerpo) : servicio.registrarAbono(idPedido, cuerpo)),
    alExito: () => {
      avisar('success', esCliente ? 'Abono registrado: queda pendiente de verificación.' : 'Abono registrado.');
      return Promise.all([abonos.recargar(), creditos.recargar()]);
    },
  });

  // Cartera por vencer (HU-94): solo bodega.
  const cartera = esCliente
    ? null
    : crearTablaDatos({
      raiz: contenido.querySelector('[data-tabla-cartera]'),
      plantilla: 'plantilla-cartera',
      paginada: false,
      usuario,
      cargar: () => servicio.creditosPorVencer(30),
      idDe: (c) => c.id_credito,
      alAccion: async (accion, credito, boton) => {
        if (accion !== 'recordatorio') return;
        boton.disabled = true;
        try {
          const { data } = await servicio.enviarRecordatorio(credito.id_credito);
          avisar('success', data.mensaje);
        } catch (error) {
          boton.disabled = false;
          avisar('error', mensajeDeError(error));
        }
      },
    });

  // Estado de cuenta del crédito (HU-83) y detalle del abono (HU-91).
  const detalleCredito = document.getElementById('dialogo-detalle-credito');
  const detalleAbono = document.getElementById('dialogo-detalle-abono');
  const pintarAbonosCredito = crearTablaLocal({
    raiz: detalleCredito.querySelector('[data-tabla-credito-abonos]'),
    plantilla: 'plantilla-credito-abono',
    usuario,
  });
  const pintarPedidosCredito = crearTablaLocal({
    raiz: detalleCredito.querySelector('[data-tabla-credito-pedidos]'),
    plantilla: 'plantilla-credito-pedido',
    usuario,
  });
  const referencia = (registro, id) => registro.codigo || `#${id}`;

  async function accionCredito(accion, credito) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerCredito(credito.id_credito);
        rellenarFicha(detalleCredito.querySelector('[data-ficha]'), data);
        abrirDialogo(detalleCredito);
        await Promise.all([pintarAbonosCredito(data.abonos), pintarPedidosCredito(data.pedidos)]);
      } else if (accion === 'estado') {
        formularioEstado.abrir({ tituloTexto: `Estado del crédito ${referencia(credito, credito.id_credito)}`, ctx: credito });
      } else if (accion === 'anular') {
        const { confirmado, motivo } = await confirmar({ titulo: 'Anular crédito', mensaje: `¿Anular el crédito ${referencia(credito, credito.id_credito)}? No se permite si tiene saldo pendiente.`, textoBoton: 'Anular', pedirMotivo: true });
        if (!confirmado) return;
        await servicio.anularCredito(credito.id_credito, motivo);
        avisar('success', 'Crédito anulado.');
        await creditos.recargar();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  async function accionAbono(accion, abono) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerAbono(abono.id_abono);
        rellenarFicha(detalleAbono.querySelector('[data-ficha]'), data);
        const soporte = detalleAbono.querySelector('[data-bloque-soporte]');
        soporte.hidden = !/^https?:\/\//i.test(data.soporte_url || '');
        if (!soporte.hidden) soporte.querySelector('a').href = data.soporte_url;
        abrirDialogo(detalleAbono);
        return;
      }
      if (accion === 'aprobar' || accion === 'rechazar') {
        const rechazar = accion === 'rechazar';
        const { confirmado, motivo } = await confirmar({
          titulo: rechazar ? 'Rechazar abono' : 'Aprobar abono',
          mensaje: `¿${rechazar ? 'Rechazar' : 'Aprobar'} el abono ${referencia(abono, abono.id_abono)} por ${formatearMoneda(abono.monto)}?`,
          textoBoton: rechazar ? 'Rechazar' : 'Aprobar',
          pedirMotivo: rechazar,
        });
        if (!confirmado) return;
        await servicio.verificarAbono(abono.id_abono, accion, rechazar ? motivo : undefined);
        avisar('success', rechazar ? 'Abono rechazado.' : 'Abono aprobado.');
      } else if (accion === 'pdf') {
        const { data } = await servicio.descargarAbonoPdf(abono.id_abono);
        descargarBlob(data, `abono-${abono.codigo || abono.id_abono}.pdf`);
        return;
      } else if (accion === 'anular') {
        const { confirmado, motivo } = await confirmar({ titulo: 'Anular abono', mensaje: `¿Anular el abono ${referencia(abono, abono.id_abono)}? El saldo del pedido se restablece.`, textoBoton: 'Anular', pedirMotivo: true });
        if (!confirmado) return;
        await servicio.anularAbono(abono.id_abono, motivo);
        avisar('success', 'Abono anulado.');
      }
      await Promise.all([abonos.recargar(), creditos.recargar()]);
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  const abrirAbono = (idPedido) => {
    formularioAbono.abrir({ tituloTexto: 'Registrar abono' });
    if (idPedido) dialogoAbono.querySelector('[name="id_pedido"]').value = idPedido;
  };
  contenido.querySelector('[data-accion="abonar"]').addEventListener('click', () => abrirAbono());
  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', async () => {
    try {
      const { data } = await listarClientes({ estado: 'activo', tipo: 'mayorista', limit: 100 });
      llenarSelect(dialogoCredito.querySelector('[name="id_cliente"]'), data, {
        valor: 'id_cliente',
        texto: (c) => `${c.documento} · ${c.razon_social || [c.nombre_registrado, c.primer_apellido].filter(Boolean).join(' ')}`,
      });
      formularioCredito.abrir({ tituloTexto: 'Nuevo crédito' });
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  });

  await Promise.all([creditos.recargar(), abonos.recargar(), cartera?.recargar()]);
  const pedidoSolicitado = new URLSearchParams(window.location.search).get('pedido');
  if (pedidoSolicitado) abrirAbono(pedidoSolicitado);
}

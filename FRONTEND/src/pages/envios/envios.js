import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { mostrarError, mostrarAlerta, ocultarAlerta } from '../../molecules/alerta/alerta.js';
import { establecerCargando } from '../../atoms/boton/boton.js';
import { manejarEnvio } from '../../utils/formulario.js';
import * as servicio from '../../services/envio.service.js';

/** Mensajes para los errores de la API externa (spec 013: 502/503/504). */
const ERRORES_EXTERNOS = {
  502: 'El servicio de mapas respondió con un error. Intente más tarde.',
  503: 'El servicio de mapas no está disponible o no tiene capacidad en este momento. Intente más tarde.',
  504: 'El servicio de mapas tardó demasiado en responder. Intente de nuevo.',
};

const panel = await montarPanel({ roles: ['Administrador', 'Vendedor'] });
if (panel) {
  const { usuario, contenido } = panel;
  const alerta = contenido.querySelector('[data-alerta]');
  const resultado = contenido.querySelector('[data-resultado]');
  const botonRegistrar = resultado.querySelector('[data-accion="registrar"]');
  const idPedido = new URLSearchParams(window.location.search).get('pedido');
  let ultimaConsulta = null;

  if (idPedido) {
    contenido.querySelector('[data-numero-pedido]').textContent = idPedido;
    contenido.querySelector('[data-aviso-pedido]').hidden = false;
  }

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarCotizaciones,
    idDe: (c) => c.id_cotizacion,
    usuario,
  });

  manejarEnvio(contenido.querySelector('[data-formulario-cotizar]'), {
    alerta,
    textoCargando: 'Consultando mapas…',
    async accion({ origen, destino }) {
      resultado.hidden = true;
      try {
        const { data } = await servicio.cotizarEnvio(origen, destino);
        ultimaConsulta = { origen, destino };
        rellenarFicha(resultado, data);
        resultado.querySelector('[data-desde-cache]').hidden = !data.ruta?.desde_cache;
        botonRegistrar.hidden = !idPedido;
      } catch (error) {
        if (ERRORES_EXTERNOS[error.status]) {
          mostrarAlerta(alerta, 'error', `${ERRORES_EXTERNOS[error.status]} (${error.status} · ${error.code})`);
          return;
        }
        throw error;
      }
    },
  });

  // Geocodificación de la dirección de destino antes de cotizar (HU-89).
  const formCotizar = contenido.querySelector('[data-formulario-cotizar]');
  const geocodificacion = contenido.querySelector('[data-geocodificacion]');
  const botonGeocodificar = formCotizar.querySelector('[data-accion="geocodificar"]');
  botonGeocodificar.addEventListener('click', async () => {
    ocultarAlerta(alerta);
    geocodificacion.hidden = true;
    if (!formCotizar.destino.reportValidity()) return;
    establecerCargando(botonGeocodificar, true, 'Buscando…');
    try {
      const { data } = await servicio.geocodificar(formCotizar.destino.value.trim());
      rellenarFicha(geocodificacion, data);
    } catch (error) {
      if (ERRORES_EXTERNOS[error.status]) mostrarAlerta(alerta, 'error', `${ERRORES_EXTERNOS[error.status]} (${error.status} · ${error.code})`);
      else mostrarError(alerta, error);
    } finally {
      establecerCargando(botonGeocodificar, false);
    }
  });

  botonRegistrar.addEventListener('click', async () => {
    establecerCargando(botonRegistrar, true, 'Registrando…');
    try {
      await servicio.registrarCotizacionPedido(idPedido, ultimaConsulta);
      avisar('success', `Cotización registrada en el pedido ${idPedido}.`);
      botonRegistrar.hidden = true;
      await tabla.recargar();
    } catch (error) {
      mostrarError(alerta, error);
    } finally {
      establecerCargando(botonRegistrar, false);
    }
  });

  await tabla.recargar();
}

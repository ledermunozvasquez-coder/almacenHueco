import { leerFormulario, cargarFormulario, limpiarErrores, mostrarErroresApi } from '../../utils/formulario.js';
import { mostrarError, ocultarAlerta } from '../../molecules/alerta/alerta.js';
import { establecerCargando } from '../../atoms/boton/boton.js';
import { marcarObligatorias } from '../../atoms/etiqueta/etiqueta.js';
import { abrirDialogo, cerrarDialogo } from '../dialogo/dialogo.js';

/**
 * Organismo formulario de entidad: abre un <dialog> con un <form> fijo,
 * valida en el navegador, envía a la API y pinta los errores 422 por campo.
 */
export function crearFormularioEntidad(dialogo, { alGuardar, alExito, transformar = (datos) => datos }) {
  const formulario = dialogo.querySelector('form');
  const alerta = formulario.querySelector('[data-alerta]');
  const titulo = dialogo.querySelector('[data-formulario-titulo]');
  const botonEnviar = formulario.querySelector('button[type="submit"]');
  let contexto = null;
  marcarObligatorias(formulario);

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    ocultarAlerta(alerta);
    limpiarErrores(formulario);
    if (!formulario.checkValidity()) {
      formulario.reportValidity();
      return;
    }
    establecerCargando(botonEnviar, true, 'Guardando…');
    try {
      const datos = transformar(leerFormulario(formulario), contexto, formulario);
      const resultado = await alGuardar(datos, contexto);
      cerrarDialogo(dialogo);
      await alExito?.(resultado, contexto);
    } catch (error) {
      if (error.name !== 'ErrorApi') {
        mostrarError(alerta, { message: error.message, status: 422, code: 'VALIDACION_LOCAL' });
      } else {
        mostrarErroresApi(formulario, error);
        mostrarError(alerta, error);
      }
    } finally {
      establecerCargando(botonEnviar, false);
    }
  });

  return {
    formulario,
    abrir({ tituloTexto, datos = null, ctx = null } = {}) {
      contexto = ctx;
      formulario.reset();
      limpiarErrores(formulario);
      ocultarAlerta(alerta);
      if (titulo && tituloTexto) titulo.textContent = tituloTexto;
      if (datos) cargarFormulario(formulario, datos);
      abrirDialogo(dialogo);
    },
  };
}

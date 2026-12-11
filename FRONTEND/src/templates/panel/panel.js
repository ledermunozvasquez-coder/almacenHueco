import { CONFIG } from '../../config.js';
import { obtenerUsuario, haySesion, tieneRol } from '../../services/sesion.service.js';
import { cerrarSesion } from '../../services/acceso.service.js';
import { resolverInclusiones } from '../../utils/incluir.js';
import { clonarPlantilla } from '../../utils/dom.js';
import { prepararMenuLateral } from '../../organisms/menu-lateral/menu-lateral.js';
import { prepararEncabezado } from '../../organisms/encabezado/encabezado.js';
import { prepararCabecera } from '../../organisms/cabecera-pagina/cabecera-pagina.js';
import { prepararDialogos } from '../../organisms/dialogo/dialogo.js';
import { aplicarPermisos } from '../../molecules/grupo-acciones/grupo-acciones.js';
import { mostrarAlerta } from '../../molecules/alerta/alerta.js';

/**
 * Plantilla panel: protege la ruta (sesión + rol), monta menú y encabezado,
 * y clona el contenido de la página en el slot.
 * Devuelve { usuario, contenido } o null si la vista no está permitida.
 */
export async function montarPanel({ roles = [] } = {}) {
  if (!haySesion()) {
    window.location.replace(`${CONFIG.RUTA_LOGIN}?motivo=requiere-sesion&volver=${encodeURIComponent(window.location.pathname)}`);
    return null;
  }
  const usuario = obtenerUsuario();
  const raiz = document.getElementById('aplicacion');
  await resolverInclusiones(raiz);
  prepararMenuLateral(raiz, usuario);
  prepararDialogos(document);

  const salir = async () => {
    await cerrarSesion().catch(() => {});
    window.location.replace(`${CONFIG.RUTA_LOGIN}?motivo=sesion-cerrada`);
  };

  const contenido = raiz.querySelector('[data-slot="contenido"]');
  if (!tieneRol(roles)) {
    prepararEncabezado(raiz, { usuario, titulo: 'Acceso denegado', alCerrarSesion: salir });
    raiz.querySelector('[data-acceso-denegado]').hidden = false;
    document.title = 'Acceso denegado · Fashion Core';
    return null;
  }

  contenido.append(clonarPlantilla('contenido-pagina'));
  const titulo = prepararCabecera(contenido);
  prepararEncabezado(raiz, { usuario, titulo, alCerrarSesion: salir });
  aplicarPermisos(contenido, usuario);
  document.querySelectorAll('body > dialog').forEach((dialogo) => aplicarPermisos(dialogo, usuario));
  return { usuario, contenido };
}

export function avisar(tipo, mensaje) {
  const alerta = document.querySelector('[data-alerta-global]');
  mostrarAlerta(alerta, tipo, mensaje);
  clearTimeout(avisar.temporizador);
  avisar.temporizador = setTimeout(() => { alerta.hidden = true; }, 6000);
}

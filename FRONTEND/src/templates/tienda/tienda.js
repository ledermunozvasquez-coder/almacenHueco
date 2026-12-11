import { resolverInclusiones } from '../../utils/incluir.js';
import { clonarPlantilla } from '../../utils/dom.js';
import { haySesion } from '../../services/sesion.service.js';
import { prepararCabecera } from '../../organisms/cabecera-pagina/cabecera-pagina.js';

/** Plantilla tienda: vista pública; muestra enlaces según haya o no sesión. */
export async function montarTienda() {
  const raiz = document.getElementById('aplicacion');
  await resolverInclusiones(raiz);
  const conSesion = haySesion();
  raiz.querySelectorAll('[data-sin-sesion]').forEach((enlace) => { enlace.hidden = conSesion; });
  raiz.querySelectorAll('[data-con-sesion]').forEach((enlace) => { enlace.hidden = !conSesion; });
  const contenido = raiz.querySelector('[data-slot="contenido"]');
  contenido.append(clonarPlantilla('contenido-pagina'));
  prepararCabecera(contenido);
  return contenido;
}

import { resolverInclusiones } from '../../utils/incluir.js';
import { clonarPlantilla } from '../../utils/dom.js';
import { prepararCabecera } from '../../organisms/cabecera-pagina/cabecera-pagina.js';

/** Plantilla de autenticación: monta la tarjeta y clona el contenido de la página. */
export async function montarAutenticacion() {
  const raiz = document.getElementById('aplicacion');
  await resolverInclusiones(raiz);
  const slot = raiz.querySelector('[data-slot="contenido"]');
  slot.append(clonarPlantilla('contenido-pagina'));
  prepararCabecera(slot);
  if (!document.title.includes('Fashion Core')) {
    document.title = `${slot.querySelector('.t-auth__title')?.textContent.trim() || 'Acceso'} · Fashion Core`;
  }
  return slot;
}

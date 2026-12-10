import { rellenar } from '../../utils/dom.js';

/** Organismo ficha de entidad: rellena los [data-campo] de la ficha con el registro. */
export function rellenarFicha(ficha, registro) {
  rellenar(ficha, registro);
  ficha.hidden = false;
}

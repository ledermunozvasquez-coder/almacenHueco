/** Átomo avatar: muestra las iniciales del nombre. */
export function establecerIniciales(avatar, nombre = '') {
  const iniciales = nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((parte) => parte[0].toUpperCase()).join('');
  avatar.textContent = iniciales || '?';
}

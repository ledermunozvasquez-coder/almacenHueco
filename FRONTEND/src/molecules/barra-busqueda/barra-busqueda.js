/** Molécula barra de búsqueda: notifica el texto buscado (con retardo al escribir). */
export function alBuscar(formulario, callback, retardo = 350) {
  const campo = formulario.querySelector('input[name="q"]');
  let temporizador;
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    clearTimeout(temporizador);
    callback(campo.value.trim());
  });
  campo.addEventListener('input', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => callback(campo.value.trim()), retardo);
  });
}

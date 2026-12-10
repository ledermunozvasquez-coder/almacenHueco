/** Organismo diálogo: abrir/cerrar <dialog> y confirmación con motivo opcional. */
export function abrirDialogo(dialogo) {
  if (!dialogo.open) dialogo.showModal();
  dialogo.querySelector('input:not([type=hidden]), select, textarea')?.focus();
}

export function cerrarDialogo(dialogo) {
  if (dialogo.open) dialogo.close();
}

export function prepararDialogos(raiz = document) {
  raiz.addEventListener('click', (evento) => {
    const boton = evento.target.closest('[data-cerrar-dialogo]');
    if (boton) cerrarDialogo(boton.closest('dialog'));
  });
}

/**
 * Pide confirmación usando #dialogo-confirmacion (HTML fijo de la plantilla).
 * Devuelve { confirmado, motivo }.
 */
export function confirmar({ titulo = 'Confirmar', mensaje, textoBoton = 'Confirmar', pedirMotivo = false }) {
  const dialogo = document.getElementById('dialogo-confirmacion');
  const motivoCampo = dialogo.querySelector('[name="motivo"]');
  dialogo.querySelector('[data-confirmacion-titulo]').textContent = titulo;
  dialogo.querySelector('[data-confirmacion-mensaje]').textContent = mensaje;
  dialogo.querySelector('[data-confirmacion-boton]').textContent = textoBoton;
  dialogo.querySelector('[data-confirmacion-motivo]').hidden = !pedirMotivo;
  motivoCampo.required = pedirMotivo;
  motivoCampo.value = '';
  dialogo.returnValue = '';
  dialogo.showModal();
  return new Promise((resolver) => {
    dialogo.addEventListener('close', () => {
      resolver({ confirmado: dialogo.returnValue === 'confirmar', motivo: motivoCampo.value.trim() });
    }, { once: true });
  });
}

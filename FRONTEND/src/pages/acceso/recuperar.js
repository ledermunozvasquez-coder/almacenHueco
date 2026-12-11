import { montarAutenticacion } from '../../templates/autenticacion/autenticacion.js';
import { recuperarContrasena } from '../../services/acceso.service.js';
import { manejarEnvio } from '../../utils/formulario.js';
import { mostrarAlerta } from '../../molecules/alerta/alerta.js';

const contenido = await montarAutenticacion();
const alerta = contenido.querySelector('[data-alerta]');
const bloqueDesarrollo = contenido.querySelector('[data-enlace-desarrollo]');

manejarEnvio(contenido.querySelector('[data-formulario-recuperar]'), {
  alerta,
  async accion({ correo }) {
    const { data } = await recuperarContrasena(correo);
    mostrarAlerta(alerta, 'success', data.mensaje);
    // Solo fuera de producción la API devuelve el código (no hay servicio de correo configurado).
    if (data.token_desarrollo) {
      const enlace = bloqueDesarrollo.querySelector('[data-enlace-restablecer]');
      enlace.href = `restablecer.html?token=${encodeURIComponent(data.token_desarrollo)}`;
      bloqueDesarrollo.hidden = false;
    }
  },
});

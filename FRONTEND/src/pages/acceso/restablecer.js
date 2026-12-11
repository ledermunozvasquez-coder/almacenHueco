import { montarAutenticacion } from '../../templates/autenticacion/autenticacion.js';
import { restablecerContrasena } from '../../services/acceso.service.js';
import { manejarEnvio } from '../../utils/formulario.js';

const contenido = await montarAutenticacion();
const formulario = contenido.querySelector('[data-formulario-restablecer]');
const token = new URLSearchParams(window.location.search).get('token');
if (token) formulario.token.value = token;

manejarEnvio(formulario, {
  alerta: contenido.querySelector('[data-alerta]'),
  validar: (form) => (form.contrasena.value !== form.confirmar_contrasena.value ? 'Las contraseñas no coinciden.' : null),
  async accion(datos) {
    await restablecerContrasena(datos);
    window.location.replace('login.html?motivo=contrasena-restablecida');
  },
});

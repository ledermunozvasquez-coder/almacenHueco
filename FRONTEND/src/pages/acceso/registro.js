import { montarAutenticacion } from '../../templates/autenticacion/autenticacion.js';
import { registrarCliente } from '../../services/acceso.service.js';
import { manejarEnvio } from '../../utils/formulario.js';

const contenido = await montarAutenticacion();
contenido.classList.add('t-auth__card--ancha');
const formulario = contenido.querySelector('[data-formulario-registro]');

manejarEnvio(formulario, {
  alerta: contenido.querySelector('[data-alerta]'),
  textoCargando: 'Creando cuenta…',
  validar(form) {
    if (form.contrasena.value !== form.confirmar_contrasena.value) return 'Las contraseñas no coinciden.';
    if (!form.autorizacion_datos.checked) return 'Debe autorizar el tratamiento de datos para registrarse.';
    return null;
  },
  async accion(datos) {
    await registrarCliente(datos);
    window.location.replace('login.html?motivo=registro-exitoso');
  },
});

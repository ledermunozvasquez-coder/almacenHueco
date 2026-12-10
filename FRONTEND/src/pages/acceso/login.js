import { CONFIG } from '../../config.js';
import { montarAutenticacion } from '../../templates/autenticacion/autenticacion.js';
import { iniciarSesion } from '../../services/acceso.service.js';
import { haySesion, obtenerUsuario } from '../../services/sesion.service.js';
import { manejarEnvio } from '../../utils/formulario.js';
import { mostrarAlerta } from '../../molecules/alerta/alerta.js';

const MOTIVOS = {
  'sesion-expirada': ['error', 'Su sesión expiró o fue revocada (401). Inicie sesión de nuevo.'],
  'sesion-cerrada': ['success', 'Cerró sesión correctamente.'],
  'requiere-sesion': ['info', 'Inicie sesión para continuar.'],
  'contrasena-restablecida': ['success', 'Contraseña actualizada. Ya puede iniciar sesión.'],
  'registro-exitoso': ['success', 'Cuenta creada. Inicie sesión con su correo y contraseña.'],
};

function destinoSeguro(volver, usuario) {
  if (volver) {
    const url = new URL(volver, window.location.href);
    if (url.origin === window.location.origin && url.pathname.endsWith('.html') && !url.pathname.includes('/acceso/')) {
      return url.href;
    }
  }
  return new URL(CONFIG.INICIO_POR_ROL[usuario?.rol] || '../catalogo/catalogo.html', window.location.href).href;
}

const parametros = new URLSearchParams(window.location.search);
if (haySesion() && !parametros.get('motivo')) {
  window.location.replace(destinoSeguro(null, obtenerUsuario()));
}

const contenido = await montarAutenticacion();
const alerta = contenido.querySelector('[data-alerta]');
const motivo = MOTIVOS[parametros.get('motivo')];
if (motivo) mostrarAlerta(alerta, motivo[0], motivo[1]);

manejarEnvio(contenido.querySelector('[data-formulario-login]'), {
  alerta,
  textoCargando: 'Ingresando…',
  async accion({ correo, contrasena }) {
    const usuario = await iniciarSesion(correo, contrasena ?? '');
    window.location.replace(destinoSeguro(parametros.get('volver'), usuario));
  },
});

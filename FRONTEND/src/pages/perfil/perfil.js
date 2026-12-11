import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { mostrarError } from '../../molecules/alerta/alerta.js';
import { cargarFormulario, manejarEnvio } from '../../utils/formulario.js';
import { guardarSesion, obtenerToken, obtenerUsuario } from '../../services/sesion.service.js';
import { obtenerPerfil, actualizarPerfil } from '../../services/usuarios.service.js';

const panel = await montarPanel();
if (panel) {
  const { contenido } = panel;
  const alerta = contenido.querySelector('[data-alerta]');
  const fichaPerfil = contenido.querySelector('[data-ficha-perfil]');
  const formulario = contenido.querySelector('[data-formulario-perfil]');

  function pintar(perfil) {
    rellenarFicha(fichaPerfil, perfil);
    cargarFormulario(formulario, perfil);
    formulario.hidden = false;
  }

  try {
    const { data } = await obtenerPerfil();
    pintar(data);
  } catch (error) {
    mostrarError(alerta, error);
  } finally {
    contenido.querySelector('[data-cargando]').hidden = true;
  }

  manejarEnvio(formulario, {
    alerta,
    textoCargando: 'Guardando…',
    async accion(datos) {
      const { data } = await actualizarPerfil(datos);
      const perfil = data?.usuario || data;
      if (perfil?.id_usuario) {
        // Mantiene el nombre del encabezado al día; el token no cambia.
        guardarSesion({ token: obtenerToken(), usuario: { ...obtenerUsuario(), ...perfil, rol: perfil.rol || obtenerUsuario()?.rol } });
        pintar(perfil);
      }
      formulario.querySelector('[name="contrasena"]').value = '';
      avisar('success', 'Perfil actualizado.');
    },
  });
}

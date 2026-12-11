import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { mensajeDeError } from '../../molecules/alerta/alerta.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { establecerCargando } from '../../atoms/boton/boton.js';
import { llenarSelect, descargarBlob } from '../../utils/dom.js';
import { leerFormulario } from '../../utils/formulario.js';
import * as servicio from '../../services/usuarios.service.js';
import { listarRoles } from '../../services/roles.service.js';

const panel = await montarPanel({ roles: ['Administrador'] });
if (panel) {
  const { usuario, contenido } = panel;
  const filtros = contenido.querySelector('[data-filtros]');
  const dialogo = document.getElementById('dialogo-usuario');

  try {
    const { data: roles } = await listarRoles({ limit: 100 });
    llenarSelect(filtros.querySelector('[name="rol"]'), roles, { valor: 'id_rol', texto: 'nombre' });
    llenarSelect(dialogo.querySelector('[name="id_rol"]'), roles.filter((rol) => rol.estado !== 'inactivo'), { valor: 'id_rol', texto: 'nombre' });
  } catch (error) {
    avisar('error', mensajeDeError(error));
  }

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarUsuarios,
    idDe: (registro) => registro.id_usuario,
    usuario,
    alAccion,
  });
  prepararFiltros(filtros, tabla.filtrar);

  const formulario = crearFormularioEntidad(dialogo, {
    transformar(datos, existente) {
      if (!existente && !datos.contrasena) throw new Error('La contraseña es obligatoria para crear el usuario.');
      if (existente && datos.autorizacion_datos === false) delete datos.autorizacion_datos;
      return datos;
    },
    alGuardar: (datos, existente) => (existente ? servicio.actualizarUsuario(existente.id_usuario, datos) : servicio.crearUsuario(datos)),
    alExito: (_, existente) => { avisar('success', existente ? 'Usuario actualizado.' : 'Usuario creado.'); return tabla.recargar(); },
  });

  async function alAccion(accion, registro) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerUsuario(registro.id_usuario);
        const detalle = document.getElementById('dialogo-detalle');
        rellenarFicha(detalle.querySelector('[data-ficha]'), data);
        abrirDialogo(detalle);
      } else if (accion === 'editar') {
        formulario.abrir({ tituloTexto: `Editar a ${registro.nombre} ${registro.apellido}`, datos: registro, ctx: registro });
      } else if (accion === 'estado') {
        const nuevo = registro.estado === 'activo' ? 'inactivo' : 'activo';
        const { confirmado } = await confirmar({ titulo: 'Cambiar estado', mensaje: `¿Cambiar el estado de ${registro.correo} a «${nuevo}»? Un usuario inactivo no puede iniciar sesión.`, textoBoton: 'Cambiar' });
        if (!confirmado) return;
        await servicio.cambiarEstadoUsuario(registro.id_usuario, nuevo);
        avisar('success', `Usuario ${nuevo}.`);
        await tabla.recargar();
      } else if (accion === 'eliminar') {
        const { confirmado } = await confirmar({ titulo: 'Eliminar usuario', mensaje: `¿Eliminar a ${registro.correo}? Si tiene operaciones registradas, inactívelo en su lugar.`, textoBoton: 'Eliminar' });
        if (!confirmado) return;
        await servicio.eliminarUsuario(registro.id_usuario);
        avisar('success', 'Usuario eliminado.');
        await tabla.recargar();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', () => formulario.abrir({ tituloTexto: 'Nuevo usuario' }));
  const reportes = [['reporte', 'pdf', 'reporte-usuarios.pdf'], ['reporte-excel', 'excel', 'reporte-usuarios.xlsx']];
  reportes.forEach(([accion, formato, archivo]) => {
    contenido.querySelector(`[data-accion="${accion}"]`).addEventListener('click', async (evento) => {
      const boton = evento.currentTarget;
      establecerCargando(boton, true, 'Generando…');
      try {
        const { data } = await servicio.descargarReporteUsuarios(leerFormulario(filtros), formato);
        descargarBlob(data, archivo);
      } catch (error) {
        avisar('error', mensajeDeError(error));
      } finally {
        establecerCargando(boton, false);
      }
    });
  });

  await tabla.recargar();
}

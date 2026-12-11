import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { mensajeDeError, mostrarError, ocultarAlerta } from '../../molecules/alerta/alerta.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import { clonarPlantilla, rellenar } from '../../utils/dom.js';
import * as servicio from '../../services/roles.service.js';

const panel = await montarPanel({ roles: ['Administrador'] });
if (panel) {
  const { usuario, contenido } = panel;
  let permisosDisponibles = [];

  function pintarPermisos(dialogo, seleccionados = []) {
    const lista = dialogo.querySelector('[data-lista-permisos]');
    lista.replaceChildren(...permisosDisponibles.map((permiso) => {
      const opcion = rellenar(clonarPlantilla('plantilla-permiso'), permiso);
      const casilla = opcion.querySelector('[data-permiso]');
      casilla.value = String(permiso.id_permiso);
      casilla.checked = seleccionados.includes(permiso.id_permiso);
      return opcion;
    }));
  }
  const marcados = (dialogo) => [...dialogo.querySelectorAll('[data-permiso]:checked')].map((casilla) => Number(casilla.value));

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarRoles,
    idDe: (rol) => rol.id_rol,
    usuario,
    alAccion,
  });
  prepararFiltros(contenido.querySelector('[data-filtros]'), tabla.filtrar);

  const dialogoRol = document.getElementById('dialogo-rol');
  const formularioRol = crearFormularioEntidad(dialogoRol, {
    transformar(datos, rol) {
      if (rol) return datos;
      const permisos = marcados(dialogoRol);
      if (!permisos.length) throw new Error('Seleccione al menos un permiso.');
      return { ...datos, permisos };
    },
    alGuardar: (datos, rol) => (rol ? servicio.actualizarRol(rol.id_rol, datos) : servicio.crearRol(datos)),
    alExito: (_, rol) => { avisar('success', rol ? 'Rol actualizado.' : 'Rol creado.'); return tabla.recargar(); },
  });

  const dialogoPermisos = document.getElementById('dialogo-permisos');
  const formularioPermisos = crearFormularioEntidad(dialogoPermisos, {
    async alGuardar(_, { rol, actuales }) {
      const nuevos = marcados(dialogoPermisos);
      if (!nuevos.length) throw new Error('El rol debe conservar al menos un permiso.');
      const agregar = nuevos.filter((id) => !actuales.includes(id));
      const quitar = actuales.filter((id) => !nuevos.includes(id));
      if (agregar.length) await servicio.asignarPermisos(rol.id_rol, agregar);
      for (const id of quitar) await servicio.quitarPermiso(rol.id_rol, id);
    },
    alExito: () => avisar('success', 'Permisos actualizados.'),
  });

  async function cargarPermisosDisponibles() {
    if (!permisosDisponibles.length) {
      permisosDisponibles = (await servicio.listarPermisos()).data;
    }
  }

  // Detalle del rol (HU-05) con sus permisos: listar, buscar y retirar (HU-09 a HU-11).
  const dialogoDetalle = document.getElementById('dialogo-detalle');
  const alertaDetalle = dialogoDetalle.querySelector('[data-alerta]');
  let rolDetalle = null;
  const permisosRol = crearTablaDatos({
    raiz: dialogoDetalle.querySelector('[data-tabla-permisos]'),
    plantilla: 'plantilla-permiso-rol',
    cargar: (consulta) => servicio.permisosDeRol(rolDetalle.id_rol, consulta),
    idDe: (permiso) => permiso.id_permiso,
    usuario,
    async alAccion(accion, permiso) {
      if (accion !== 'retirar') return;
      const { confirmado } = await confirmar({ titulo: 'Retirar permiso', mensaje: `¿Retirar «${permiso.nombre}» del rol «${rolDetalle.nombre}»?`, textoBoton: 'Retirar' });
      if (!confirmado) return;
      ocultarAlerta(alertaDetalle);
      try {
        await servicio.quitarPermiso(rolDetalle.id_rol, permiso.id_permiso);
        await permisosRol.recargar();
      } catch (error) {
        mostrarError(alertaDetalle, error);
      }
    },
  });
  prepararFiltros(dialogoDetalle.querySelector('[data-filtros-permisos]'), permisosRol.filtrar);

  async function alAccion(accion, rol) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerRol(rol.id_rol);
        rolDetalle = data;
        ocultarAlerta(alertaDetalle);
        rellenarFicha(dialogoDetalle.querySelector('[data-ficha]'), data);
        dialogoDetalle.querySelector('[data-filtros-permisos] input').value = '';
        abrirDialogo(dialogoDetalle);
        await permisosRol.filtrar({});
      } else if (accion === 'editar') {
        dialogoRol.querySelectorAll('[data-solo-crear]').forEach((el) => { el.hidden = true; });
        formularioRol.abrir({ tituloTexto: `Editar rol «${rol.nombre}»`, datos: rol, ctx: rol });
      } else if (accion === 'permisos') {
        await cargarPermisosDisponibles();
        const actuales = (await servicio.permisosDeRol(rol.id_rol)).data.map((p) => p.id_permiso);
        formularioPermisos.abrir({ tituloTexto: `Permisos de «${rol.nombre}»`, ctx: { rol, actuales } });
        pintarPermisos(dialogoPermisos, actuales);
      } else if (accion === 'estado') {
        const nuevo = rol.estado === 'inactivo' ? 'activo' : 'inactivo';
        const { confirmado } = await confirmar({ titulo: 'Cambiar estado', mensaje: `¿Marcar el rol «${rol.nombre}» como ${nuevo}? Los roles base y los que tienen usuarios activos no se pueden inactivar.`, textoBoton: 'Cambiar' });
        if (!confirmado) return;
        await servicio.cambiarEstadoRol(rol.id_rol, nuevo);
        avisar('success', `Rol ${nuevo}.`);
        await tabla.recargar();
      } else if (accion === 'eliminar') {
        const { confirmado } = await confirmar({ titulo: 'Eliminar rol', mensaje: `¿Eliminar el rol «${rol.nombre}»? Los roles con usuarios asignados no se pueden eliminar.`, textoBoton: 'Eliminar' });
        if (!confirmado) return;
        await servicio.eliminarRol(rol.id_rol);
        avisar('success', 'Rol eliminado.');
        await tabla.recargar();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', async () => {
    try {
      await cargarPermisosDisponibles();
      dialogoRol.querySelectorAll('[data-solo-crear]').forEach((el) => { el.hidden = false; });
      formularioRol.abrir({ tituloTexto: 'Nuevo rol' });
      pintarPermisos(dialogoRol);
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  });

  await tabla.recargar();
}

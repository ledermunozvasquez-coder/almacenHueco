import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { confirmar } from '../../organisms/dialogo/dialogo.js';
import { mensajeDeError } from '../../molecules/alerta/alerta.js';
import { llenarSelect } from '../../utils/dom.js';
import * as servicio from '../../services/clientes.service.js';
import { listarRoles } from '../../services/roles.service.js';
import { listarUsuarios } from '../../services/usuarios.service.js';

const panel = await montarPanel({ roles: ['Administrador', 'Vendedor'] });
if (panel) {
  const { usuario, contenido } = panel;
  const dialogo = document.getElementById('dialogo-cliente');

  // Solo el Administrador asigna vendedor (los usuarios y roles son de su ámbito, spec 001/002).
  if (usuario.rol === 'Administrador') {
    try {
      const { data: roles } = await listarRoles({ q: 'Vendedor', limit: 100 });
      const rolVendedor = roles.find((rol) => rol.nombre === 'Vendedor');
      if (rolVendedor) {
        const { data: vendedores } = await listarUsuarios({ rol: rolVendedor.id_rol, estado: 'activo', limit: 100 });
        llenarSelect(dialogo.querySelector('[name="id_vendedor_asignado"]'), vendedores, {
          valor: 'id_usuario',
          texto: (v) => `${v.nombre} ${v.apellido}`,
        });
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarClientes,
    idDe: (c) => c.id_cliente,
    usuario,
    alAccion,
  });
  prepararFiltros(contenido.querySelector('[data-filtros]'), tabla.filtrar);

  const formulario = crearFormularioEntidad(dialogo, {
    transformar(datos, existente) {
      if (datos.tipo_cliente === 'mayorista' && (!datos.nit || !datos.razon_social)) {
        throw new Error('Los clientes mayoristas requieren NIT y razón social.');
      }
      if (!existente) return datos;
      // La edición usa el nombre de campo «documento» (ver validador de actualización).
      const { numero_documento: documento, ...resto } = datos;
      return { ...resto, documento };
    },
    alGuardar: (datos, existente) => (existente ? servicio.actualizarCliente(existente.id_cliente, datos) : servicio.crearCliente(datos)),
    alExito: (_, existente) => { avisar('success', existente ? 'Cliente actualizado.' : 'Cliente registrado.'); return tabla.recargar(); },
  });

  async function alAccion(accion, cliente) {
    try {
      if (accion === 'editar') {
        formulario.abrir({ tituloTexto: `Editar cliente ${cliente.documento}`, datos: cliente, ctx: cliente });
      } else if (accion === 'estado') {
        const nuevo = cliente.estado === 'activo' ? 'inactivo' : 'activo';
        const { confirmado } = await confirmar({ titulo: 'Cambiar estado', mensaje: `¿Marcar al cliente ${cliente.documento} como ${nuevo}? Si tiene pedidos pendientes, la API pedirá confirmarlo.`, textoBoton: 'Cambiar' });
        if (!confirmado) return;
        try {
          await servicio.cambiarEstadoCliente(cliente.id_cliente, nuevo);
        } catch (error) {
          if (error.status !== 409) throw error;
          const segunda = await confirmar({ titulo: 'Pedidos pendientes', mensaje: `${error.message}. ¿Desea inactivarlo de todas formas?`, textoBoton: 'Inactivar' });
          if (!segunda.confirmado) return;
          await servicio.cambiarEstadoCliente(cliente.id_cliente, nuevo, true);
        }
        avisar('success', `Cliente ${nuevo}.`);
        await tabla.recargar();
      } else if (accion === 'eliminar') {
        const { confirmado } = await confirmar({ titulo: 'Eliminar cliente', mensaje: `¿Eliminar al cliente ${cliente.documento}? Si tiene pedidos o ventas, inactívelo en su lugar.`, textoBoton: 'Eliminar' });
        if (!confirmado) return;
        await servicio.eliminarCliente(cliente.id_cliente);
        avisar('success', 'Cliente eliminado.');
        await tabla.recargar();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', () => formulario.abrir({ tituloTexto: 'Nuevo cliente' }));
  await tabla.recargar();
}

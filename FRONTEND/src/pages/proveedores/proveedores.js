import { montarPanel, avisar } from '../../templates/panel/panel.js';
import { crearTablaDatos, crearTablaLocal } from '../../organisms/tabla-datos/tabla-datos.js';
import { prepararFiltros } from '../../organisms/barra-filtros/barra-filtros.js';
import { crearFormularioEntidad } from '../../organisms/formulario-entidad/formulario-entidad.js';
import { abrirDialogo, confirmar } from '../../organisms/dialogo/dialogo.js';
import { mensajeDeError } from '../../molecules/alerta/alerta.js';
import { rellenarFicha } from '../../organisms/ficha-entidad/ficha-entidad.js';
import * as servicio from '../../services/proveedores.service.js';

const panel = await montarPanel({ roles: ['Administrador', 'Vendedor'] });
if (panel) {
  const { usuario, contenido } = panel;
  const tabla = crearTablaDatos({
    raiz: contenido.querySelector('[data-tabla]'),
    cargar: servicio.listarProveedores,
    idDe: (p) => p.id_proveedor,
    usuario,
    alAccion,
  });
  prepararFiltros(contenido.querySelector('[data-filtros]'), tabla.filtrar);

  const formulario = crearFormularioEntidad(document.getElementById('dialogo-proveedor'), {
    alGuardar: (datos, p) => (p ? servicio.actualizarProveedor(p.id_proveedor, datos) : servicio.crearProveedor(datos)),
    alExito: (_, p) => { avisar('success', p ? 'Proveedor actualizado.' : 'Proveedor registrado.'); return tabla.recargar(); },
  });

  const dialogoDetalle = document.getElementById('dialogo-detalle');
  const pintarCompras = crearTablaLocal({
    raiz: dialogoDetalle.querySelector('[data-tabla-compras]'),
    plantilla: 'plantilla-compra-proveedor',
    usuario,
  });

  async function alAccion(accion, p) {
    try {
      if (accion === 'ver') {
        const { data } = await servicio.obtenerProveedor(p.id_proveedor);
        rellenarFicha(dialogoDetalle.querySelector('[data-ficha]'), data);
        abrirDialogo(dialogoDetalle);
        await pintarCompras(data.ultimas_compras);
      } else if (accion === 'editar') {
        formulario.abrir({ tituloTexto: `Editar «${p.razon_social || p.nombre_registrado}»`, datos: p, ctx: p });
      } else if (accion === 'estado') {
        const nuevo = p.estado === 'activo' ? 'inactivo' : 'activo';
        const { confirmado } = await confirmar({ titulo: 'Cambiar estado', mensaje: `¿Marcar al proveedor ${p.nit} como ${nuevo}? Un proveedor inactivo no recibe compras nuevas.`, textoBoton: 'Cambiar' });
        if (!confirmado) return;
        await servicio.cambiarEstadoProveedor(p.id_proveedor, nuevo);
        avisar('success', `Proveedor ${nuevo}.`);
        await tabla.recargar();
      } else if (accion === 'eliminar') {
        const { confirmado } = await confirmar({ titulo: 'Eliminar proveedor', mensaje: `¿Eliminar al proveedor ${p.nit}? Si tiene compras, inactívelo en su lugar.`, textoBoton: 'Eliminar' });
        if (!confirmado) return;
        await servicio.eliminarProveedor(p.id_proveedor);
        avisar('success', 'Proveedor eliminado.');
        await tabla.recargar();
      }
    } catch (error) {
      avisar('error', mensajeDeError(error));
    }
  }

  contenido.querySelector('[data-accion="nuevo"]').addEventListener('click', () => formulario.abrir({ tituloTexto: 'Nuevo proveedor' }));
  await tabla.recargar();
}

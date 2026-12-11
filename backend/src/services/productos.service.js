const ErrorAplicacion = require('../utils/error-aplicacion');
const { crearProducto } = require('../models/producto.model');

const MAXIMO_IMAGENES = 5;

function errorProductoNoEncontrado() {
  return new ErrorAplicacion('Producto no encontrado', {
    statusCode: 404,
    code: 'PRODUCTO_NO_ENCONTRADO',
  });
}

function errorCodigoDuplicado(causa) {
  return new ErrorAplicacion('Ya existe un producto con ese código', {
    statusCode: 409,
    code: 'CODIGO_PRODUCTO_DUPLICADO',
    cause: causa,
  });
}

function errorPrecioMenorCosto() {
  return new ErrorAplicacion('El precio de venta no puede ser menor que el costo', {
    statusCode: 422,
    code: 'PRECIO_MENOR_COSTO',
  });
}

/**
 * Regla FR-025 (resuelta en /speckit.clarify): precio de venta = costo × (1 + margen
 * del tipo de cliente «Al Detal»), redondeado hacia arriba a la centena.
 */
function calcularPrecioVenta(costo, margenPorcentaje) {
  const bruto = Number(costo) * (1 + Number(margenPorcentaje) / 100);
  return Math.ceil(bruto / 100) * 100;
}

function convertirEstado(estado) {
  return estado === 'activo' || estado === '1' || estado === 1 ? 1 : 0;
}

function crearServicioProductos(repository, inventarioService, historialRepository = null) {
  return {
    async listar(filtros = {}) {
      const resultado = await repository.listar({
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        categoria: filtros.categoria === undefined
          ? undefined
          : Number(filtros.categoria),
        estado: filtros.estado === undefined
          ? undefined
          : convertirEstado(filtros.estado),
        q: (filtros.q || '').trim(),
      });
      return {
        data: resultado.data.map(crearProducto),
        meta: {
          ...resultado.meta,
          costo_oculto: true,
        },
      };
    },

    async obtener(id) {
      const fila = await repository.obtenerPorId(Number(id));
      if (!fila) {
        throw new ErrorAplicacion('Producto no encontrado', {
          statusCode: 404,
          code: 'PRODUCTO_NO_ENCONTRADO',
        });
      }
      return {
        data: crearProducto(fila),
        meta: {
          costo_oculto: true,
        },
      };
    },

    async catalogo(filtros = {}) {
      const filas = await repository.listarCatalogo({
        talla: (filtros.talla || '').trim() || undefined,
        color: (filtros.color || '').trim() || undefined,
        categoria: filtros.categoria === undefined
          ? undefined
          : Number(filtros.categoria),
        q: (filtros.q || '').trim(),
      });
      return {
        data: filas.map((fila) => crearProducto(fila, { catalogo: true })),
        meta: {
          precio_utilizado: 'Producto.precio_venta',
        },
      };
    },

    async sugerirSinVentas(meses = 6) {
      const filas = await repository.listarSinVentas({ meses: Number(meses) });
      return {
        data: filas.map(crearProducto),
        meta: {
          meses: Number(meses),
        },
      };
    },

    async listarExistenciasBajas() {
      const filas = await repository.listarExistenciasBajas();
      return {
        data: filas.map(crearProducto),
        meta: {
          criterio: 'cantidad física <= stock mínimo',
        },
      };
    },

    async listarMovimientos(idProducto, filtros = {}) {
      const producto = await repository.obtenerPorId(Number(idProducto));
      if (!producto) {
        throw new ErrorAplicacion('Producto no encontrado', {
          statusCode: 404,
          code: 'PRODUCTO_NO_ENCONTRADO',
        });
      }
      const resultado = await inventarioService.listarMovimientos({
        idProducto: Number(idProducto),
        page: Number(filtros.page || 1),
        limit: Number(filtros.limit || 10),
        desde: filtros.desde,
        hasta: filtros.hasta,
      });
      return {
        ...resultado,
        meta: {
          ...resultado.meta,
          campos_no_disponibles: ['documento'],
        },
      };
    },

    async comportamiento(idProducto, { desde, hasta, page = 1, limit = 10 }) {
      const producto = await repository.obtenerPorId(Number(idProducto));
      if (!producto) {
        throw new ErrorAplicacion('Producto no encontrado', {
          statusCode: 404,
          code: 'PRODUCTO_NO_ENCONTRADO',
        });
      }
      const [ventasSemanales, movimientos] = await Promise.all([
        repository.listarVentasSemanales({
          idProducto: Number(idProducto),
          desde,
          hasta,
        }),
        inventarioService.listarMovimientos({
          idProducto: Number(idProducto),
          page: Number(page),
          limit: Number(limit),
          desde,
          hasta,
        }),
      ]);
      return {
        data: {
          ventas_semanales: ventasSemanales.map((fila) => ({
            semana: Number(fila.semana),
            unidades_vendidas: Number(fila.unidades_vendidas),
            total_vendido: Number(fila.total_vendido),
          })),
          movimientos: movimientos.data,
        },
        meta: {
          ...movimientos.meta,
          campos_no_disponibles: ['cambios_estado'],
        },
      };
    },

    async ajustarExistencias(idProducto, datos, usuario) {
      return inventarioService.ajustarExistencias({
        idProducto: Number(idProducto),
        cantidadFisica: Number(datos.cantidad_fisica),
        motivo: datos.motivo,
        idUsuario: usuario.id,
      });
    },

    async crear(datos, usuario) {
      const codigo = datos.codigo.trim();
      if (await repository.existeCodigo(codigo)) {
        throw errorCodigoDuplicado();
      }
      const categoria = await repository.obtenerCategoriaActiva(Number(datos.id_categoria));
      if (!categoria || Number(categoria.estado) !== 1) {
        throw new ErrorAplicacion('La categoría no existe o está inactiva', {
          statusCode: 422,
          code: 'CATEGORIA_NO_DISPONIBLE',
        });
      }
      const impuesto = await repository.obtenerImpuestoPorDefecto();
      if (!impuesto) {
        throw new ErrorAplicacion('No hay impuestos configurados para asignar al producto', {
          statusCode: 409,
          code: 'IMPUESTO_NO_CONFIGURADO',
        });
      }
      const costo = Number(datos.costo);
      const precioVenta = datos.precio_venta !== undefined
        ? Number(datos.precio_venta)
        : calcularPrecioVenta(costo, await repository.obtenerMargenDetal());
      if (precioVenta < costo) {
        throw errorPrecioMenorCosto();
      }
      const existenciaInicial = Number(datos.existencia_inicial);

      try {
        const idProducto = await repository.ejecutarTransaccion(async (conexion) => {
          const id = await repository.crear({
            codigo,
            referencia: datos.referencia,
            nombre: datos.nombre.trim(),
            descripcion: datos.descripcion,
            talla: datos.talla.trim(),
            color: datos.color.trim(),
            precio_compra: costo,
            precio_venta: precioVenta,
            id_categoria: Number(datos.id_categoria),
            id_impuesto: Number(impuesto.id),
            estado: datos.estado === 'inactivo' ? 0 : 1,
          }, conexion);
          const idInventario = await repository.crearInventario({
            idProducto: id,
            cantidad: existenciaInicial,
            stockMinimo: Number(datos.stock_minimo),
          }, conexion);
          if (existenciaInicial > 0 && inventarioService.registrarMovimientoInicial) {
            await inventarioService.registrarMovimientoInicial({
              idInventario,
              cantidad: existenciaInicial,
              idUsuario: usuario.id,
              conexion,
            });
          }
          if (historialRepository) {
            await historialRepository.registrar({
              tabla: 'Producto',
              idRegistro: id,
              accion: 'CREAR',
              valoresNuevos: { codigo, nombre: datos.nombre, costo, precio_venta: precioVenta },
              idUsuario: usuario.id,
            }, conexion);
          }
          return id;
        });
        const creado = await repository.obtenerPorId(idProducto);
        return creado ? crearProducto(creado) : { id_producto: idProducto };
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
          throw errorCodigoDuplicado(error);
        }
        throw error;
      }
    },

    async agregarImagenes(idProducto, datos = {}) {
      const producto = await repository.obtenerPorId(Number(idProducto));
      if (!producto) throw errorProductoNoEncontrado();
      const urls = Array.isArray(datos.imagenes) ? datos.imagenes : [];
      const existentes = await repository.contarImagenes(Number(idProducto));
      if (existentes + urls.length > MAXIMO_IMAGENES) {
        throw new ErrorAplicacion(`Un producto admite máximo ${MAXIMO_IMAGENES} imágenes`, {
          statusCode: 422,
          code: 'LIMITE_IMAGENES',
          details: { existentes, recibidas: urls.length, maximo: MAXIMO_IMAGENES },
        });
      }
      const creadas = [];
      for (const [indice, url] of urls.entries()) {
        const orden = existentes + indice + 1;
        creadas.push({
          id_imagen: await repository.agregarImagen({ idProducto: Number(idProducto), url, orden }),
          url,
          orden,
        });
      }
      return { id_producto: Number(idProducto), imagenes: creadas };
    },

    async actualizar(idProducto, datos, usuario) {
      const id = Number(idProducto);
      const actual = await repository.obtenerPorId(id);
      if (!actual) throw errorProductoNoEncontrado();
      const cambios = {};
      for (const campo of ['codigo', 'referencia', 'nombre', 'descripcion', 'talla', 'color']) {
        if (datos[campo] !== undefined) {
          cambios[campo] = typeof datos[campo] === 'string' ? datos[campo].trim() : datos[campo];
        }
      }
      if (cambios.codigo && cambios.codigo !== actual.codigo
        && await repository.existeCodigo(cambios.codigo, id)) {
        throw errorCodigoDuplicado();
      }
      if (datos.id_categoria !== undefined) {
        const categoria = await repository.obtenerCategoriaActiva(Number(datos.id_categoria));
        if (!categoria || Number(categoria.estado) !== 1) {
          throw new ErrorAplicacion('La categoría no existe o está inactiva', {
            statusCode: 422,
            code: 'CATEGORIA_NO_DISPONIBLE',
          });
        }
        cambios.id_categoria = Number(datos.id_categoria);
      }
      const costoActual = await repository.obtenerCosto(id);
      const costo = datos.costo !== undefined ? Number(datos.costo) : Number(costoActual.precio_compra);
      if (datos.costo !== undefined) cambios.precio_compra = costo;
      const precioSolicitado = datos.precio_venta ?? datos.precio_detal;
      if (precioSolicitado !== undefined) {
        cambios.precio_venta = Number(precioSolicitado);
      } else if (datos.costo !== undefined) {
        cambios.precio_venta = calcularPrecioVenta(costo, await repository.obtenerMargenDetal());
      }
      if (cambios.precio_venta !== undefined && cambios.precio_venta < costo) {
        throw errorPrecioMenorCosto();
      }

      try {
        await repository.ejecutarTransaccion(async (conexion) => {
          await repository.actualizar(id, cambios, conexion);
          if (datos.stock_minimo !== undefined) {
            await repository.actualizarStockMinimo(id, Number(datos.stock_minimo), conexion);
          }
          if (historialRepository) {
            await historialRepository.registrar({
              tabla: 'Producto',
              idRegistro: id,
              accion: 'ACTUALIZAR',
              valoresAnteriores: {
                ...Object.fromEntries(Object.keys(cambios).map((campo) => [
                  campo,
                  campo === 'precio_compra' ? Number(costoActual.precio_compra)
                    : campo === 'precio_venta' ? Number(costoActual.precio_venta)
                      : campo === 'id_categoria' ? Number(actual.id_categoria)
                        : actual[campo] ?? null,
                ])),
              },
              valoresNuevos: cambios,
              idUsuario: usuario.id,
            }, conexion);
          }
        });
      } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') throw errorCodigoDuplicado(error);
        throw error;
      }
      return crearProducto(await repository.obtenerPorId(id));
    },

    async cambiarEstado(idProducto, datos, usuario) {
      const id = Number(idProducto);
      const actual = await repository.obtenerPorId(id);
      if (!actual) throw errorProductoNoEncontrado();
      const nuevoEstado = datos.estado === 'activo' ? 1 : 0;
      if (nuevoEstado === 0 && Number(actual.stock_reservado || 0) > 0) {
        throw new ErrorAplicacion('No se puede inactivar un producto con unidades separadas en pedidos', {
          statusCode: 409,
          code: 'PRODUCTO_CON_RESERVAS',
          details: { stock_reservado: Number(actual.stock_reservado) },
        });
      }
      await repository.ejecutarTransaccion(async (conexion) => {
        await repository.actualizar(id, {
          estado: nuevoEstado,
          motivo_inactivacion: nuevoEstado === 0 ? datos.motivo : null,
        }, conexion);
        if (historialRepository) {
          await historialRepository.registrar({
            tabla: 'Producto',
            idRegistro: id,
            accion: 'CAMBIAR_ESTADO',
            valoresAnteriores: { estado: actual.estado },
            valoresNuevos: { estado: nuevoEstado, motivo: datos.motivo },
            idUsuario: usuario.id,
          }, conexion);
        }
      });
      return {
        id_producto: id,
        estado: nuevoEstado === 1 ? 'activo' : 'inactivo',
        motivo: datos.motivo,
      };
    },

    async eliminar(idProducto, usuario) {
      const id = Number(idProducto);
      const actual = await repository.obtenerPorId(id);
      if (!actual) throw errorProductoNoEncontrado();
      const dependencias = await repository.contarDependencias(id);
      const total = Object.values(dependencias).reduce((suma, valor) => suma + valor, 0);
      if (total > 0) {
        throw new ErrorAplicacion(
          'El producto tiene compras, ventas, pedidos o devoluciones; inactívelo en lugar de eliminarlo',
          { statusCode: 409, code: 'PRODUCTO_CON_MOVIMIENTOS', details: dependencias }
        );
      }
      await repository.ejecutarTransaccion(async (conexion) => {
        if (historialRepository) {
          await historialRepository.registrar({
            tabla: 'Producto',
            idRegistro: id,
            accion: 'ELIMINAR',
            valoresAnteriores: { codigo: actual.codigo, nombre: actual.nombre },
            idUsuario: usuario.id,
          }, conexion);
        }
        await repository.eliminar(id, conexion);
      });
      return { id_producto: id, eliminado: true };
    },

    async registrarAjuste(idProducto, datos, usuario) {
      return this.ajustarExistencias(idProducto, datos, usuario);
    },
  };
}

module.exports = {
  crearServicioProductos,
  calcularPrecioVenta,
  MAXIMO_IMAGENES,
  convertirEstado,
};

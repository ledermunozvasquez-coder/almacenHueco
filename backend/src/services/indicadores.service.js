const ErrorAplicacion = require('../utils/error-aplicacion');
const { generarPdfPareto } = require('../utils/reporte-indicadores');

const FORMULA_ROTACION =
  'unidades vendidas / existencia promedio estimada (existencia actual + unidades vendidas / 2)';
const TAMANO_MAXIMO_PDF = 10 * 1024 * 1024;

function errorFormato(mensaje, codigo) {
  return new ErrorAplicacion(mensaje, { statusCode: 422, code: codigo });
}

function sumarMeses(fecha, cantidad) {
  const resultado = new Date(Date.UTC(
    fecha.getUTCFullYear(),
    fecha.getUTCMonth() + cantidad,
    1
  ));
  return resultado;
}

function formatoFecha(fecha) {
  return fecha.toISOString().slice(0, 10);
}

function rangoMes(mes) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes || '')) {
    throw errorFormato('El mes debe tener formato YYYY-MM', 'MES_INDICADOR_INVALIDO');
  }
  const inicio = new Date(`${mes}-01T00:00:00.000Z`);
  const siguiente = sumarMeses(inicio, 1);
  return {
    desde: `${mes}-01 00:00:00`,
    hasta: `${formatoFecha(siguiente)} 00:00:00`,
  };
}

function rangoPeriodo(periodo) {
  let inicio;
  let siguiente;
  let tipo;

  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(periodo)) {
    inicio = new Date(`${periodo}-01T00:00:00.000Z`);
    siguiente = sumarMeses(inicio, 1);
    tipo = 'mes';
  } else if (/^\d{4}-Q[1-4]$/.test(periodo)) {
    const [anio, trimestre] = periodo.split('-Q');
    const mesInicio = (Number(trimestre) - 1) * 3;
    inicio = new Date(Date.UTC(Number(anio), mesInicio, 1));
    siguiente = sumarMeses(inicio, 3);
    tipo = 'trimestre';
  } else if (/^\d{4}-W(0[1-9]|[1-4]\d|5[0-3])$/.test(periodo)) {
    const [anio, semana] = periodo.split('-W').map(Number);
    const cuatroEnero = new Date(Date.UTC(anio, 0, 4));
    const diaSemana = (cuatroEnero.getUTCDay() + 6) % 7;
    inicio = new Date(Date.UTC(
      anio,
      0,
      4 - diaSemana + (semana - 1) * 7
    ));
    siguiente = new Date(inicio.getTime() + 7 * 86400000);
    const jueves = new Date(inicio.getTime() + 3 * 86400000);
    if (jueves.getUTCFullYear() !== anio) {
      throw errorFormato(`La semana ${periodo} no existe`, 'PERIODO_INVALIDO');
    }
    tipo = 'semana';
  } else if (/^\d{4}$/.test(periodo)) {
    const anio = Number(periodo);
    inicio = new Date(Date.UTC(anio, 0, 1));
    siguiente = new Date(Date.UTC(anio + 1, 0, 1));
    tipo = 'año';
  } else {
    throw errorFormato(
      'Cada periodo debe ser YYYY-MM, YYYY-Www, YYYY-Qn o YYYY',
      'PERIODO_INVALIDO'
    );
  }
  return {
    periodo,
    tipo,
    desde: `${formatoFecha(inicio)} 00:00:00`,
    hasta: `${formatoFecha(siguiente)} 00:00:00`,
  };
}

function validarFechaRango(desde, hasta) {
  if (!desde || !hasta || new Date(hasta) < new Date(desde)) {
    throw errorFormato('El rango de fechas no es válido', 'RANGO_FECHAS_INVALIDO');
  }
  return {
    desde: `${desde} 00:00:00`,
    hasta: `${formatoFecha(
      new Date(new Date(`${hasta}T00:00:00.000Z`).getTime() + 86400000)
    )} 00:00:00`,
  };
}

function validarPdf(contenido) {
  if (!Buffer.isBuffer(contenido)) {
    throw new ErrorAplicacion('El generador produjo un PDF inválido', {
      statusCode: 500,
      code: 'PDF_INDICADORES_INVALIDO',
    });
  }
  if (contenido.length > TAMANO_MAXIMO_PDF) {
    throw new ErrorAplicacion('El PDF supera el tamaño máximo de 10 MB', {
      statusCode: 413,
      code: 'PDF_INDICADORES_SUPERA_LIMITE',
    });
  }
  return contenido;
}

function crearServicioIndicadores(repository, generadores = {}) {
  const pdfPareto = generadores.generarPdfPareto || generarPdfPareto;

  return {
    async ventasComparativo(filtros = {}) {
      const periodos = String(filtros.periodos || '')
        .split(',')
        .map((periodo) => periodo.trim())
        .filter(Boolean);
      if (periodos.length < 2 || new Set(periodos).size !== periodos.length) {
        throw errorFormato(
          'Debe indicar al menos dos periodos diferentes',
          'PERIODOS_INVALIDOS'
        );
      }
      const datos = [];
      for (const periodo of periodos) {
        const rango = rangoPeriodo(periodo);
        const resultado = await repository.consultarPeriodo({ ...rango, vendedor: filtros.vendedor });
        const semanas = resultado.semanas.map((fila) => ({
          semana: Number(fila.semana),
          inicio: fila.inicio_semana,
          total_ventas: Number(fila.total_ventas),
        }));
        const anterior = datos.at(-1);
        let variacion = null;
        if (anterior) {
          variacion = anterior.total_ventas === 0
            ? 'N/A'
            : Number((
              ((resultado.total_ventas - anterior.total_ventas)
                / anterior.total_ventas) * 100
            ).toFixed(2));
        }
        datos.push({
          periodo,
          tipo: rango.tipo,
          desde: rango.desde,
          hasta_exclusivo: rango.hasta,
          total_ventas: Number(resultado.total_ventas),
          variacion_porcentual: variacion,
          detalle_semanal: semanas,
        });
      }
      return {
        data: datos,
        meta: {
          total_origen: 'Ventas.valor_total',
          estados_excluidos: ['ANULADA'],
          vendedor: filtros.vendedor ? Number(filtros.vendedor) : null,
        },
      };
    },

    async paretoProductos(filtros = {}) {
      const rango = validarFechaRango(filtros.desde, filtros.hasta);
      const filas = await repository.listarVentasProducto({ ...rango, vendedor: filtros.vendedor });
      const productosBase = filas.map((fila) => ({
        id_producto: Number(fila.id_producto),
        producto: fila.producto,
        unidades_vendidas: Number(fila.unidades_vendidas),
        valor_vendido: Number(fila.valor_vendido),
        existencia_actual: Number(fila.existencia_actual || 0),
      }));
      const totalVendido = productosBase.reduce(
        (total, producto) => total + producto.valor_vendido,
        0
      );
      let acumulado = 0;
      const productos = totalVendido === 0 ? [] : productosBase.map((producto) => {
        acumulado += producto.valor_vendido;
        return {
          ...producto,
          porcentaje: Number((producto.valor_vendido / totalVendido * 100).toFixed(2)),
          porcentaje_acumulado: Number((acumulado / totalVendido * 100).toFixed(2)),
          rotacion: Number((
            producto.unidades_vendidas
            / (producto.existencia_actual + producto.unidades_vendidas / 2 || 1)
          ).toFixed(2)),
        };
      }).filter((producto, indice, lista) => (
        indice === 0 || lista[indice - 1].porcentaje_acumulado < 80
      ));

      if (filtros.formato === 'pdf') {
        const contenido = validarPdf(await pdfPareto({
          desde: filtros.desde,
          hasta: filtros.hasta,
          productos,
          totalVendido,
        }));
        return {
          archivo: {
            nombre: `pareto-productos-${filtros.desde}-${filtros.hasta}.pdf`,
            contenido,
          },
        };
      }
      return {
        data: productos,
        meta: {
          desde: filtros.desde,
          hasta: filtros.hasta,
          total_vendido: totalVendido,
          umbral_pareto: 80,
          rotacion_formula: FORMULA_ROTACION,
        },
      };
    },

    async ventasCategoria(filtros = {}) {
      const rango = validarFechaRango(filtros.desde, filtros.hasta);
      const filas = await repository.listarVentasPorCategoria(rango);
      return {
        data: filas.map((fila) => ({
          id_categoria: Number(fila.id_categoria),
          categoria: fila.categoria,
          unidades_vendidas: Number(fila.unidades_vendidas),
          valor_vendido: Number(fila.valor_vendido),
        })),
        meta: {
          desde: filtros.desde,
          hasta: filtros.hasta,
          estados_excluidos: ['ANULADA'],
        },
      };
    },

    async comprasGanancias({ mes } = {}) {
      const rangoActual = rangoMes(mes);
      const inicio = new Date(`${mes}-01T00:00:00.000Z`);
      const periodos = [];
      for (let desplazamiento = -3; desplazamiento <= 0; desplazamiento += 1) {
        const fechaInicio = sumarMeses(inicio, desplazamiento);
        const fechaFin = sumarMeses(fechaInicio, 1);
        const periodo = fechaInicio.toISOString().slice(0, 7);
        const resultado = await repository.consultarTotalesMes({
          desde: `${formatoFecha(fechaInicio)} 00:00:00`,
          hasta: `${formatoFecha(fechaFin)} 00:00:00`,
        });
        periodos.push({
          mes: periodo,
          compras: Number(resultado.total_compras),
          ventas: Number(resultado.total_ventas),
          ganancia_bruta: Number((
            Number(resultado.total_ventas) - Number(resultado.total_costo || 0)
          ).toFixed(2)),
        });
      }
      const existencias = await repository.listarExistenciasPorCategoria();
      return {
        data: {
          mes_consultado: mes,
          compras_mes: periodos[3].compras,
          comparativo_mensual: periodos,
          categorias_por_existencias: existencias.map((fila) => ({
            id_categoria: Number(fila.id_categoria),
            categoria: fila.categoria,
            unidades_en_existencia: Number(fila.unidades_en_existencia),
          })),
        },
        meta: {
          ganancia_bruta_formula: 'ventas - costo de lo vendido (Detalle_Venta.costo_unitario)',
          compras_estado_disponible: true,
          compras_excluidas: ['anulada'],
          periodo_inicio: rangoActual.desde,
        },
      };
    },
  };
}

module.exports = {
  crearServicioIndicadores,
  rangoPeriodo,
  rangoMes,
};

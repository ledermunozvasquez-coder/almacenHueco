import { montarPanel } from '../../templates/panel/panel.js';
import { crearTablaDatos } from '../../organisms/tabla-datos/tabla-datos.js';
import { establecerIndicador } from '../../molecules/tarjeta-indicador/tarjeta-indicador.js';
import { leerFormulario } from '../../utils/formulario.js';
import { formatearMoneda, formatearNumero } from '../../utils/formato.js';
import * as servicio from '../../services/indicadores.service.js';

const panel = await montarPanel({ roles: ['Administrador'] });
if (panel) {
  const { usuario, contenido } = panel;
  const seccion = (nombre) => contenido.querySelector(`[data-seccion="${nombre}"]`);

  /** Conecta el formulario de una sección con su tabla; la consulta se hace al enviar. */
  function conectar(nombre, { plantilla, consultar, idDe, alRellenar, alResultado }) {
    const raiz = seccion(nombre);
    const formulario = raiz.querySelector('form');
    let filtros = null;
    const tabla = crearTablaDatos({
      raiz: raiz.querySelector('[data-tabla]'),
      plantilla,
      paginada: false,
      usuario,
      idDe,
      alRellenar,
      cargar: async () => {
        const respuesta = await consultar(filtros);
        alResultado?.(respuesta);
        return respuesta;
      },
    });
    formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      if (!formulario.checkValidity()) {
        formulario.reportValidity();
        return;
      }
      filtros = leerFormulario(formulario);
      tabla.recargar();
    });
    return { formulario, tabla, enviar: () => formulario.requestSubmit() };
  }

  // Compras y ventas del mes (KPI + comparativo de 4 meses)
  conectar('ganancias', {
    plantilla: 'plantilla-ganancias',
    idDe: (fila) => fila.mes,
    consultar: async ({ mes }) => {
      const { data, meta } = await servicio.comprasGanancias(mes);
      return { data: data.comparativo_mensual, meta, resumen: data };
    },
    alResultado: ({ data, resumen }) => {
      const actual = data.at(-1);
      const anterior = data.at(-2);
      const direccion = (a, b) => (b === undefined || a === b ? 'neutral' : a > b ? 'up' : 'down');
      establecerIndicador(seccion('ganancias').querySelector('[data-kpi="compras"]'), {
        valor: formatearMoneda(resumen.compras_mes),
        tendencia: anterior ? `Mes anterior: ${formatearMoneda(anterior.compras)}` : '',
        direccion: direccion(actual?.compras, anterior?.compras),
      });
      establecerIndicador(seccion('ganancias').querySelector('[data-kpi="ventas"]'), {
        valor: formatearMoneda(actual?.ventas),
        tendencia: anterior ? `Mes anterior: ${formatearMoneda(anterior.ventas)}` : '',
        direccion: direccion(actual?.ventas, anterior?.ventas),
      });
      establecerIndicador(seccion('ganancias').querySelector('[data-kpi="ganancia"]'), {
        valor: formatearMoneda(actual?.ganancia_bruta),
        tendencia: anterior ? `Mes anterior: ${formatearMoneda(anterior.ganancia_bruta)}` : '',
        direccion: direccion(actual?.ganancia_bruta, anterior?.ganancia_bruta),
      });
      const mayor = [...resumen.categorias_por_existencias].sort((a, b) => b.unidades_en_existencia - a.unidades_en_existencia)[0];
      establecerIndicador(seccion('ganancias').querySelector('[data-kpi="categoria"]'), {
        valor: mayor?.categoria || '—',
        tendencia: mayor ? `${formatearNumero(mayor.unidades_en_existencia)} unidades` : 'Sin existencias',
      });
    },
  });

  // Comparativo por periodos: la barra muestra cada total frente al mayor
  let maximoComparativo = 0;
  conectar('comparativo', {
    plantilla: 'plantilla-comparativo',
    idDe: (fila) => fila.periodo,
    consultar: async (filtros) => {
      const respuesta = await servicio.ventasComparativo(filtros);
      maximoComparativo = Math.max(0, ...respuesta.data.map((fila) => fila.total_ventas));
      return respuesta;
    },
    alRellenar: (fila, periodo) => {
      const barra = fila.querySelector('[data-barra]');
      barra.value = maximoComparativo ? (periodo.total_ventas / maximoComparativo) * 100 : 0;
      barra.setAttribute('aria-label', `${Math.round(barra.value)} % del periodo con más ventas`);
    },
  });

  conectar('pareto', {
    plantilla: 'plantilla-pareto',
    idDe: (fila) => fila.id_producto,
    consultar: servicio.paretoProductos,
    alRellenar: (fila, producto) => {
      const barra = fila.querySelector('[data-barra]');
      barra.value = producto.porcentaje_acumulado;
      barra.setAttribute('aria-label', `${producto.porcentaje_acumulado} % acumulado`);
    },
  });

  let totalCategorias = 0;
  conectar('categoria', {
    plantilla: 'plantilla-categoria',
    idDe: (fila) => fila.id_categoria,
    consultar: async (filtros) => {
      const respuesta = await servicio.ventasPorCategoria(filtros);
      totalCategorias = respuesta.data.reduce((suma, fila) => suma + fila.valor_vendido, 0);
      return respuesta;
    },
    alRellenar: (fila, categoria) => {
      const barra = fila.querySelector('[data-barra]');
      barra.value = totalCategorias ? (categoria.valor_vendido / totalCategorias) * 100 : 0;
      barra.setAttribute('aria-label', `${Math.round(barra.value)} % de las ventas`);
    },
  });

  // Valores iniciales: mes actual y últimos 30 días; las secciones se consultan al cargar.
  const hoy = new Date();
  const iso = (fecha) => fecha.toISOString().slice(0, 10);
  const hace30 = new Date(hoy.getTime() - 30 * 24 * 3600 * 1000);
  const mesActual = iso(hoy).slice(0, 7);
  const mesAnterior = iso(new Date(hoy.getFullYear(), hoy.getMonth() - 1, 15)).slice(0, 7);
  seccion('ganancias').querySelector('[name="mes"]').value = mesActual;
  seccion('comparativo').querySelector('[name="periodos"]').value = `${mesAnterior},${mesActual}`;
  ['pareto', 'categoria'].forEach((nombre) => {
    seccion(nombre).querySelector('[name="desde"]').value = iso(hace30);
    seccion(nombre).querySelector('[name="hasta"]').value = iso(hoy);
  });
  contenido.querySelectorAll('[data-seccion] form').forEach((formulario) => formulario.requestSubmit());
}

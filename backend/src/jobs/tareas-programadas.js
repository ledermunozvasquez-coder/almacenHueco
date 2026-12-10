const pedidosRepository = require('../repositories/pedidos.repository');
const creditosRepository = require('../repositories/creditos-abonos.repository');
const { crearServicioPedidos } = require('../services/pedidos.service');

const INTERVALO_MS = 5 * 60 * 1000;
const MOTIVO_VENCIDO = 'Vencido sin pago';

// HU-77: anula los pedidos confirmados sin crédito y con saldo tras 24 horas.
async function anularPedidosVencidos({ repository, servicio, registro = console }) {
  const anulados = [];
  for (const { id_pedido: id } of await repository.listarVencidosSinPago()) {
    try {
      await servicio.anular(id, { motivo: MOTIVO_VENCIDO, confirmar: true });
      anulados.push(Number(id));
    } catch (error) {
      registro.error(`No se pudo anular el pedido vencido ${id}: ${error.message}`);
    }
  }
  return anulados;
}

async function ejecutarTareas(dependencias = {}) {
  const repository = dependencias.pedidosRepository || pedidosRepository;
  const servicio = dependencias.pedidosService || crearServicioPedidos(repository);
  const creditos = dependencias.creditosRepository || creditosRepository;
  const registro = dependencias.registro || console;

  const pedidosAnulados = await anularPedidosVencidos({ repository, servicio, registro });
  // HU-94: un crédito con saldo cuyo día de pago pasó sin abonos queda vencido.
  const creditosVencidos = await creditos.marcarCreditosVencidos();
  return { pedidosAnulados, creditosVencidos };
}

function iniciarTareasProgramadas(dependencias = {}) {
  const registro = dependencias.registro || console;
  let enCurso = false;
  const ejecutar = async () => {
    if (enCurso) return;
    enCurso = true;
    try {
      const { pedidosAnulados, creditosVencidos } = await ejecutarTareas(dependencias);
      if (pedidosAnulados.length || creditosVencidos) {
        registro.info(
          `Tareas programadas: ${pedidosAnulados.length} pedido(s) anulado(s), `
          + `${creditosVencidos} crédito(s) vencido(s)`
        );
      }
    } catch (error) {
      registro.error(`Error en las tareas programadas: ${error.message}`);
    } finally {
      enCurso = false;
    }
  };
  ejecutar();
  const temporizador = setInterval(ejecutar, INTERVALO_MS);
  temporizador.unref();
  return () => clearInterval(temporizador);
}

module.exports = {
  anularPedidosVencidos,
  ejecutarTareas,
  iniciarTareasProgramadas,
};

/**
 * Registro de historial de cambios (RNF-SEG-07).
 * Registra quién, cuándo, qué acción y valores anterior/nuevo para auditoría.
 *
 * PENDIENTE DE MIGRACIÓN: la tabla HistorialCambios no está definida físicamente
 * en el SQL oficial ni en CAMBIOS.md. Se documenta como propuesta en
 * backend/database/CAMBIOS.md (sección 001/004/005). Mientras no exista, cada
 * llamada falla con error de base de datos (500) y queda anotada en los plan.md
 * de las specs afectadas.
 *
 * Esquema propuesto:
 *   CREATE TABLE HistorialCambios (
 *     id_historial INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 *     tabla VARCHAR(60) NOT NULL,
 *     id_registro INT NOT NULL,
 *     accion VARCHAR(40) NOT NULL,
 *     valores_anterior JSON NULL,
 *     valores_nuevo JSON NULL,
 *     id_usuario INT NULL,
 *     fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 *     CONSTRAINT fk_historial_usuario FOREIGN KEY (id_usuario) REFERENCES Usuario(id)
 *   );
 */

const { pool } = require('../config/db');

async function registrarHistorial(connectionOrPool, datos) {
  const { tabla, id_registro, accion, valores_anterior, valores_nuevo, id_usuario } = datos;
  const ejecutor = connectionOrPool || pool;
  const [resultado] = await ejecutor.query(
    `INSERT INTO HistorialCambios (tabla, id_registro, accion, valores_anterior, valores_nuevo, id_usuario, fecha)
     VALUES (?, ?, ?, ?, ?, ?, NOW())`,
    [tabla, id_registro, accion,
     valores_anterior ? JSON.stringify(valores_anterior) : null,
     valores_nuevo ? JSON.stringify(valores_nuevo) : null,
     id_usuario || null]
  );
  return resultado.insertId;
}

module.exports = { registrarHistorial };

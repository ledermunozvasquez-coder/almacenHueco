-- Migración propuesta para Spec 003 (HU-24/HU-25).
-- Estado: NO APLICADA. La recuperación sigue bloqueada hasta aprobar el
-- transporte de correo (TBD-02) y completar implementación y pruebas.
--
-- Trazabilidad:
-- - id_token, id_usuario, token_hash, expira_en y usado: entidad
--   TokenRecuperacion de Spec 003; FR-004/FR-005.
-- - El plazo de 30 minutos y el uso único se aplican en la lógica de servicio,
--   no se sustituyen por una regla SQL.
--
-- Decisión propuesta pendiente de aprobación:
-- - ON DELETE CASCADE permite limpiar los tokens cuando se elimine una cuenta.
-- - Se permiten varios tokens por usuario; la Spec no define invalidación de
--   enlaces anteriores al emitir uno nuevo.

CREATE TABLE TokenRecuperacion (
    id_token INT NOT NULL AUTO_INCREMENT,
    id_usuario INT NOT NULL,
    token_hash VARCHAR(255) NOT NULL,
    expira_en DATETIME NOT NULL,
    usado BOOLEAN NOT NULL DEFAULT FALSE,
    PRIMARY KEY (id_token),
    KEY idx_token_recuperacion_hash (token_hash),
    KEY idx_token_recuperacion_usuario_vigencia (id_usuario, usado, expira_en),
    CONSTRAINT fk_token_recuperacion_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES Usuario(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Tokens de recuperación de un solo uso (Spec 003)';

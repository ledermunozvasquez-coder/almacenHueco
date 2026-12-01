-- Migración propuesta para Spec 001 (HU-01 a HU-11).
-- Estado: NO APLICADA. Requiere aprobación y respaldo antes de ejecutarse.
-- No ejecutar schema.sql: contiene DROP DATABASE.
--
-- Trazabilidad:
-- - ROL.descripcion/estado/id_usuario_creador: FR-001, FR-003, FR-006,
--   FR-008, FR-009 y FR-010.
-- - Permisos.descripcion/estado: FR-013 a FR-016.
-- - Permisos.nombre VARCHAR(60): ampliar el campo físico de 45 caracteres
--   para admitir el límite del modelo lógico de Spec 001.
-- - HistorialCambios: FR-005, FR-015, RNF-SEG-07 y Constitution IV.
-- - DATETIME en las fechas de rol/permiso: guardar precisión de última
--   modificación; el contenido DATE existente se conserva a medianoche.
--
-- Decisiones propuestas, pendientes de aprobación:
-- - Los roles y permisos existentes se consideran activos al incorporar el
--   estado, preservando la disponibilidad actual.
-- - HistorialCambios usa JSON para los valores anterior/nuevo y no mantiene
--   una FK polimórfica hacia las entidades auditadas.
-- - id_usuario_creador admite NULL para los roles históricos, cuyo creador
--   no puede recuperarse desde el esquema vigente.

ALTER TABLE ROL
    MODIFY COLUMN fecha_creacion DATETIME NOT NULL,
    MODIFY COLUMN fecha_actualizacion DATETIME NULL,
    ADD COLUMN descripcion VARCHAR(150) NULL AFTER nombre,
    ADD COLUMN estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo'
        AFTER descripcion,
    ADD COLUMN id_usuario_creador INT NULL AFTER estado,
    ADD CONSTRAINT fk_rol_creador
        FOREIGN KEY (id_usuario_creador)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

ALTER TABLE Permisos
    MODIFY COLUMN nombre VARCHAR(60) NOT NULL,
    MODIFY COLUMN fecha_creacion DATETIME NOT NULL,
    MODIFY COLUMN fecha_actualizacion DATETIME NULL,
    ADD COLUMN descripcion VARCHAR(150) NULL AFTER nombre,
    ADD COLUMN estado ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo'
        AFTER descripcion;

CREATE TABLE HistorialCambios (
    id BIGINT NOT NULL AUTO_INCREMENT,
    tabla VARCHAR(64) NOT NULL,
    id_registro INT NOT NULL,
    accion VARCHAR(60) NOT NULL,
    valores_anteriores JSON NULL,
    valores_nuevos JSON NULL,
    Usuario_id INT NOT NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_historial_registro (tabla, id_registro, fecha),
    KEY idx_historial_usuario (Usuario_id, fecha),
    CONSTRAINT fk_historial_usuario
        FOREIGN KEY (Usuario_id)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Auditoría transversal requerida por RNF-SEG-07';

-- ============================================================================
-- Migración 013: Estado en tablas auxiliares
-- Habilita PATCH /tipo-clientes/:id/estado, /impuestos/:id/estado y
-- /devoluciones/:id/estado, que consultaban columnas inexistentes.
-- Las columnas tienen DEFAULT, así que los registros existentes quedan activos.
-- ============================================================================

ALTER TABLE Tipo_Cliente
    ADD COLUMN estado TINYINT NOT NULL DEFAULT 1 COMMENT '1=Activo, 0=Inactivo';

ALTER TABLE Impuestos
    ADD COLUMN estado TINYINT NOT NULL DEFAULT 1 COMMENT '1=Activo, 0=Inactivo';

ALTER TABLE Devoluciones
    ADD COLUMN estado TINYINT NOT NULL DEFAULT 1 COMMENT '1=Activo, 0=Inactivo';

-- Reversa (solo con autorización y respaldo):
-- ALTER TABLE Tipo_Cliente DROP COLUMN estado;
-- ALTER TABLE Impuestos DROP COLUMN estado;
-- ALTER TABLE Devoluciones DROP COLUMN estado;

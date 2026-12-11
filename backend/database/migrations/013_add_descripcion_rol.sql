-- ============================================================================
-- Migración 013: descripción de los roles
-- Referencias: Spec 001 (FR-001, HU-01 crear rol, HU-02 editar, HU-03 ver)
-- La API ya exigía la descripción, pero la tabla no tenía dónde guardarla.
-- La columna es NULLABLE para preservar los roles existentes.
-- ============================================================================

ALTER TABLE ROL
    ADD COLUMN descripcion VARCHAR(150) NULL AFTER nombre;

-- Reversa (manual):
-- ALTER TABLE ROL DROP COLUMN descripcion;

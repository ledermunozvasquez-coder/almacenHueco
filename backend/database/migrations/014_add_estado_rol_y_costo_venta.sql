-- ============================================================================
-- Migración 014: estado y descripción de roles/permisos, costo histórico de venta
-- Referencias: Spec 001 (HU-01, HU-05, HU-06, HU-09), Spec 012 (HU-105, HU-107)
-- ============================================================================

ALTER TABLE ROL
    ADD COLUMN descripcion VARCHAR(150) NULL,
    ADD COLUMN estado ENUM('activo','inactivo') NOT NULL DEFAULT 'activo',
    ADD COLUMN id_usuario_creador INT NULL,
    ADD CONSTRAINT fk_rol_usuario_creador
        FOREIGN KEY (id_usuario_creador)
        REFERENCES Usuario(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE;

ALTER TABLE Permisos
    ADD COLUMN descripcion VARCHAR(150) NULL,
    ADD COLUMN estado ENUM('activo','inactivo') NOT NULL DEFAULT 'activo';

UPDATE ROL SET descripcion = CONCAT('Rol base: ', nombre) WHERE descripcion IS NULL;
UPDATE Permisos SET descripcion = CONCAT('Permite ', LOWER(nombre)) WHERE descripcion IS NULL;

ALTER TABLE Detalle_Venta
    ADD COLUMN costo_unitario DECIMAL(10,2) NULL COMMENT 'Costo del producto al momento de la venta';

-- Las ventas anteriores no guardaron su costo: se aproxima con el precio de compra actual.
UPDATE Detalle_Venta dv
INNER JOIN Producto p ON p.id = dv.Producto_id
SET dv.costo_unitario = p.precio_compra
WHERE dv.costo_unitario IS NULL;

-- Reversa (solo con autorización y respaldo):
-- ALTER TABLE Detalle_Venta DROP COLUMN costo_unitario;
-- ALTER TABLE Permisos DROP COLUMN descripcion, DROP COLUMN estado;
-- ALTER TABLE ROL DROP FOREIGN KEY fk_rol_usuario_creador;
-- ALTER TABLE ROL DROP COLUMN descripcion, DROP COLUMN estado, DROP COLUMN id_usuario_creador;

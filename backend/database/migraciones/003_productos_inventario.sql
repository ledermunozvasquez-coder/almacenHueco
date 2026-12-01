-- Migración propuesta para Spec 005 y dependencias de Specs 009/011.
-- Estado: NO APLICADA. Requiere aprobación, respaldo y plan de backfill.
--
-- Trazabilidad (CAMBIOS.md §3.1):
-- codigo/referencia/descripcion/talla/color: RF-PRD-01, HU-34.
-- costo_promedio/precio_mayorista/precio_detal: RF-PRD-02, HU-34, RN-06.
-- stock_reservado: RF-PED-02, HU-67, RN-14.
-- motivo_inactivacion: RF-PRD-08, HU-36.
--
-- Los campos se agregan NULL para no inventar valores históricos. Antes de
-- habilitar productos y pedidos, definir el backfill de precios/SKU y calcular
-- las reservas existentes a partir de pedidos abiertos y sus detalles.
-- No se cambia Inventario.cantidad: continúa siendo el stock físico.

ALTER TABLE Producto
    ADD COLUMN codigo VARCHAR(20) NULL,
    ADD COLUMN referencia VARCHAR(40) NULL,
    ADD COLUMN descripcion VARCHAR(300) NULL,
    ADD COLUMN talla VARCHAR(10) NULL,
    ADD COLUMN color VARCHAR(30) NULL,
    ADD COLUMN costo_promedio DECIMAL(12,2) NULL,
    ADD COLUMN precio_mayorista DECIMAL(12,2) NULL,
    ADD COLUMN precio_detal DECIMAL(12,2) NULL,
    ADD COLUMN stock_reservado INT NULL,
    ADD COLUMN motivo_inactivacion VARCHAR(150) NULL,
    ADD UNIQUE KEY uk_producto_codigo (codigo);

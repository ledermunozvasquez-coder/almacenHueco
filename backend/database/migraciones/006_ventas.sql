-- Migración propuesta para Spec 011 (HU-95 a HU-104).
-- Estado: NO APLICADA. Requiere aprobación y plan de backfill.
--
-- Trazabilidad: CAMBIOS.md §3.4-§3.5 y §9:
-- RF-VEN-01/11/12; HU-95/102/103; RNF-SEG-02.
--
-- Los importes y responsables quedan NULL en ventas históricas. La migración
-- solo agrega persistencia: no define ni calcula IVA (TBD-03/TBD-04), no crea
-- comprobantes tributarios y no especifica anulaciones.

ALTER TABLE Ventas
    ADD COLUMN subtotal DECIMAL(14,2) NULL,
    ADD COLUMN iva DECIMAL(14,2) NULL,
    ADD COLUMN id_vendedor INT NULL,
    ADD COLUMN id_pedido INT NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL,
    ADD CONSTRAINT fk_venta_vendedor
        FOREIGN KEY (id_vendedor)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    ADD CONSTRAINT fk_venta_pedido
        FOREIGN KEY (id_pedido)
        REFERENCES Pedidos(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

ALTER TABLE Detalle_Venta
    ADD COLUMN costo_unitario DECIMAL(12,2) NULL;

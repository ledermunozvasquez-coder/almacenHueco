-- Migración propuesta para Spec 009 (HU-67 a HU-79).
-- Estado: NO APLICADA. Requiere aprobación y plan de backfill.
--
-- Trazabilidad: CAMBIOS.md §3.2-§3.3 y §9:
-- FR-PED-01/02/06/11/12/13/17/18/24; HU-67/69/70/71/74/75/78.
-- Credito_id soporta RN-17 y la conciliación definida por Spec 010.
--
-- Precondición para la clave única:
-- SELECT Pedidos_id, Producto_id, COUNT(*) AS repeticiones
-- FROM Detalle_pedido
-- GROUP BY Pedidos_id, Producto_id
-- HAVING COUNT(*) > 1;
-- Resolver duplicados con aprobación antes de ejecutar el ALTER correspondiente.
--
-- Los importes y campos de envío quedan NULL para registros históricos hasta
-- acordar el backfill. No se calcula IVA aquí: TBD-03/TBD-04 siguen pendientes.
-- El valor del flete tampoco se agrega: falta una columna/tipo aprobado y
-- FR-026 no define quién lo paga.

ALTER TABLE Pedidos
    ADD COLUMN metodo_pago ENUM('efectivo', 'transferencia', 'credito') NULL,
    ADD COLUMN fecha_confirmacion DATETIME NULL,
    ADD COLUMN subtotal DECIMAL(14,2) NULL,
    ADD COLUMN iva DECIMAL(14,2) NULL,
    ADD COLUMN total DECIMAL(14,2) NULL,
    ADD COLUMN total_abonado DECIMAL(14,2) NULL,
    ADD COLUMN saldo DECIMAL(14,2) NULL,
    ADD COLUMN requiere_envio BOOLEAN NULL,
    ADD COLUMN transportadora VARCHAR(60) NULL,
    ADD COLUMN numero_guia VARCHAR(40) NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL,
    ADD COLUMN Credito_id INT NULL,
    ADD CONSTRAINT fk_pedido_credito
        FOREIGN KEY (Credito_id)
        REFERENCES Credito(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

ALTER TABLE Detalle_pedido
    ADD CONSTRAINT uk_detalle_pedido_producto
        UNIQUE (Pedidos_id, Producto_id);

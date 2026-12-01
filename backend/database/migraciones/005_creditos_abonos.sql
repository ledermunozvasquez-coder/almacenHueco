-- Migración propuesta para Spec 010 (HU-80 a HU-94) y relaciones con Spec 009.
-- Estado: NO APLICADA. Requiere aprobación y plan de backfill.
--
-- Trazabilidad: CAMBIOS.md §3.6-§3.7 y §9:
-- RF-CRE-01/08/10/13/14; HU-80/85/87/88; RN-18/RN-20.
--
-- Las columnas se agregan NULL para conservar filas históricas sin inventar
-- código, fechas, responsable, cliente o asociación a pedido. Los registros
-- nuevos deberán cumplir los campos obligatorios de la Spec en la aplicación.
-- tasa_interes_mora solo almacena un valor; su regla queda pendiente TBD-07.
-- El destino de abonos al anular pedidos requiere decisión de negocio y no se
-- implementa en esta migración.

ALTER TABLE Credito
    ADD COLUMN codigo VARCHAR(15) NULL,
    ADD COLUMN dia_pago TINYINT NULL,
    ADD COLUMN fecha_inicio DATE NULL,
    ADD COLUMN condiciones VARCHAR(500) NULL,
    ADD COLUMN tasa_interes_mora DECIMAL(5,2) NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL,
    ADD COLUMN id_otorgado_por INT NULL,
    ADD UNIQUE KEY uk_credito_codigo (codigo),
    ADD CONSTRAINT fk_credito_otorgado_por
        FOREIGN KEY (id_otorgado_por)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

ALTER TABLE Abonos
    ADD COLUMN codigo VARCHAR(20) NULL,
    ADD COLUMN id_pedido INT NULL,
    ADD COLUMN id_cliente INT NULL,
    ADD COLUMN soporte_url VARCHAR(255) NULL,
    ADD COLUMN estado ENUM('pendiente', 'pagado', 'anulado') NULL,
    ADD COLUMN registrado_por ENUM('bodega', 'cliente') NULL,
    ADD COLUMN nota_credito VARCHAR(100) NULL,
    ADD UNIQUE KEY uk_abono_codigo (codigo),
    ADD CONSTRAINT fk_abono_pedido
        FOREIGN KEY (id_pedido)
        REFERENCES Pedidos(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    ADD CONSTRAINT fk_abono_cliente
        FOREIGN KEY (id_cliente)
        REFERENCES Clientes(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

-- ============================================================================
-- Migración 012: Completar el esquema para habilitar operaciones bloqueadas (501)
-- Referencias: Spec 003 (registro y recuperación), Spec 004 (jerarquía e historial
--              de categorías), Spec 005 (productos), Spec 006 (proveedores),
--              Spec 007 (compras), Spec 008 (clientes)
-- Precondición: migraciones 003, 010 y 011 aplicadas.
-- Todas las columnas nuevas son NULLABLE o tienen DEFAULT para preservar
-- los registros existentes.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Spec 004: jerarquía de categorías (el historial usa HistorialCambios, 003)
-- ---------------------------------------------------------------------------
ALTER TABLE Categoria
    ADD COLUMN Categoria_padre_id INT NULL COMMENT 'Categoría padre (jerarquía de un nivel)',
    ADD CONSTRAINT fk_categoria_padre
        FOREIGN KEY (Categoria_padre_id)
        REFERENCES Categoria(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Spec 005: atributos de producto e imágenes
-- ---------------------------------------------------------------------------
ALTER TABLE Producto
    ADD COLUMN codigo VARCHAR(20) NULL,
    ADD COLUMN referencia VARCHAR(40) NULL,
    ADD COLUMN descripcion VARCHAR(300) NULL,
    ADD COLUMN talla VARCHAR(10) NULL,
    ADD COLUMN color VARCHAR(30) NULL,
    ADD COLUMN motivo_inactivacion VARCHAR(150) NULL,
    ADD UNIQUE KEY uk_producto_codigo (codigo);

CREATE TABLE IF NOT EXISTS ImagenProducto (
    id INT NOT NULL AUTO_INCREMENT,
    Producto_id INT NOT NULL,
    url VARCHAR(255) NOT NULL,
    orden TINYINT NOT NULL DEFAULT 1,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_imagen_producto
        FOREIGN KEY (Producto_id)
        REFERENCES Producto(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Spec 005: Imágenes del producto (máximo 5)';

-- ---------------------------------------------------------------------------
-- Spec 006: datos completos y estado de proveedores
-- ---------------------------------------------------------------------------
ALTER TABLE Proveedores
    ADD COLUMN razon_social VARCHAR(100) NULL,
    ADD COLUMN regimen VARCHAR(30) NULL,
    ADD COLUMN ciudad VARCHAR(60) NULL,
    ADD COLUMN ubicacion VARCHAR(100) NULL,
    ADD COLUMN direccion VARCHAR(120) NULL,
    ADD COLUMN nombre_contacto VARCHAR(50) NULL,
    ADD COLUMN apellido_contacto VARCHAR(50) NULL,
    ADD COLUMN tipo_documento_contacto VARCHAR(5) NULL,
    ADD COLUMN documento_contacto VARCHAR(15) NULL,
    ADD COLUMN categoria_productos VARCHAR(60) NULL,
    ADD COLUMN estado TINYINT NOT NULL DEFAULT 1 COMMENT '1=Activo, 0=Inactivo';

-- ---------------------------------------------------------------------------
-- Spec 007: ciclo de vida de la compra
-- ---------------------------------------------------------------------------
ALTER TABLE Compras
    ADD COLUMN estado VARCHAR(20) NOT NULL DEFAULT 'registrada' COMMENT 'registrada/anulada',
    ADD COLUMN metodo_pago VARCHAR(30) NULL,
    ADD COLUMN fecha_compra DATE NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL,
    ADD COLUMN Usuario_id INT NULL,
    ADD CONSTRAINT fk_compra_usuario
        FOREIGN KEY (Usuario_id)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

-- ---------------------------------------------------------------------------
-- Spec 008: datos completos y consentimiento del cliente (Ley 1581)
-- ---------------------------------------------------------------------------
ALTER TABLE Clientes
    ADD COLUMN razon_social VARCHAR(100) NULL,
    ADD COLUMN direccion VARCHAR(120) NULL,
    ADD COLUMN ciudad VARCHAR(60) NULL,
    ADD COLUMN acepta_tratamiento_datos TINYINT NOT NULL DEFAULT 0,
    ADD COLUMN fecha_autorizacion DATETIME NULL;

-- ---------------------------------------------------------------------------
-- Spec 003: recuperación de contraseña
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS TokenRecuperacion (
    id INT NOT NULL AUTO_INCREMENT,
    Usuario_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL COMMENT 'SHA-256 del token; el token plano nunca se guarda',
    expira_en DATETIME NOT NULL,
    usado TINYINT NOT NULL DEFAULT 0,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uk_token_recuperacion_hash (token_hash),
    CONSTRAINT fk_token_recuperacion_usuario
        FOREIGN KEY (Usuario_id)
        REFERENCES Usuario(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Spec 003: Tokens de un solo uso (30 minutos)';

-- Datos de referencia para registros existentes
UPDATE Proveedores
SET razon_social = CONCAT_WS(' ', primer_nombre, segundo_nombre, primer_apellido, segundo_apellido)
WHERE razon_social IS NULL;

UPDATE Compras
SET fecha_compra = DATE(fecha_creacion)
WHERE fecha_compra IS NULL;

UPDATE Producto
SET codigo = CONCAT('PRD-', LPAD(id, 4, '0'))
WHERE codigo IS NULL;

-- Reversa (solo con autorización y respaldo):
-- DROP TABLE IF EXISTS TokenRecuperacion;
-- ALTER TABLE Clientes DROP COLUMN razon_social, DROP COLUMN direccion,
--   DROP COLUMN ciudad, DROP COLUMN acepta_tratamiento_datos, DROP COLUMN fecha_autorizacion;
-- ALTER TABLE Compras DROP FOREIGN KEY fk_compra_usuario;
-- ALTER TABLE Compras DROP COLUMN estado, DROP COLUMN metodo_pago, DROP COLUMN fecha_compra,
--   DROP COLUMN motivo_anulacion, DROP COLUMN Usuario_id;
-- ALTER TABLE Proveedores DROP COLUMN razon_social, DROP COLUMN regimen, DROP COLUMN ciudad,
--   DROP COLUMN ubicacion, DROP COLUMN direccion, DROP COLUMN nombre_contacto,
--   DROP COLUMN apellido_contacto, DROP COLUMN tipo_documento_contacto,
--   DROP COLUMN documento_contacto, DROP COLUMN categoria_productos, DROP COLUMN estado;
-- DROP TABLE IF EXISTS ImagenProducto;
-- ALTER TABLE Producto DROP INDEX uk_producto_codigo;
-- ALTER TABLE Producto DROP COLUMN codigo, DROP COLUMN referencia, DROP COLUMN descripcion,
--   DROP COLUMN talla, DROP COLUMN color, DROP COLUMN motivo_inactivacion;
-- ALTER TABLE Categoria DROP FOREIGN KEY fk_categoria_padre;
-- ALTER TABLE Categoria DROP COLUMN Categoria_padre_id;

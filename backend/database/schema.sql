-- ============================================================
-- BASE DE DATOS: ALMACÉN EL HUECO — EVIDENCIA 1
-- Ficha: 3489088 | 23 Tablas según modelo entregado
-- Copia de referencia del Script SQL original
-- ============================================================
DROP DATABASE IF EXISTS almacen;
CREATE DATABASE almacen
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
USE almacen;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- MATRIZ DE TRAZABILIDAD RF → TABLAS
-- ============================================================
-- RF-01 Roles y permisos                    -> ROL, Permisos, ROLES_has_Permisos
-- RF-02 Gestión de usuarios                 -> Usuario
-- RF-03 Gestión de clientes                 -> Clientes, Tipo_Cliente
-- RF-04 Gestión de categorías               -> Categoria
-- RF-05 Gestión de productos                -> Producto
-- RF-06 Gestión de inventario               -> Inventario, Movimiento_Inventario
-- RF-07 Gestión de proveedores              -> Proveedores
-- RF-08 Registro de compras                 -> Compras, Detalle_Compra
-- RF-09 Actualización de inventario compra  -> Inventario, Movimiento_Inventario
-- RF-10 Registro de ventas                  -> Ventas, Detalle_Venta
-- RF-11 Descuento de inventario por venta   -> Inventario, Movimiento_Inventario
-- RF-12 Métodos de pago                     -> Metodos_de_pago
-- RF-13 Créditos                             -> Credito
-- RF-14 Abonos                               -> Abonos
-- RF-15 Historial de pagos                  -> Abonos, Metodos_de_pago
-- RF-16 Pedidos                              -> Pedidos, Detalle_pedido
-- RF-17 Plan separe                         -> Pedidos
-- RF-18 Devoluciones                        -> Devoluciones, Detalle_devoluciones
-- RF-19 Reingreso por devolución            -> Inventario, Movimiento_Inventario
-- RF-20 Consulta de productos               -> Producto, Categoria, Inventario
-- RF-21 Consulta de ventas                  -> Ventas, Detalle_Venta
-- RF-22 Consulta de compras                 -> Compras, Detalle_Compra
-- RF-23 Consulta de clientes                -> Clientes, Tipo_Cliente
-- RF-24 Consulta de proveedores             -> Proveedores
-- RF-25 Alertas de stock mínimo             -> Inventario, Producto
-- RF-26 Anulación de ventas                 -> Ventas (estado: ANULADA)
-- RF-27 Anulación/cancelación de compras    -> Compras
-- RF-28 Anulación de créditos/abonos        -> Credito, Abonos
-- RF-29 Comprobantes y pedidos              -> Ventas, Pedidos
-- RF-30 Protección de datos personales      -> Usuario (autorizacion_datos + hash) — Ley 1581
-- RF-31 Trazabilidad de operaciones         -> Tablas con fecha_creacion, fecha_actualizacion, Usuario_id
-- Cobertura: 31/31 RF = 100% ✅
-- ============================================================

-- ============================================================
-- 1. TABLA ROL
-- ============================================================
CREATE TABLE ROL (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(45) NOT NULL,
    fecha_creacion DATE NOT NULL,
    fecha_actualizacion DATE NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_rol_nombre (nombre)
) ENGINE=InnoDB COMMENT='RF-01: Perfiles de usuario';

-- ============================================================
-- 2. TABLA Permisos
-- ============================================================
CREATE TABLE Permisos (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(45) NOT NULL,
    fecha_creacion DATE NOT NULL,
    fecha_actualizacion DATE NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_permiso_nombre (nombre)
) ENGINE=InnoDB COMMENT='RF-01: Acciones del sistema';

-- ============================================================
-- 3. TABLA Usuario
-- ============================================================
CREATE TABLE Usuario (
    id INT NOT NULL AUTO_INCREMENT,
    tipo_documento VARCHAR(45) NOT NULL,
    documento VARCHAR(45) NOT NULL,
    primer_nombre VARCHAR(45) NOT NULL,
    segundo_nombre VARCHAR(45) NULL,
    primer_apellido VARCHAR(45) NOT NULL,
    segundo_apellido VARCHAR(45) NULL,
    estado TINYINT NOT NULL DEFAULT 1 COMMENT '1=Activo, 0=Inactivo — Borrado lógico',
    direccion VARCHAR(100) NOT NULL,
    telefono VARCHAR(45) NOT NULL,
    correo VARCHAR(100) NOT NULL,
    contrasenia VARCHAR(255) NOT NULL COMMENT 'Hash SHA2 — RNF Seguridad',
    autorizacion_datos TINYINT NOT NULL DEFAULT 0 COMMENT 'Ley 1581: Consentimiento',
    fecha_autorizacion DATETIME NULL,
    fecha_creacion DATE NOT NULL,
    fecha_actualizacion DATE NULL,
    ROL_id INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_usuario_documento (documento),
    UNIQUE KEY uk_usuario_correo (correo),
    CONSTRAINT fk_usuario_rol
        FOREIGN KEY (ROL_id)
        REFERENCES ROL(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-02: Personal del sistema';

-- ============================================================
-- 4. TABLA Tipo_Cliente
-- ============================================================
CREATE TABLE Tipo_Cliente (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(45) NOT NULL,
    descripcion VARCHAR(100) NOT NULL,
    porcentaje DECIMAL(10,2) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_tipo_cliente_nombre (nombre),
    CONSTRAINT chk_tipo_cliente_porcentaje CHECK (porcentaje BETWEEN 0 AND 100)
) ENGINE=InnoDB COMMENT='RF-03: Categoría de clientes';

-- ============================================================
-- 5. TABLA Clientes
-- ============================================================
CREATE TABLE Clientes (
    id INT NOT NULL AUTO_INCREMENT,
    tipo_documento VARCHAR(45) NOT NULL,
    documento VARCHAR(45) NOT NULL,
    primer_nombre VARCHAR(45) NOT NULL,
    segundo_nombre VARCHAR(45) NULL,
    primer_apellido VARCHAR(45) NULL,
    segundo_apellido VARCHAR(45) NULL,
    telefono VARCHAR(45) NOT NULL,
    correo VARCHAR(100) NULL,
    fecha_creacion DATE NOT NULL,
    fecha_actualizacion DATE NULL,
    estado_cliente TINYINT NOT NULL DEFAULT 1 COMMENT 'Borrado lógico',
    Tipo_Cliente_id INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_cliente_documento (documento),
    CONSTRAINT fk_cliente_tipo
        FOREIGN KEY (Tipo_Cliente_id)
        REFERENCES Tipo_Cliente(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-03: Registro de clientes';

-- ============================================================
-- 6. TABLA Categoria
-- ============================================================
CREATE TABLE Categoria (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(45) NOT NULL,
    descripcion VARCHAR(100) NULL,
    fecha_creacion DATE NOT NULL,
    fecha_actualizacion DATE NULL,
    estado TINYINT NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    UNIQUE KEY uk_categoria_nombre (nombre)
) ENGINE=InnoDB COMMENT='RF-04: Clasificación de productos';

-- ============================================================
-- 7. TABLA Impuestos
-- ============================================================
CREATE TABLE Impuestos (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(45) NOT NULL,
    porcentaje DECIMAL(10,2) NOT NULL,
    descripcion VARCHAR(100) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_impuesto_nombre (nombre),
    CONSTRAINT chk_impuesto_porcentaje CHECK (porcentaje BETWEEN 0 AND 100)
) ENGINE=InnoDB COMMENT='RF-05: Tarifas impositivas';

-- ============================================================
-- 8. TABLA Producto
-- ============================================================
CREATE TABLE Producto (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(100) NOT NULL,
    precio_compra DECIMAL(10,2) NOT NULL,
    precio_venta DECIMAL(10,2) NOT NULL,
    fecha_creacion DATE NOT NULL,
    fecha_actualizacion DATE NULL,
    Categoria_id INT NOT NULL,
    Impuesto_id INT NOT NULL,
    estado TINYINT NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    CONSTRAINT fk_producto_categoria
        FOREIGN KEY (Categoria_id)
        REFERENCES Categoria(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_producto_impuesto
        FOREIGN KEY (Impuesto_id)
        REFERENCES Impuestos(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_producto_precio_compra CHECK (precio_compra >= 0),
    CONSTRAINT chk_producto_precio_venta CHECK (precio_venta >= 0)
) ENGINE=InnoDB COMMENT='RF-05: Productos comercializados';

-- ============================================================
-- 9. TABLA Inventario
-- ============================================================
CREATE TABLE Inventario (
    id INT NOT NULL AUTO_INCREMENT,
    cantidad INT NOT NULL DEFAULT 0,
    stock_minimo INT NOT NULL,
    stock_maximo INT NULL,
    fecha_actualizacion DATE NULL,
    Producto_id INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_inventario_producto (Producto_id),
    CONSTRAINT fk_inventario_producto
        FOREIGN KEY (Producto_id)
        REFERENCES Producto(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_inventario_cantidad CHECK (cantidad >= 0),
    CONSTRAINT chk_inventario_minimo CHECK (stock_minimo >= 0),
    CONSTRAINT chk_inventario_maximo CHECK (stock_maximo IS NULL OR stock_maximo >= stock_minimo)
) ENGINE=InnoDB COMMENT='RF-06: Control de existencias';

-- ============================================================
-- 10. TABLA Proveedores
-- ============================================================
CREATE TABLE Proveedores (
    id INT NOT NULL AUTO_INCREMENT,
    tipo_documento VARCHAR(45) NOT NULL,
    documento VARCHAR(45) NOT NULL,
    primer_nombre VARCHAR(45) NOT NULL,
    segundo_nombre VARCHAR(45) NULL,
    primer_apellido VARCHAR(45) NULL,
    segundo_apellido VARCHAR(45) NULL,
    nit_proveedor VARCHAR(45) NULL,
    telefono VARCHAR(45) NOT NULL,
    correo_electronico VARCHAR(100) NULL,
    fecha_creacion DATE NOT NULL,
    fecha_actualizacion DATE NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_proveedor_documento (documento),
    UNIQUE KEY uk_proveedor_nit (nit_proveedor)
) ENGINE=InnoDB COMMENT='RF-07: Proveedores de mercancía';

-- ============================================================
-- 11. TABLA Compras
-- ============================================================
CREATE TABLE Compras (
    id INT NOT NULL AUTO_INCREMENT,
    codigo VARCHAR(45) NOT NULL,
    valor_total DECIMAL(10,2) NOT NULL,
    observaciones VARCHAR(100) NULL,
    fecha_creacion DATETIME NULL,
    fecha_actualizacion DATETIME NULL,
    Proveedores_id INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_compra_codigo (codigo),
    CONSTRAINT fk_compra_proveedor
        FOREIGN KEY (Proveedores_id)
        REFERENCES Proveedores(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-08: Compras registradas';

-- ============================================================
-- 12. TABLA Detalle_Compra — CORREGIDO: Producto_id
-- ============================================================
CREATE TABLE Detalle_Compra (
    id INT NOT NULL AUTO_INCREMENT,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    precio_total DECIMAL(10,2) NOT NULL,
    fecha_compra DATETIME NOT NULL,
    Compras_id INT NOT NULL,
    Producto_id INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_detalle_compra_compra
        FOREIGN KEY (Compras_id)
        REFERENCES Compras(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_detalle_compra_producto
        FOREIGN KEY (Producto_id)
        REFERENCES Producto(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-08: Líneas por compra';

-- ============================================================
-- 13. TABLA Ventas
-- ============================================================
CREATE TABLE Ventas (
    id INT NOT NULL AUTO_INCREMENT,
    codigo VARCHAR(45) NOT NULL,
    valor_total DECIMAL(10,2) NOT NULL,
    pago DECIMAL(10,2) NULL,
    saldo_pendiente DECIMAL(10,2) NULL,
    fecha_creacion DATETIME NULL,
    fecha_actualizacion DATETIME NULL,
    tipo_transaccion VARCHAR(45) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'ACTIVA' COMMENT 'ACTIVA/ANULADA — RF-26',
    Clientes_id INT NOT NULL,
    Metodos_de_pago_id INT NOT NULL,
    Credito_id INT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_venta_codigo (codigo),
    CONSTRAINT fk_venta_cliente
        FOREIGN KEY (Clientes_id)
        REFERENCES Clientes(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_venta_valores CHECK (
        valor_total >= 0 AND
        (pago IS NULL OR pago >= 0) AND
        (saldo_pendiente IS NULL OR saldo_pendiente >= 0)
    )
) ENGINE=InnoDB COMMENT='RF-10: Ventas y anulaciones';

-- ============================================================
-- 14. TABLA Detalle_Venta — CORREGIDO: Producto_id
-- ============================================================
CREATE TABLE Detalle_Venta (
    id INT NOT NULL AUTO_INCREMENT,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    precio_total DECIMAL(10,2) NOT NULL,
    Ventas_id INT NOT NULL,
    Producto_id INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_detalle_venta_venta
        FOREIGN KEY (Ventas_id)
        REFERENCES Ventas(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_detalle_venta_producto
        FOREIGN KEY (Producto_id)
        REFERENCES Producto(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-10: Líneas por venta';

-- ============================================================
-- 15. TABLA Credito
-- ============================================================
CREATE TABLE Credito (
    id INT NOT NULL AUTO_INCREMENT,
    cupo_maximo DECIMAL(10,2) NOT NULL,
    cuotas INT NOT NULL,
    saldo_pendiente DECIMAL(10,2) NOT NULL,
    fecha_creacion DATE NULL,
    fecha_actualizacion DATE NULL,
    estado_credito VARCHAR(45) NULL,
    Clientes_id INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_credito_cliente
        FOREIGN KEY (Clientes_id)
        REFERENCES Clientes(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT chk_credito_valores CHECK (
        cupo_maximo >= 0 AND
        cuotas > 0 AND
        saldo_pendiente >= 0
    )
) ENGINE=InnoDB COMMENT='RF-13: Créditos otorgados';

-- ============================================================
-- 16. TABLA Metodos_de_pago
-- ============================================================
CREATE TABLE Metodos_de_pago (
    id INT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(45) NOT NULL,
    descripcion VARCHAR(100) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_metodo_pago_nombre (nombre)
) ENGINE=InnoDB COMMENT='RF-12: Formas de pago';

-- ============================================================
-- 17. TABLA Abonos
-- ============================================================
CREATE TABLE Abonos (
    id INT NOT NULL AUTO_INCREMENT,
    monto DECIMAL(10,2) NOT NULL,
    fecha DATETIME NOT NULL,
    observaciones VARCHAR(100) NULL,
    Credito_id INT NOT NULL,
    Metodos_de_pago_id INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_abono_credito
        FOREIGN KEY (Credito_id)
        REFERENCES Credito(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_abono_metodo
        FOREIGN KEY (Metodos_de_pago_id)
        REFERENCES Metodos_de_pago(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-14: Pagos a créditos';

-- ============================================================
-- 18. TABLA Pedidos
-- ============================================================
CREATE TABLE Pedidos (
    id INT NOT NULL AUTO_INCREMENT,
    codigo VARCHAR(45) NOT NULL,
    fecha_pedido DATE NOT NULL,
    observaciones VARCHAR(100) NULL,
    estado VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',
    fecha_vencimiento DATETIME NULL,
    fecha_creacion DATE NOT NULL,
    fecha_actualizacion DATE NULL,
    Clientes_id INT NOT NULL,
    Usuario_id INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_pedido_codigo (codigo),
    CONSTRAINT fk_pedido_cliente
        FOREIGN KEY (Clientes_id)
        REFERENCES Clientes(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_pedido_usuario
        FOREIGN KEY (Usuario_id)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-16/RF-17: Pedidos y plan separe';

-- ============================================================
-- 19. TABLA Detalle_pedido — CORREGIDO: Producto_id
-- ============================================================
CREATE TABLE Detalle_pedido (
    id INT NOT NULL AUTO_INCREMENT,
    Producto_id INT NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    precio_total DECIMAL(10,2) NOT NULL,
    Pedidos_id INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_detalle_pedido_pedido
        FOREIGN KEY (Pedidos_id)
        REFERENCES Pedidos(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_detalle_pedido_producto
        FOREIGN KEY (Producto_id)
        REFERENCES Producto(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-16: Productos reservados';

-- ============================================================
-- 20. TABLA Devoluciones
-- ============================================================
CREATE TABLE Devoluciones (
    id INT NOT NULL AUTO_INCREMENT,
    fecha DATE NOT NULL,
    motivo VARCHAR(100) NULL,
    Ventas_id INT NOT NULL,
    Clientes_id INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_devolucion_venta
        FOREIGN KEY (Ventas_id)
        REFERENCES Ventas(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_devolucion_cliente
        FOREIGN KEY (Clientes_id)
        REFERENCES Clientes(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-18: Productos devueltos';

-- ============================================================
-- 21. TABLA Detalle_devoluciones — CORREGIDO: Producto_id
-- ============================================================
CREATE TABLE Detalle_devoluciones (
    id INT NOT NULL AUTO_INCREMENT,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    precio_total DECIMAL(10,2) NOT NULL,
    Devoluciones_id INT NOT NULL,
    Producto_id INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_detalle_devolucion_devolucion
        FOREIGN KEY (Devoluciones_id)
        REFERENCES Devoluciones(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_detalle_devolucion_producto
        FOREIGN KEY (Producto_id)
        REFERENCES Producto(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-18: Líneas devueltas';

-- ============================================================
-- 22. TABLA Movimiento_Inventario
-- ============================================================
CREATE TABLE Movimiento_Inventario (
    id INT NOT NULL AUTO_INCREMENT,
    tipo_movimiento VARCHAR(45) NOT NULL COMMENT 'ENTRADA/SALIDA/REINGRESO',
    cantidad INT NOT NULL,
    motivo VARCHAR(100) NULL,
    fecha DATETIME NOT NULL,
    Inventario_id INT NOT NULL,
    Usuario_id INT NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_movimiento_inventario
        FOREIGN KEY (Inventario_id)
        REFERENCES Inventario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_movimiento_usuario
        FOREIGN KEY (Usuario_id)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-06/RF-31: Historial de cambios — Bitácora';

-- ============================================================
-- 23. TABLA ROLES_has_Permisos
-- ============================================================
CREATE TABLE ROLES_has_Permisos (
    ROL_id INT NOT NULL,
    Permisos_id INT NOT NULL,
    PRIMARY KEY (ROL_id, Permisos_id),
    CONSTRAINT fk_roles_permisos_rol
        FOREIGN KEY (ROL_id)
        REFERENCES ROL(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE,
    CONSTRAINT fk_roles_permisos_permiso
        FOREIGN KEY (Permisos_id)
        REFERENCES Permisos(id)
        ON DELETE CASCADE
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-01: Asignación de permisos';

-- ============================================================
-- RELACIONES ADICIONALES
-- ============================================================
ALTER TABLE Ventas
    ADD CONSTRAINT fk_venta_metodo_pago
        FOREIGN KEY (Metodos_de_pago_id)
        REFERENCES Metodos_de_pago(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    ADD CONSTRAINT fk_venta_credito
        FOREIGN KEY (Credito_id)
        REFERENCES Credito(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

-- ============================================================
-- DATOS INICIALES
-- ============================================================
-- 1. ROLES
INSERT INTO ROL (nombre, fecha_creacion) VALUES
('Administrador', '2026-09-01'),
('Vendedor', '2026-09-01');

-- 2. PERMISOS
INSERT INTO Permisos (nombre, fecha_creacion) VALUES
('Gestionar Roles', '2026-09-01'),
('Gestionar Usuarios', '2026-09-01'),
('Gestionar Productos', '2026-09-01'),
('Gestionar Compras', '2026-09-01'),
('Gestionar Ventas', '2026-09-01'),
('Gestionar Inventario', '2026-09-01');

-- 3. ROLES Y PERMISOS
INSERT INTO ROLES_has_Permisos (ROL_id, Permisos_id) VALUES
(1,1),(1,2),(1,3),(1,4),(1,5),(1,6),
(2,3),(2,5),(2,6);

-- 4. USUARIOS
INSERT INTO Usuario (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, estado, direccion, telefono,
    correo, contrasenia, autorizacion_datos, fecha_autorizacion,
    fecha_creacion, fecha_actualizacion, ROL_id
) VALUES
('Cédula','434567890','Clara Cristina Benavidez',NULL,'El Hueco',NULL,
    1,'Cra 54 # 50-99 piso 3, Medellín','3008993467','clara.benavidez12@gmail.com',
    SHA2('admin123',256),1,'2026-09-01 08:00:00','2026-09-01','2026-09-01',1),
('Cédula','987654321','María',NULL,'Vendedora',NULL,
    1,'Calle 50 #10-20, Medellín','3109876543','vendedor@elhueco.com',
    SHA2('vendedor123',256),1,'2026-09-01 08:00:00','2026-09-01','2026-09-01',2);

-- 5. TIPOS DE CLIENTE
INSERT INTO Tipo_Cliente (nombre, descripcion, porcentaje) VALUES
('Mayorista','Compra al por mayor - margen 20%',20.00),
('Al Detal','Compra al detal - margen 25%',25.00);

-- 6. CLIENTES
INSERT INTO Clientes (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, telefono, correo,
    fecha_creacion, fecha_actualizacion, estado_cliente, Tipo_Cliente_id
) VALUES
('NIT','890123456','Tienda Ropa Bella',NULL,NULL,NULL,
    '3201112233','contacto@ropabella.com','2026-09-01','2026-09-01',1,1),
('Cédula','1001234567','Ever','Julio',NULL,NULL,
    '3154445566','ever.julio@email.com','2026-09-01','2026-09-01',1,2),
('Cédula','1009876543','Estefania','Muñoz',NULL,NULL,
    '3007778899','estefania@email.com','2026-09-01','2026-09-01',1,2);

-- 7. CATEGORIAS
INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado) VALUES
('Camisetas','Prendas superiores de algodón','2026-09-01','2026-09-01',1),
('Jeans','Pantalones en mezclilla','2026-09-01','2026-09-01',1),
('Vestidos','Vestidos para dama','2026-09-01','2026-09-01',1),
('Chaquetas','Prendas exteriores y abrigos','2026-09-01','2026-09-01',1),
('Pantalones','Pantalones de todo tipo','2026-09-01','2026-09-01',1);

-- 8. IMPUESTOS
INSERT INTO Impuestos (nombre, porcentaje, descripcion) VALUES
('IVA',19.00,'Impuesto al valor agregado');

-- 9. PRODUCTOS
INSERT INTO Producto (
    nombre, precio_compra, precio_venta, fecha_creacion,
    fecha_actualizacion, Categoria_id, Impuesto_id, estado
) VALUES
('Camiseta Básica Negra M',20000.00,25000.00,'2026-09-01','2026-09-01',1,1,1),
('Camiseta Básica Blanca L',20000.00,25000.00,'2026-09-01','2026-09-01',1,1,1),
('Jean Clásico Azul 30',55000.00,68750.00,'2026-09-01','2026-09-01',2,1,1),
('Vestido Casual Estampado M',40000.00,50000.00,'2026-09-01','2026-09-01',3,1,1),
('Chaqueta Ligera Gris L',60000.00,75000.00,'2026-09-01','2026-09-01',4,1,1);

-- 10. INVENTARIO
INSERT INTO Inventario (
    cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id
) VALUES
(50,5,100,'2026-09-01',1),
(30,5,100,'2026-09-01',2),
(25,5,100,'2026-09-01',3),
(15,3,50,'2026-09-01',4),
(10,3,50,'2026-09-01',5);

-- 11. METODOS DE PAGO
INSERT INTO Metodos_de_pago (nombre, descripcion) VALUES
('Efectivo','Pago en dinero en efectivo'),
('Transferencia','Transferencia bancaria'),
('Tarjeta Débito','Pago con tarjeta débito'),
('Tarjeta Crédito','Pago con tarjeta crédito'),
('Crédito','Pago a plazo - genera cartera');

-- 12. PROVEEDORES
INSERT INTO Proveedores (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, nit_proveedor, telefono,
    correo_electronico, fecha_creacion, fecha_actualizacion
) VALUES
('NIT','812345678','Textiles del Sur',NULL,NULL,NULL,
    '812345678','6041234567','ventas@textilesdelsur.com','2026-09-01','2026-09-01'),
('NIT','876543210','Confecciones Modernas',NULL,NULL,NULL,
    '876543210','6049876543','pedidos@confeccionesmodernas.com','2026-09-01','2026-09-01');

-- 13. COMPRAS
INSERT INTO Compras (
    codigo, valor_total, observaciones, fecha_creacion,
    fecha_actualizacion, Proveedores_id
) VALUES
('COMP-001',2975000.00,'Compra de mercancía','2026-09-01 10:00:00','2026-09-01 10:00:00',1),
('COMP-002',600000.00,'Compra de chaquetas','2026-09-05 14:30:00','2026-09-05 14:30:00',2);

-- 14. DETALLE DE COMPRAS
INSERT INTO Detalle_Compra (
    cantidad, precio_unitario, precio_total, fecha_compra,
    Compras_id, Producto_id
) VALUES
(50,20000.00,1000000.00,'2026-09-01 10:00:00',1,1),
(30,20000.00,600000.00,'2026-09-01 10:00:00',1,2),
(25,55000.00,1375000.00,'2026-09-01 10:00:00',1,3),
(10,60000.00,600000.00,'2026-09-05 14:30:00',2,5);

-- 15. VENTAS
INSERT INTO Ventas (
    codigo, valor_total, pago, saldo_pendiente, fecha_creacion,
    fecha_actualizacion, tipo_transaccion, estado, Clientes_id,
    Metodos_de_pago_id, Credito_id
) VALUES
('VT-001',118750.00,118750.00,0.00,'2026-09-08 11:15:00',
    '2026-09-08 11:15:00','Contado','ACTIVA',2,1,NULL),
('VT-002',1140000.00,500000.00,640000.00,'2026-09-09 15:00:00',
    '2026-09-09 15:00:00','Crédito','ACTIVA',1,5,1);

-- 16. DETALLE DE VENTAS
INSERT INTO Detalle_Venta (
    cantidad, precio_unitario, precio_total, Ventas_id, Producto_id
) VALUES
(2,25000.00,50000.00,1,1),
(1,68750.00,68750.00,1,3),
(20,24000.00,480000.00,2,1),
(10,66000.00,660000.00,2,3);

-- 17. CREDITOS
INSERT INTO Credito (
    cupo_maximo, cuotas, saldo_pendiente, fecha_creacion,
    fecha_actualizacion, estado_credito, Clientes_id
) VALUES
(1250000.00,12,640000.00,'2026-09-09','2026-09-09','Vigente',1);

-- 18. ABONOS
INSERT INTO Abonos (
    monto, fecha, observaciones, Credito_id, Metodos_de_pago_id
) VALUES
(500000.00,'2026-09-10 10:00:00','Abono inicial',1,2);

-- 19. PEDIDOS
INSERT INTO Pedidos (
    codigo, fecha_pedido, observaciones, estado, fecha_vencimiento,
    fecha_creacion, fecha_actualizacion, Clientes_id, Usuario_id
) VALUES
('PED-001','2026-09-10','Prenda reservada','PENDIENTE',
    '2026-09-11 23:59:59','2026-09-10','2026-09-10',3,2);

-- 20. DETALLE PEDIDO
INSERT INTO Detalle_pedido (
    Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id
) VALUES
(4,2,50000.00,100000.00,1);

-- 21. DEVOLUCIONES
INSERT INTO Devoluciones (fecha, motivo, Ventas_id, Clientes_id) VALUES
('2026-09-10','Prenda con defecto de fabricación',1,2);

-- 22. DETALLE DEVOLUCIONES
INSERT INTO Detalle_devoluciones (
    cantidad, precio_unitario, precio_total, Devoluciones_id, Producto_id
) VALUES
(1,25000.00,25000.00,1,1);

-- 23. MOVIMIENTOS DE INVENTARIO
INSERT INTO Movimiento_Inventario (
    tipo_movimiento, cantidad, motivo, fecha, Inventario_id, Usuario_id
) VALUES
('ENTRADA',50,'Compra #1 a Textiles del Sur','2026-09-01 10:00:00',1,1),
('ENTRADA',30,'Compra #1 a Textiles del Sur','2026-09-01 10:00:00',2,1),
('ENTRADA',25,'Compra #1 a Textiles del Sur','2026-09-01 10:00:00',3,1),
('ENTRADA',10,'Compra #2 a Confecciones Modernas','2026-09-05 14:30:00',5,1),
('SALIDA',2,'Venta #1 - Cliente Ever Julio','2026-09-08 11:15:00',1,2),
('SALIDA',1,'Venta #1 - Cliente Ever Julio','2026-09-08 11:15:00',3,2),
('SALIDA',20,'Venta #2 - Crédito Tienda Ropa Bella','2026-09-09 15:00:00',1,2),
('SALIDA',10,'Venta #2 - Crédito Tienda Ropa Bella','2026-09-09 15:00:00',3,2),
('REINGRESO',1,'Devolución - Venta #1','2026-09-10 10:00:00',1,2);

-- ACTUALIZAR STOCK
UPDATE Inventario SET cantidad = 4 WHERE id = 1;
UPDATE Inventario SET cantidad = 30 WHERE id = 2;
UPDATE Inventario SET cantidad = 14 WHERE id = 3;
UPDATE Inventario SET cantidad = 2 WHERE id = 4;
UPDATE Inventario SET cantidad = 1 WHERE id = 5;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- MIGRACIONES INTEGRADAS
-- En una instalación nueva basta con schema.sql y seed.sql. Lo que sigue es una
-- copia de database/migrations/ para que el esquema quede completo; esos archivos
-- solo se ejecutan por separado al actualizar una base ya existente.
-- ============================================================================

-- >>> 001_add_metodo_pago_pedidos.sql
-- ============================================================
-- Migración 001: Agregar metodo_pago a Pedidos
-- ============================================================
-- Aplica:
ALTER TABLE Pedidos
ADD COLUMN metodo_pago VARCHAR(45) NULL COMMENT 'Método de pago del pedido';

-- Reversa:
-- ALTER TABLE Pedidos DROP COLUMN metodo_pago;

-- >>> 002_add_unique_detalle_pedido_producto.sql
-- ============================================================
-- Migración 002: Índice UNIQUE en Detalle_pedido(Pedidos_id, Producto_id)
-- ============================================================
-- Aplica (solo si no hay duplicados, ver comprobación previa):
ALTER TABLE Detalle_pedido
ADD CONSTRAINT uk_detalle_pedido_producto UNIQUE (Pedidos_id, Producto_id);

-- Reversa:
-- ALTER TABLE Detalle_pedido DROP INDEX uk_detalle_pedido_producto;

-- >>> 003_create_historialcambios.sql
-- ============================================================
-- Migración 003: Crear tabla HistorialCambios
-- ============================================================
-- Requerida por el servicio de roles para auditoría de cambios
-- (crearRol, actualizarRol, cambiarEstadoRol, eliminarRol,
--  asociarPermisos, retirarPermiso)
-- ============================================================
-- Aplica:
CREATE TABLE IF NOT EXISTS HistorialCambios (
    id INT NOT NULL AUTO_INCREMENT,
    tabla VARCHAR(45) NOT NULL COMMENT 'Nombre de la tabla afectada',
    id_registro INT NOT NULL COMMENT 'Id del registro afectado',
    accion VARCHAR(45) NOT NULL COMMENT 'Tipo de acción (CREAR, ACTUALIZAR, ELIMINAR, etc.)',
    valores_anteriores JSON NULL COMMENT 'Valores antes del cambio',
    valores_nuevos JSON NULL COMMENT 'Valores después del cambio',
    Usuario_id INT NOT NULL COMMENT 'Usuario que realizó el cambio',
    fecha DATETIME NOT NULL COMMENT 'Fecha y hora del cambio',
    PRIMARY KEY (id),
    CONSTRAINT fk_historial_usuario
        FOREIGN KEY (Usuario_id)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='RF-31: Trazabilidad de operaciones';

-- Reversa:
-- DROP TABLE IF EXISTS HistorialCambios;

-- >>> 004_add_credito_id_pedidos.sql
-- ============================================================================
-- Migración 004: Agregar credito_id a Pedidos (Spec 009 RN-17 / Spec 010)
-- Proyecto: Almacén El Hueco
-- Estado: Pendiente de aprobación y aplicación sobre base de datos real
-- ============================================================================
-- Precondición: La tabla Credito debe existir (ya existe en schema.sql).
--               La columna Credito_id no debe existir previamente en Pedidos.
--               Verificar con: SELECT COLUMN_NAME FROM information_schema.COLUMNS
--               WHERE TABLE_NAME = 'Pedidos' AND COLUMN_NAME = 'credito_id';
-- ============================================================================

ALTER TABLE Pedidos
    ADD COLUMN credito_id INT NULL COMMENT 'Credito utilizado para este pedido (FK a Credito.id)',
    ADD CONSTRAINT fk_pedido_credito
        FOREIGN KEY (credito_id)
        REFERENCES Credito(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

-- Reversa:
-- ALTER TABLE Pedidos DROP FOREIGN KEY fk_pedido_credito;
-- ALTER TABLE Pedidos DROP COLUMN credito_id;

-- >>> 005_add_pedido_id_ventas.sql
-- ============================================================================
-- Migración 005: Agregar pedido_id a Ventas con UNIQUE (Spec 011 HU-103)
-- Proyecto: Almacén El Hueco
-- Estado: Pendiente de aprobación y aplicación sobre base de datos real
-- ============================================================================
-- Precondición: La tabla Pedidos debe existir (ya existe en schema.sql).
--               La columna pedido_id no debe existir previamente en Ventas.
--               Verificar duplicados antes de crear el UNIQUE:
--               SELECT pedido_id, COUNT(*) FROM Ventas GROUP BY pedido_id HAVING COUNT(*) > 1;
--               (Nota: como la columna es nueva, no hay duplicados posibles inicialmente.)
-- ============================================================================

ALTER TABLE Ventas
    ADD COLUMN pedido_id INT NULL COMMENT 'Pedido facturado por esta venta (FK a Pedidos.id)',
    ADD CONSTRAINT fk_venta_pedido
        FOREIGN KEY (pedido_id)
        REFERENCES Pedidos(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    ADD CONSTRAINT uk_venta_pedido UNIQUE (pedido_id);

-- Reversa:
-- ALTER TABLE Ventas DROP INDEX uk_venta_pedido;
-- ALTER TABLE Ventas DROP FOREIGN KEY fk_venta_pedido;
-- ALTER TABLE Ventas DROP COLUMN pedido_id;

-- >>> 006_add_pedido_id_abonos.sql
-- ============================================================================
-- Migración 006: Agregar pedido_id a Abonos (Spec 010 HU-87 / RF-CRE-10)
-- Proyecto: Almacén El Hueco
-- Estado: Pendiente de aprobación y aplicación sobre base de datos real
-- ============================================================================
-- Precondición: La tabla Pedidos debe existir (ya existe en schema.sql).
--               La columna pedido_id no debe existir previamente en Abonos.
--               Los registros históricos de abonos quedarán con pedido_id = NULL
--               hasta que se asigne mediante backfill o decisión de negocio.
-- ============================================================================

ALTER TABLE Abonos
    ADD COLUMN pedido_id INT NULL COMMENT 'Pedido asociado al abono (FK a Pedidos.id)',
    ADD CONSTRAINT fk_abono_pedido
        FOREIGN KEY (pedido_id)
        REFERENCES Pedidos(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

-- Reversa:
-- ALTER TABLE Abonos DROP FOREIGN KEY fk_abono_pedido;
-- ALTER TABLE Abonos DROP COLUMN pedido_id;

-- >>> 008_create_cotizaciones_envio.sql
-- ============================================================================
-- Migración 008: Crear tabla CotizacionEnvio (Spec 013 - API externa)
-- Proyecto: Almacén El Hueco
-- Estado: Pendiente de aprobación y aplicación sobre base de datos real
-- ============================================================================
-- Precondición: La tabla Usuario debe existir (ya existe en schema.sql).
--               La tabla CotizacionEnvio no debe existir previamente.
-- ============================================================================

CREATE TABLE IF NOT EXISTS CotizacionEnvio (
    id_cotizacion INT NOT NULL AUTO_INCREMENT,
    origen VARCHAR(200) NOT NULL,
    destino VARCHAR(200) NOT NULL,
    lat_origen DECIMAL(10,7) NOT NULL,
    lng_origen DECIMAL(10,7) NOT NULL,
    lat_destino DECIMAL(10,7) NOT NULL,
    lng_destino DECIMAL(10,7) NOT NULL,
    distancia_km DECIMAL(10,2) NOT NULL,
    tiempo_min INT NOT NULL,
    costo_flete DECIMAL(10,2) NOT NULL,
    fecha_consulta DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id_usuario INT NOT NULL,
    id_pedido INT NULL COMMENT 'Pedido asociado a la cotización de envío (FK a Pedidos.id)',
    PRIMARY KEY (id_cotizacion),
    CONSTRAINT fk_cotizacion_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,
    CONSTRAINT fk_cotizacion_pedido
        FOREIGN KEY (id_pedido)
        REFERENCES Pedidos(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Spec 013: Historial de cotizaciones de envío (Nominatim + OpenRouteService)';

-- Reversa:
-- ALTER TABLE CotizacionEnvio DROP FOREIGN KEY fk_cotizacion_pedido;
-- ALTER TABLE CotizacionEnvio DROP FOREIGN KEY fk_cotizacion_usuario;
-- DROP TABLE IF EXISTS CotizacionEnvio;

-- >>> 010_add_creditos_abonos_cliente_portal.sql
-- ============================================================================
-- Migración 010: Soporte de créditos, abonos y portal de cliente
-- Referencias: Spec 008, Spec 010 (HU-80, HU-85, HU-87 a HU-92)
-- Estado: Pendiente de aplicación manual
-- ============================================================================
-- Prevalidar Clientes.Usuario_id, las columnas añadidas y restricciones
-- homónimas con VALIDACIONES_PREVIAS_MIGRACIONES.sql.
-- Todas las columnas que relacionan registros históricos son NULLABLE.

INSERT IGNORE INTO ROL (nombre, fecha_creacion)
VALUES ('Cliente', CURRENT_DATE);

ALTER TABLE Clientes
    ADD COLUMN Usuario_id INT NULL COMMENT 'Cuenta opcional del portal del cliente',
    ADD COLUMN id_vendedor_asignado INT NULL COMMENT 'Vendedor responsable del cliente',
    ADD CONSTRAINT uk_cliente_usuario UNIQUE (Usuario_id),
    ADD CONSTRAINT fk_cliente_usuario
        FOREIGN KEY (Usuario_id)
        REFERENCES Usuario(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,
    ADD CONSTRAINT fk_cliente_vendedor
        FOREIGN KEY (id_vendedor_asignado)
        REFERENCES Usuario(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE;

ALTER TABLE Credito
    ADD COLUMN codigo VARCHAR(15) NULL,
    ADD COLUMN dia_pago TINYINT NULL,
    ADD COLUMN fecha_inicio DATE NULL,
    ADD COLUMN condiciones VARCHAR(500) NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL,
    ADD COLUMN id_otorgado_por INT NULL,
    ADD UNIQUE KEY uk_credito_codigo (codigo),
    ADD CONSTRAINT fk_credito_otorgado_por
        FOREIGN KEY (id_otorgado_por)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

ALTER TABLE Abonos
    MODIFY COLUMN Credito_id INT NULL,
    ADD COLUMN codigo VARCHAR(20) NULL,
    ADD COLUMN soporte_url VARCHAR(255) NULL,
    ADD COLUMN estado ENUM('pendiente', 'pagado', 'anulado') NULL DEFAULT 'pagado',
    ADD COLUMN registrado_por ENUM('bodega', 'cliente') NULL,
    ADD COLUMN nota_credito VARCHAR(100) NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL,
    ADD UNIQUE KEY uk_abono_codigo (codigo);

-- Reversa (solo con autorización y respaldo):
-- ALTER TABLE Abonos DROP INDEX uk_abono_codigo;
-- ALTER TABLE Abonos DROP COLUMN codigo, DROP COLUMN soporte_url,
--   DROP COLUMN estado, DROP COLUMN registrado_por,
--   DROP COLUMN nota_credito, DROP COLUMN motivo_anulacion;
-- ALTER TABLE Abonos MODIFY COLUMN Credito_id INT NOT NULL;
-- ALTER TABLE Credito DROP FOREIGN KEY fk_credito_otorgado_por;
-- ALTER TABLE Credito DROP INDEX uk_credito_codigo;
-- ALTER TABLE Credito DROP COLUMN codigo, DROP COLUMN dia_pago,
--   DROP COLUMN fecha_inicio, DROP COLUMN condiciones,
--   DROP COLUMN motivo_anulacion, DROP COLUMN id_otorgado_por;
-- ALTER TABLE Clientes DROP FOREIGN KEY fk_cliente_usuario;
-- ALTER TABLE Clientes DROP FOREIGN KEY fk_cliente_vendedor;
-- ALTER TABLE Clientes DROP INDEX uk_cliente_usuario;
-- ALTER TABLE Clientes DROP COLUMN Usuario_id, DROP COLUMN id_vendedor_asignado;
-- DELETE FROM ROL
-- WHERE nombre = 'Cliente'
--   AND NOT EXISTS (SELECT 1 FROM Usuario WHERE ROL_id = ROL.id);

-- >>> 011_add_pedido_venta_workflow.sql
-- ============================================================================
-- Migración 011: Soporte de ciclo de pedidos, stock reservado y ventas
-- Referencias: Spec 009 (HU-67 a HU-78), Spec 011 (HU-95 a HU-103)
-- Estado: Pendiente de aplicación manual
-- ============================================================================
-- Los campos de auditoría/flujo son NULLABLE para preservar registros
-- históricos. Producto.stock_reservado inicia en cero para el stock existente.

ALTER TABLE Producto
    ADD COLUMN stock_reservado INT NOT NULL DEFAULT 0,
    ADD CONSTRAINT chk_producto_stock_reservado CHECK (stock_reservado >= 0);

ALTER TABLE Pedidos
    ADD COLUMN fecha_confirmacion DATETIME NULL,
    ADD COLUMN requiere_envio TINYINT(1) NOT NULL DEFAULT 0,
    ADD COLUMN transportadora VARCHAR(60) NULL,
    ADD COLUMN numero_guia VARCHAR(40) NULL,
    ADD COLUMN valor_flete DECIMAL(10,2) NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL;

ALTER TABLE Ventas
    ADD COLUMN id_vendedor INT NULL,
    ADD COLUMN motivo_anulacion VARCHAR(200) NULL,
    ADD CONSTRAINT fk_venta_vendedor
        FOREIGN KEY (id_vendedor)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE;

-- Reversa (solo con autorización y respaldo):
-- ALTER TABLE Ventas DROP FOREIGN KEY fk_venta_vendedor;
-- ALTER TABLE Ventas DROP COLUMN id_vendedor, DROP COLUMN motivo_anulacion;
-- ALTER TABLE Pedidos DROP COLUMN fecha_confirmacion, DROP COLUMN requiere_envio,
--   DROP COLUMN transportadora, DROP COLUMN numero_guia, DROP COLUMN valor_flete,
--   DROP COLUMN motivo_anulacion;
-- ALTER TABLE Producto DROP CHECK chk_producto_stock_reservado;
-- ALTER TABLE Producto DROP COLUMN stock_reservado;

-- >>> 012_completar_esquema_operaciones.sql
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

-- >>> 013_add_estado_tablas_auxiliares.sql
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

-- >>> 014_add_estado_rol_y_costo_venta.sql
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

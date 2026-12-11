-- ============================================================
-- SEED SQL — DATOS DE PRUEBA PARA ESPECS 009, 010, 011, 012
-- Almacén El Hueco (Medellín)
-- Requisito: ejecutar antes schema.sql (ya incluye las
-- migraciones de database/migrations/).
-- ============================================================
USE almacen;

-- ============================================================
-- USUARIOS ADICIONALES PARA PRUEBAS DE ROLES
-- ============================================================
-- Usuario vendedor para pruebas de permisos restringidos
INSERT INTO Usuario (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, estado, direccion, telefono,
    correo, contrasenia, autorizacion_datos, fecha_autorizacion,
    fecha_creacion, fecha_actualizacion, ROL_id
) VALUES
('Cédula','1122334455','Carlos',NULL,'Mendoza',NULL,
    1,'Calle 10 # 20-30, Medellín','3001112233','carlos.mendoza@elhueco.com',
    SHA2('vendedor123',256),1,'2026-09-01 08:00:00','2026-09-01','2026-09-01',2);

-- Usuario cliente para pruebas de portal del cliente
INSERT INTO Usuario (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, estado, direccion, telefono,
    correo, contrasenia, autorizacion_datos, fecha_autorizacion,
    fecha_creacion, fecha_actualizacion, ROL_id
) VALUES
('Cédula','2233445566','Ana',NULL,'García',NULL,
    1,'Carrera 15 # 40-50, Medellín','3002223344','ana.garcia@email.com',
    SHA2('cliente123',256),1,'2026-09-01 08:00:00','2026-09-01','2026-09-01',
    (SELECT id FROM ROL WHERE nombre = 'Cliente'));

-- ============================================================
-- CLIENTES ADICIONALES PARA PRUEBAS
-- ============================================================
-- Cliente mayorista con crédito
INSERT INTO Clientes (
    tipo_documento, documento, primer_nombre, segundo_nombre,
    primer_apellido, segundo_apellido, telefono, correo,
    fecha_creacion, fecha_actualizacion, estado_cliente, Tipo_Cliente_id
) VALUES
('NIT','900123456','Moda Express',NULL,NULL,NULL,
    '3203334455','ventas@modaexpress.com','2026-09-05','2026-09-05',1,1),
('Cédula','3344556677','Lucía',NULL,'Pérez',NULL,
    '3154445566','lucia.perez@email.com','2026-09-06','2026-09-06',1,2);

-- ============================================================
-- PEDIDOS ADICIONALES PARA PRUEBAS (Spec 009)
-- ============================================================
INSERT INTO Pedidos (
    codigo, fecha_pedido, observaciones, estado, fecha_vencimiento,
    fecha_creacion, fecha_actualizacion, Clientes_id, Usuario_id,
    metodo_pago, requiere_envio, transportadora, numero_guia, motivo_anulacion
) VALUES
('PED-002','2026-09-12','Pedido de camisetas','confirmado','2026-09-13 10:00:00',
    '2026-09-12','2026-09-12',2,2,
    'credito', 0, NULL, NULL, NULL),
('PED-003','2026-09-13','Pedido para envío a Pereira','entregado','2026-09-14 10:00:00',
    '2026-09-13','2026-09-13',3,2,
    'efectivo', 1, 'Servientrega', 'GUIA-123456', NULL),
('PED-004','2026-09-14','Pedido pendiente de pago','pendiente',NULL,
    '2026-09-14','2026-09-14',2,2,
    'efectivo', 0, NULL, NULL, NULL);

-- DETALLE PEDIDO para PED-002
INSERT INTO Detalle_pedido (
    Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id
) VALUES
(1, 2, 25000.00, 50000.00, 2);

-- DETALLE PEDIDO para PED-003
INSERT INTO Detalle_pedido (
    Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id
) VALUES
(5, 1, 75000.00, 75000.00, 3);

-- DETALLE PEDIDO para PED-004
INSERT INTO Detalle_pedido (
    Producto_id, cantidad, precio_unitario, precio_total, Pedidos_id
) VALUES
(2, 1, 25000.00, 25000.00, 4);

-- ============================================================
-- CRÉDITOS Y ABONOS ADICIONALES PARA PRUEBAS (Spec 010)
-- ============================================================
INSERT INTO Credito (
    cupo_maximo, cuotas, saldo_pendiente, fecha_creacion,
    fecha_actualizacion, estado_credito, Clientes_id
) VALUES
(5000000.00, 12, 300000.00, '2026-09-10', '2026-09-10', 'Vigente', 4);

INSERT INTO Abonos (
    monto, fecha, observaciones, Credito_id, Metodos_de_pago_id
) VALUES
(100000.00, '2026-09-11 10:00:00', 'Abono mensual septiembre', 2, 2);

-- ============================================================
-- VENTAS ADICIONALES PARA PRUEBAS (Spec 011)
-- ============================================================
INSERT INTO Ventas (
    codigo, valor_total, pago, saldo_pendiente, fecha_creacion,
    fecha_actualizacion, tipo_transaccion, estado, Clientes_id,
    Metodos_de_pago_id, Credito_id
) VALUES
('VT-003', 50000.00, 50000.00, 0.00, '2026-09-15 09:00:00',
    '2026-09-15 09:00:00', 'Efectivo', 'ACTIVA', 3, 1, NULL),
('VT-004', 150000.00, 50000.00, 100000.00, '2026-09-16 14:30:00',
    '2026-09-16 14:30:00', 'Crédito', 'ACTIVA', 4, 5, 2);

-- DETALLE VENTA para VT-003
INSERT INTO Detalle_Venta (
    cantidad, precio_unitario, precio_total, Ventas_id, Producto_id
) VALUES
(2, 25000.00, 50000.00, 3, 1);

-- DETALLE VENTA para VT-004
INSERT INTO Detalle_Venta (
    cantidad, precio_unitario, precio_total, Ventas_id, Producto_id
) VALUES
(2, 67500.00, 135000.00, 4, 3),
(1, 15000.00, 15000.00, 4, 1);

-- ============================================================
-- PORTAL DEL CLIENTE Y VENDEDOR ASIGNADO
-- Sin este enlace el rol Cliente responde CLIENTE_NO_VINCULADO.
-- ============================================================
UPDATE Clientes
SET Usuario_id = (SELECT id FROM Usuario WHERE correo = 'ana.garcia@email.com')
WHERE documento = '3344556677';

UPDATE Clientes
SET id_vendedor_asignado = (SELECT id FROM Usuario WHERE correo = 'vendedor@elhueco.com')
WHERE id_vendedor_asignado IS NULL;

-- Imágenes de los productos de ejemplo (archivos de FRONTEND/assets/images).
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/deportiva/camiseta-dry-fit-hombre.jpg', 1 FROM Producto p
WHERE p.nombre = 'Camiseta Básica Blanca L'
  AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/destacados-de-la-semana/camiseta-oversize-negra.jpg', 1 FROM Producto p
WHERE p.nombre = 'Camiseta Básica Negra M'
  AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/destacados-de-la-semana/chaqueta-cuero-sintetico.jpg', 1 FROM Producto p
WHERE p.nombre = 'Chaqueta Ligera Gris L'
  AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/destacados-de-la-semana/jeans-recto-azul.jpg', 1 FROM Producto p
WHERE p.nombre = 'Jean Clásico Azul 30'
  AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/mujer/vestido-oversize-negro.jpg', 1 FROM Producto p
WHERE p.nombre = 'Vestido Casual Estampado M'
  AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

-- Talla y color de los productos de ejemplo.
UPDATE Producto SET talla = 'L', color = 'Blanco'
WHERE nombre = 'Camiseta Básica Blanca L' AND talla IS NULL AND color IS NULL;
UPDATE Producto SET talla = 'M', color = 'Negro'
WHERE nombre = 'Camiseta Básica Negra M' AND talla IS NULL AND color IS NULL;
UPDATE Producto SET talla = 'L', color = 'Gris'
WHERE nombre = 'Chaqueta Ligera Gris L' AND talla IS NULL AND color IS NULL;
UPDATE Producto SET talla = '30', color = 'Azul'
WHERE nombre = 'Jean Clásico Azul 30' AND talla IS NULL AND color IS NULL;
UPDATE Producto SET talla = 'M', color = 'Estampado'
WHERE nombre = 'Vestido Casual Estampado M' AND talla IS NULL AND color IS NULL;

-- Categorías de la tienda con productos de ejemplo.
INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
SELECT 'Ropa deportiva masculina', 'Prendas deportivas para hombre', CURDATE(), CURDATE(), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Categoria WHERE nombre = 'Ropa deportiva masculina');

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0101', 'Camiseta Dry Fit Hombre', 31500, 45000, 'M', 'Blanco', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva masculina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0101');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0101' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/deportiva/camiseta-dry-fit-hombre.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0101' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0102', 'Calcetines Deportivos Pack x3', 15400, 22000, 'Única', 'Surtido', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva masculina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0102');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0102' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/hombre/calcetines-urbanos-pack-x3.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0102' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
SELECT 'Ropa deportiva femenina', 'Prendas deportivas para mujer', CURDATE(), CURDATE(), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Categoria WHERE nombre = 'Ropa deportiva femenina');

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0201', 'Leggings Deportivos Mujer', 33600, 48000, 'M', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva femenina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0201');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0201' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/deportiva/Leggings-deportivos-mujer.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0201' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
SELECT 'Accesorios de hombre', 'Accesorios varios para hombre', CURDATE(), CURDATE(), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Categoria WHERE nombre = 'Accesorios de hombre');

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0301', 'Gorra Snapback Negra', 24500, 35000, 'Única', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0301');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0301' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/hombre/gorra-snapback-negra.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0301' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0302', 'Gorra Deportiva Running', 21000, 30000, 'Única', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0302');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0302' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/deportiva/gorra-deportiva-running.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0302' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0303', 'Gorro Beanie Negro', 17500, 25000, 'Única', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0303');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0303' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/destacados-de-la-semana/gorro-beanies-negro.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0303' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0304', 'Reloj Urbano', 84000, 120000, 'Única', 'Plateado', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0304');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0304' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/accesorios/reloj-digital-urbano.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0304' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0305', 'Maletín de Gimnasio', 49000, 70000, 'Única', 'Azul', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0305');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0305' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/deportiva/mochila-gimnasio.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0305' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
SELECT 'Accesorios de mujer', 'Accesorios varios para mujer', CURDATE(), CURDATE(), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Categoria WHERE nombre = 'Accesorios de mujer');

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0401', 'Bolso de Cuero Rojo', 66500, 95000, 'Única', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0401');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0401' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/accesorios/bolso-bandolera-cuero.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0401' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0402', 'Morral Urbano Negro', 47600, 68000, 'Única', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0402');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0402' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/mujer/bolso-tote-urbano.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0402' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0403', 'Cadena de Acero', 19600, 28000, 'Única', 'Dorado', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0403');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0403' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/accesorios/cadena-acero-inoxidable.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0403' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0404', 'Gafas de Sol', 28000, 40000, 'Única', 'Café', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0404');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0404' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/accesorios/gafas-de-sol-aviador.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0404' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0405', 'Bufanda de Invierno', 22400, 32000, 'Única', 'Vinotinto', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0405');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0405' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/accesorios/bufanda-invierno-urbana.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0405' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
SELECT 'Tenis de mujer', 'Tenis para mujer', CURDATE(), CURDATE(), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Categoria WHERE nombre = 'Tenis de mujer');

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0501', 'Tenis Running Mujer', 91000, 130000, '37', 'Rosado', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0501');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0501' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/deportiva/zapatos-running-mujer.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0501' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
SELECT 'Tenis de hombre', 'Tenis para hombre', CURDATE(), CURDATE(), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Categoria WHERE nombre = 'Tenis de hombre');

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0601', 'Tenis Training Hombre', 98000, 140000, '41', 'Blanco', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0601');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0601' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/deportiva/zapatos-training-hombre.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0601' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0602', 'Tenis Urbanos Blancos Hombre', 87500, 125000, '40', 'Blanco', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0602');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0602' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/hombre/zapatos-deportivos-blanco-hombre.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0602' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
SELECT 'Ofertas hombre y mujer', 'Productos en oferta para hombre y mujer', CURDATE(), CURDATE(), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Categoria WHERE nombre = 'Ofertas hombre y mujer');

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0701', 'Chaqueta Bomber Rosada', 45500, 65000, 'M', 'Rosado', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ofertas hombre y mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0701');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0701' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/ofertas/chaqueta-bomber-rosada.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0701' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0702', 'Blusa Rosa Mujer', 21000, 30000, 'S', 'Rosado', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ofertas hombre y mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0702');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0702' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/mujer/blusa-cuadrada-rosa.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0702' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0703', 'Jean Ancho Azul Mujer', 38500, 55000, '30', 'Azul', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ofertas hombre y mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0703');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0703' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/mujer/jeans-skinny-azul-mujer.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0703' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0704', 'Gorra Trucker Blanca', 12600, 18000, 'Única', 'Blanco', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ofertas hombre y mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0704');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0704' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/accesorios/gorra-trucker-negra.jpg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0704' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

-- Categoría de temporada.
INSERT INTO Categoria (nombre, descripcion, fecha_creacion, fecha_actualizacion, estado)
SELECT 'Sorpresas de fin de año', 'Regalos y prendas especiales de temporada', CURDATE(), CURDATE(), 1 FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM Categoria WHERE nombre = 'Sorpresas de fin de año');

INSERT INTO Producto (codigo, nombre, descripcion, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0801', 'Buzo Navideño Rojo', 'Buzo abrigado con árbol y grecas navideñas', 59500, 85000, 'M', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Sorpresas de fin de año'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0801');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0801' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/sorpresas/buzo-navideno.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0801' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, descripcion, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0802', 'Gorro Navideño con Pompón', 'Gorro de fiesta con borde y pompón blancos', 14000, 20000, 'Única', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Sorpresas de fin de año'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0802');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0802' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/sorpresas/gorro-navideno.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0802' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, descripcion, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0803', 'Medias Navideñas Pack x3', 'Tres pares de medias con estrellas', 19600, 28000, 'Única', 'Surtido', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Sorpresas de fin de año'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0803');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0803' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/sorpresas/medias-navidenas.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0803' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, descripcion, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0804', 'Caja Sorpresa Fashion Core', 'Caja de regalo con prendas y accesorios sorpresa', 69300, 99000, 'Única', 'Surtido', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Sorpresas de fin de año'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0804');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0804' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/sorpresas/caja-sorpresa.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0804' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, descripcion, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-0805', 'Bufanda Festiva Verde y Dorada', 'Bufanda tejida con franjas doradas', 23800, 34000, 'Única', 'Verde', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Sorpresas de fin de año'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-0805');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-0805' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/sorpresas/bufanda-festiva.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-0805' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

-- Productos por color en las categorías de hombre y mujer.
INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1101', 'Camiseta Deportiva Negra Hombre', 31500, 45000, 'L', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva masculina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1101');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1101' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/camiseta-deportiva-negra-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1101' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1102', 'Camiseta Running Amarilla Hombre', 29400, 42000, 'M', 'Amarillo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva masculina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1102');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1102' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/camiseta-running-amarilla-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1102' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1103', 'Pantaloneta Deportiva Azul Hombre', 26600, 38000, 'M', 'Azul', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva masculina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1103');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1103' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/pantaloneta-deportiva-azul-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1103' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1104', 'Buzo Deportivo Verde Hombre', 55300, 79000, 'L', 'Verde', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva masculina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1104');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1104' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/buzo-deportivo-verde-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1104' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1105', 'Pantaloneta Deportiva Roja Hombre', 26600, 38000, 'L', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva masculina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1105');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1105' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/pantaloneta-deportiva-roja-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1105' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1201', 'Top Deportivo Blanco Mujer', 24500, 35000, 'S', 'Blanco', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva femenina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1201');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1201' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/top-deportivo-blanco-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1201' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1202', 'Top Deportivo Amarillo Mujer', 24500, 35000, 'M', 'Amarillo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva femenina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1202');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1202' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/top-deportivo-amarillo-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1202' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1203', 'Leggings Deportivos Azules Mujer', 33600, 48000, 'S', 'Azul', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva femenina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1203');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1203' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/leggings-deportivos-azules-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1203' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1204', 'Buzo Deportivo Verde Mujer', 52500, 75000, 'M', 'Verde', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva femenina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1204');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1204' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/buzo-deportivo-verde-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1204' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1205', 'Leggings Deportivos Rojos Mujer', 33600, 48000, 'M', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ropa deportiva femenina'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1205');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1205' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/leggings-deportivos-rojos-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1205' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1301', 'Correa Blanca Hombre', 21000, 30000, 'Única', 'Blanco', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1301');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1301' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/correa-blanca-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1301' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1302', 'Gorra Amarilla Hombre', 19600, 28000, 'Única', 'Amarillo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1302');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1302' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/gorra-amarilla-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1302' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1303', 'Morral Verde Hombre', 50400, 72000, 'Única', 'Verde', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1303');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1303' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/morral-verde-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1303' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1304', 'Reloj Deportivo Rojo Hombre', 62300, 89000, 'Única', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1304');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1304' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/reloj-deportivo-rojo-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1304' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1401', 'Bolso Blanco Mujer', 57400, 82000, 'Única', 'Blanco', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1401');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1401' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/bolso-blanco-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1401' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1402', 'Gafas de Sol Amarillas Mujer', 25200, 36000, 'Única', 'Amarillo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1402');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1402' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/gafas-de-sol-amarillas-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1402' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1403', 'Bufanda Azul Mujer', 21000, 30000, 'Única', 'Azul', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1403');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1403' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/bufanda-azul-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1403' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1404', 'Bolso Verde Mujer', 58800, 84000, 'Única', 'Verde', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Accesorios de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1404');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1404' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/bolso-verde-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1404' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1501', 'Tenis Blancos Mujer', 87500, 125000, '36', 'Blanco', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1501');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1501' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-blancos-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1501' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1502', 'Tenis Negros Mujer', 87500, 125000, '37', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1502');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1502' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-negros-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1502' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1503', 'Tenis Amarillos Mujer', 82600, 118000, '38', 'Amarillo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1503');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1503' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-amarillos-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1503' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1504', 'Tenis Azules Mujer', 91000, 130000, '36', 'Azul', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1504');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1504' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-azules-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1504' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1505', 'Tenis Verdes Mujer', 85400, 122000, '37', 'Verde', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1505');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1505' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-verdes-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1505' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1506', 'Tenis Rojos Mujer', 91000, 130000, '38', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1506');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1506' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-rojos-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1506' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1601', 'Tenis Negros Hombre', 98000, 140000, '41', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1601');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1601' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-negros-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1601' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1602', 'Tenis Amarillos Hombre', 89600, 128000, '40', 'Amarillo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1602');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1602' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-amarillos-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1602' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1603', 'Tenis Azules Hombre', 94500, 135000, '42', 'Azul', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1603');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1603' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-azules-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1603' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1604', 'Tenis Verdes Hombre', 92400, 132000, '41', 'Verde', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1604');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1604' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-verdes-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1604' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1605', 'Tenis Rojos Hombre', 98000, 140000, '42', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Tenis de hombre'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1605');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1605' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/tenis-rojos-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1605' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1701', 'Chaqueta Negra en Oferta Unisex', 48300, 69000, 'M', 'Negro', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ofertas hombre y mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1701');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1701' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/chaqueta-negra-en-oferta-unisex.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1701' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1702', 'Blusa Amarilla en Oferta Mujer', 18200, 26000, 'M', 'Amarillo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ofertas hombre y mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1702');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1702' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/blusa-amarilla-en-oferta-mujer.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1702' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1703', 'Camiseta Verde en Oferta Hombre', 13300, 19000, 'L', 'Verde', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ofertas hombre y mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1703');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1703' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/camiseta-verde-en-oferta-hombre.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1703' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

INSERT INTO Producto (codigo, nombre, precio_compra, precio_venta, talla, color, fecha_creacion, fecha_actualizacion, Categoria_id, Impuesto_id, estado)
SELECT 'PRD-1704', 'Maletín Rojo en Oferta Unisex', 31500, 45000, 'Única', 'Rojo', CURDATE(), CURDATE(), c.id, 1, 1
FROM Categoria c WHERE c.nombre = 'Ofertas hombre y mujer'
  AND NOT EXISTS (SELECT 1 FROM Producto WHERE codigo = 'PRD-1704');
INSERT INTO Inventario (cantidad, stock_minimo, stock_maximo, fecha_actualizacion, Producto_id)
SELECT 20, 3, 100, CURDATE(), p.id FROM Producto p
WHERE p.codigo = 'PRD-1704' AND NOT EXISTS (SELECT 1 FROM Inventario i WHERE i.Producto_id = p.id);
INSERT INTO ImagenProducto (Producto_id, url, orden)
SELECT p.id, '../../../assets/images/productos/colores/maletin-rojo-en-oferta-unisex.svg', 1 FROM Producto p
WHERE p.codigo = 'PRD-1704' AND NOT EXISTS (SELECT 1 FROM ImagenProducto i WHERE i.Producto_id = p.id);

# Historias de Usuario — Almacén El Hueco (Inventario, Compras y Ventas)

> Trazabilidad: cada historia referencia los RF de `SRS-Almacen_El_hueco-v1.0.md`. Complementa la Matriz de Historias de Usuario ya existente, actualizada con trazabilidad RF y criterios Given-When-Then.

## Épica 1: Configuración

### HU-01 — Controlar el acceso por rol y permiso
**Como** Administrador
**quiero** crear roles y asignarles permisos específicos
**para** que cada empleado solo vea lo que le corresponde

**Requerimientos que implementa:** RF-ROL-01, RF-PER-02
**Prioridad:** Alta · **Estimación:** 3 puntos

**Criterios de aceptación**
1. **Dado** que defino nombre y permisos de un rol, **cuando** confirmo, **entonces** el sistema lo crea disponible para asignar a usuarios.
2. **Dado** un rol con usuarios activos asignados, **cuando** intento eliminarlo, **entonces** el sistema rechaza la acción e informa el motivo.

## Épica 2: Usuarios y Acceso

### HU-02 — Dar de alta al equipo de ventas
**Como** Administrador
**quiero** crear usuarios con rol Vendedor
**para** que el equipo pueda operar el sistema sin darles mis privilegios

**Requerimientos que implementa:** RF-USR-01
**Prioridad:** Alta · **Estimación:** 3 puntos

**Criterios de aceptación**
1. **Dado** que ingreso los datos del nuevo usuario y su rol, **cuando** confirmo, **entonces** el sistema lo crea activo.
2. **Dado** un correo ya registrado, **cuando** intento crear el usuario, **entonces** el sistema rechaza la operación.

### HU-03 — Acceder de forma segura al sistema
**Como** Administrador, Vendedor o Cliente
**quiero** iniciar sesión y recuperar mi contraseña si la olvido
**para** operar el sistema sin depender de terceros

**Requerimientos que implementa:** RF-ACC-01, RF-ACC-02
**Prioridad:** Alta · **Estimación:** 3 puntos

**Criterios de aceptación**
1. **Dado** credenciales válidas, **cuando** inicio sesión, **entonces** accedo al panel correspondiente a mi rol.
2. **Dado** una contraseña incorrecta, **cuando** intento ingresar, **entonces** el sistema muestra un error genérico.
3. **Dado** que olvidé mi contraseña, **cuando** solicito recuperación, **entonces** recibo un enlace por correo para restablecerla.

## Épica 3: Catálogo (Categorías y Productos)

### HU-04 — Organizar el catálogo por categorías
**Como** Administrador
**quiero** crear categorías de producto
**para** que clientes y vendedores encuentren la ropa más rápido

**Requerimientos que implementa:** RF-CAT-01
**Prioridad:** Alta · **Estimación:** 2 puntos

**Criterios de aceptación**
1. **Dado** un nombre de categoría nuevo, **cuando** lo registro, **entonces** el sistema la agrega al catálogo disponible para asociar productos.

### HU-05 — Mantener el inventario de productos actualizado
**Como** Administrador o Vendedor
**quiero** crear y editar productos con su stock
**para** ofrecer solo lo que realmente hay disponible

**Requerimientos que implementa:** RF-PRD-01, RF-PRD-02, RF-PRD-03
**Prioridad:** Alta · **Estimación:** 5 puntos

**Criterios de aceptación**
1. **Dado** nombre, categoría, precio y stock inicial, **cuando** registro el producto, **entonces** queda disponible en el catálogo.
2. **Dado** un producto cuyo stock llega al mínimo configurado, **cuando** eso ocurre, **entonces** el sistema muestra una alerta en el panel.
3. **Dado** un producto sin stock, **cuando** un cliente intenta comprarlo, **entonces** el sistema lo marca como no disponible en el catálogo público.

## Épica 4: Proveedores y Compras

### HU-06 — Registrar proveedores de confianza
**Como** Administrador
**quiero** registrar y actualizar proveedores
**para** saber a quién comprarle cada colección

**Requerimientos que implementa:** RF-PRO-01, RF-PRO-02
**Prioridad:** Alta · **Estimación:** 2 puntos

**Criterios de aceptación**
1. **Dado** los datos de contacto de un proveedor, **cuando** los registro, **entonces** el sistema lo agrega a la lista de proveedores activos.
2. **Dado** que soy Vendedor, **cuando** consulto un proveedor, **entonces** puedo verlo pero no editarlo.

### HU-07 — Reponer inventario mediante una compra
**Como** Administrador
**quiero** registrar una compra a proveedor con sus productos
**para** reponer el stock que se está agotando

**Requerimientos que implementa:** RF-COM-01, RF-COM-04
**Prioridad:** Alta · **Estimación:** 5 puntos

**Criterios de aceptación**
1. **Dado** un proveedor y una lista de productos con cantidades, **cuando** confirmo la compra, **entonces** el sistema la registra y aumenta el stock de cada producto.
2. **Dado** una compra ya confirmada, **cuando** intento anularla, **entonces** el sistema revierte el stock agregado y marca la compra como anulada.

## Épica 5: Clientes

### HU-08 — Diferenciar clientes mayoristas y al detal
**Como** Administrador
**quiero** registrar clientes con su tipo (mayorista o detal)
**para** aplicarles el margen y las condiciones correctas

**Requerimientos que implementa:** RF-CLI-01
**Prioridad:** Alta · **Estimación:** 3 puntos

**Criterios de aceptación**
1. **Dado** los datos de un cliente nuevo, **cuando** lo registro con su tipo, **entonces** el sistema lo asocia a las reglas de precio de ese tipo.

## Épica 6: Ventas

### HU-09 — Cerrar una venta con el margen correcto
**Como** Administrador o Vendedor
**quiero** crear una venta que calcule el margen según el tipo de cliente
**para** cobrar el precio correcto sin hacerlo a mano

**Requerimientos que implementa:** RF-VEN-01, RF-VEN-02, RF-VEN-04
**Prioridad:** Alta · **Estimación:** 5 puntos

**Criterios de aceptación**
1. **Dado** un cliente mayorista y productos seleccionados, **cuando** confirmo la venta, **entonces** el sistema aplica 20% de margen y genera el comprobante.
2. **Dado** un cliente al detal, **cuando** confirmo la venta, **entonces** el sistema aplica 25% de margen.
3. **Dado** una venta confirmada, **cuando** se guarda, **entonces** el sistema descuenta el stock vendido de cada producto.

### HU-10 — Corregir una venta con error
**Como** Administrador
**quiero** anular una venta
**para** revertir un error sin dejar inconsistencias en caja o inventario

**Requerimientos que implementa:** RF-VEN-03
**Prioridad:** Media · **Estimación:** 2 puntos

**Criterios de aceptación**
1. **Dado** una venta confirmada por error, **cuando** la anulo, **entonces** el sistema revierte el stock descontado y marca la venta como anulada.

## Épica 7: Créditos y Abonos

### HU-11 — Ofrecer crédito a clientes mayoristas frecuentes
**Como** Administrador
**quiero** abrir un crédito con cupo máximo para un cliente
**para** permitirle comprar durante el mes sin pagar cada pedido

**Requerimientos que implementa:** RF-CRE-01, RF-CRE-05
**Prioridad:** Alta · **Estimación:** 5 puntos

**Criterios de aceptación**
1. **Dado** un cliente mayorista sin crédito activo, **cuando** le asigno un cupo máximo, **entonces** el sistema habilita compras a crédito hasta ese cupo.
2. **Dado** que llega la fecha de pago acordada, **cuando** el saldo no está en cero, **entonces** el sistema bloquea nuevos pedidos a crédito para ese cliente.

### HU-12 — Registrar abonos a un crédito
**Como** Administrador
**quiero** registrar abonos parciales
**para** reflejar los pagos que el cliente va haciendo durante el mes

**Requerimientos que implementa:** RF-CRE-03
**Prioridad:** Alta · **Estimación:** 3 puntos

**Criterios de aceptación**
1. **Dado** un crédito con saldo pendiente, **cuando** registro un abono, **entonces** el sistema reduce el saldo pendiente en esa cantidad.
2. **Dado** un abono mayor al saldo pendiente, **cuando** intento registrarlo, **entonces** el sistema rechaza el monto excedente.

### HU-13 — Consultar mi propio crédito
**Como** Cliente con crédito
**quiero** ver mi saldo pendiente y mis abonos
**para** saber cuánto debo antes de la fecha de pago

**Requerimientos que implementa:** RF-CRE-04
**Prioridad:** Media · **Estimación:** 2 puntos

**Criterios de aceptación**
1. **Dado** que tengo un crédito activo, **cuando** consulto mi cuenta, **entonces** veo el cupo, el saldo pendiente y el historial de abonos.

## Épica 8: Pedidos

### HU-14 — Reservar un pedido por 24 horas
**Como** Vendedor
**quiero** crear un pedido con plan separe
**para** apartar los productos mientras el cliente confirma el pago

**Requerimientos que implementa:** RF-PED-01, RF-PED-03
**Prioridad:** Alta · **Estimación:** 5 puntos

**Criterios de aceptación**
1. **Dado** un cliente y productos seleccionados, **cuando** creo el pedido, **entonces** el sistema reserva el stock por 24 horas y genera el PDF del pedido.
2. **Dado** un pedido separado, **cuando** pasan 24 horas sin pago ni reclamo, **entonces** el sistema libera el stock reservado y cancela el pedido automáticamente.

**Notas y restricciones**
- RNF-SEG-02 (bitácora) aplica como Definición de Terminado a toda historia que modifique compras, ventas o créditos.
- RNF-USA-01 (validación en línea) aplica a todos los formularios de creación/edición.

## Tabla de cobertura

| RF-ID | Historia(s) | Prioridad |
|---|---|---|
| RF-ROL-01, 02 / RF-PER-01, 02 | HU-01 | Alta |
| RF-USR-01, 02 | HU-02 | Alta |
| RF-ACC-01, 02 | HU-03 | Alta |
| RF-CAT-01 | HU-04 | Alta |
| RF-PRD-01 a 03 | HU-05 | Alta |
| RF-PRO-01, 02 | HU-06 | Alta |
| RF-COM-01 a 04 | HU-07 | Alta |
| RF-CLI-01 | HU-08 | Alta |
| RF-VEN-01, 02, 04 | HU-09 | Alta |
| RF-VEN-03 | HU-10 | Media |
| RF-CRE-01, 05 | HU-11 | Alta |
| RF-CRE-03 | HU-12 | Alta |
| RF-CRE-04 | HU-13 | Media |
| RF-PED-01 a 03 | HU-14 | Alta |

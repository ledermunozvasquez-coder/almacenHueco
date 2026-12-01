# Tareas — Spec 003 Gestión de acceso

- [x] Implementar lectura de credenciales mediante `mysql2/promise` y parámetros.
- [x] Aceptar bcrypt y migrar hashes SHA2 semilla a bcrypt al autenticar correctamente.
- [x] Emitir JWT con vencimiento de ocho horas y `jti`.
- [x] Implementar bloqueo temporal de cinco intentos y cierre/revocación de sesión.
- [x] Validar las entradas de login, recuperación, restablecimiento y registro.
- [x] Exponer endpoints bloqueados con errores explícitos para dependencias faltantes.
- [x] Preparar migración versionada propuesta para `TokenRecuperacion`, sin aplicarla.
- [x] Agregar pruebas unitarias, middleware y rutas.
- [x] Ejecutar suite completa del estado actual: 168 aprobadas, 0 fallidas, 12 integraciones omitidas.
- [ ] Ejecutar integración real cuando MySQL esté disponible.
- [ ] Obtener aprobación para almacenamiento persistente de intentos/sesiones y para `TokenRecuperacion`.
- [ ] Aprobar la regla de eliminación de cuentas y el comportamiento de enlaces previos de la migración 002.
- [ ] Resolver TBD-02 (envío de correo), rol/relación/ciudad de clientes y aclaración de activación.

# Tareas — Spec 002 Gestión de usuarios

- [x] Implementar el modelo público de usuario sin contraseñas.
- [x] Implementar consultas MySQL parametrizadas para listado, búsqueda, detalle, creación, actualización y reportes.
- [x] Implementar reglas de negocio, hash bcrypt y detección de duplicados.
- [x] Implementar controladores, rutas, autenticación, permisos y validaciones.
- [x] Implementar perfil propio y restringir cambios de documento, ubicación y rol.
- [x] Implementar reportes PDF y Excel con filtros y totales.
- [x] Documentar endpoints y agregar colección Postman.
- [x] Agregar pruebas unitarias, de rutas, de archivos PDF/XLSX y prueba de integración condicional.
- [x] Ejecutar la suite completa: 38 aprobadas, 0 fallidas, 2 integraciones omitidas.
- [x] Ejecutar prueba de integración contra MySQL cuando las credenciales estén disponibles. (verificado 2026-12-10 en base de pruebas; ver `backend/docs/evidencias/`)
- [X] Relacionar usuarios con compras (migración 012, `Compras.Usuario_id`) y habilitar la eliminación con verificación de dependencias.

## Frontend (UI)

- [X] Vista `FRONTEND/src/pages/usuarios/usuarios.html` con HTML fijo, estilos propios y lógica en módulo ES.
- [X] Servicio en `FRONTEND/src/services/` (único punto de `fetch`) para los endpoints de la spec.
- [X] Estados cargando / vacío / error / datos y paginación.
- [X] Errores 401/403/422/409 mostrados al usuario; 422 asociado a cada campo.
- [X] Restricción por rol en la ruta y en los botones (`data-roles`).
- [X] Vista «Mi perfil» (`pages/perfil`).
- [X] Descarga del reporte PDF.
- [X] Prueba de humo en Chrome headless sin errores de JavaScript (`FRONTEND/docs/herramientas/prueba-humo-ui.js`), en escritorio y móvil.

## Fuera del alcance de v1

No son tareas de esta entrega de backend: dependen del frontend, de un servicio de correo o de una aprobación externa.

- Aprobar el soporte físico para `ubicacion` antes de exponer ese dato.
- Capturas de los casos de éxito con MySQL y datos reales (`FRONTEND/docs/pruebas-ui.md`, filas «pendiente BD»).

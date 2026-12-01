# Plan de implementación — Spec 001 Roles y permisos

## Alcance

Implementar las operaciones REST de roles y asociaciones de permisos descritas
en HU-01–HU-11, preservando la autorización existente. Las modificaciones usan
transacciones MySQL y SQL parametrizado; cada escritura registra los valores
anterior/nuevo y el actor.

## Dependencia de esquema

La aplicación requiere la propuesta
`backend/database/migraciones/001_roles_permisos.sql`, que no está aplicada.
La migración debe aprobarse y ejecutarse manualmente antes de habilitar los
endpoints de escritura. La estructura de auditoría, valores iniciales de estado,
retención y conversión a `DATETIME` aún requieren aprobación del responsable de
la base de datos.

## Decisiones de alcance

- Los roles base `Administrador`, `Vendedor` y `Cliente` no se pueden inactivar.
- No se permite renombrar un rol con usuarios asociados; sí se permite cambiar
  su descripción.
- Se impide inactivar un rol con usuarios activos y eliminar uno con cualquier
  usuario asociado.
- Los permisos disponibles para nuevas asociaciones deben estar activos.
- La eliminación del último permiso de un rol se rechaza.
- La Spec no define un endpoint para crear permisos; el catálogo se administra
  fuera de estos endpoints y no se añadió una ruta nueva.

## Validación

Pruebas unitarias de servicio/repositorio con dobles, pruebas HTTP de las rutas,
`node --check` y suite `npm test`. La integración real queda pendiente hasta
aprobar/aplicar la migración y configurar MySQL.

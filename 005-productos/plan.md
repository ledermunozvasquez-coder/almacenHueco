# Plan complementario — Imágenes de producto

## Alcance

Completar el transporte de imágenes de HU-34 en `POST /api/v1/productos/:id/imagenes`, con almacenamiento local configurable y los límites de la Spec 005.

## Diseño

- `multer` procesa multipart con el campo `imagenes`, hasta cinco archivos por solicitud y 2 MB por archivo.
- Se aceptan JPEG, PNG y WEBP, y se verifica la firma del contenido antes de persistir metadatos.
- Los archivos se guardan bajo `PRODUCT_IMAGE_DIR` y se sirven desde `/media/productos`.
- El registro de metadatos es transaccional y elimina los archivos si falla la persistencia.
- La tabla `ImagenProducto` no existe en el esquema físico vigente; el endpoint responde 501 y limpia los archivos hasta que el equipo apruebe y aplique el cambio de esquema.

## Complexity Tracking

| Dependencia | Justificación |
|---|---|
| `multer` | Procesar cargas `multipart/form-data` con límites de cantidad/tamaño y almacenamiento en disco local, opción elegida para HU-34. |

`PRODUCT_IMAGE_DIR` es configurable. No se ejecutan migraciones ni se alteran datos.

## Estado de implementación — Spec 005

El diseño anterior documenta una alternativa para una fase posterior; no está implementado en la base de código actual. `ImagenProducto` no existe y el esquema aún no se ha aprobado, por lo que el endpoint de imágenes devuelve `501 ESQUEMA_PRODUCTOS_PENDIENTE` antes de guardar archivos. `multer` no está instalado; no se crean archivos sin un registro persistente aprobado ni se cambia el `package.json` para una funcionalidad que no puede completarse. Reabrir esta decisión al aprobar el soporte físico y la ruta de almacenamiento.

Para el alcance actual también se implementan consultas de lectura basadas en las tablas físicas existentes y el servicio central transaccional de inventario. Reservas, salidas, ajustes a la baja y escrituras de producto se mantienen bloqueadas cuando no pueden respetar las reglas de la Spec con el esquema actual. Los detalles de límites, rutas y pruebas quedan en `backend/docs/productos.md`.

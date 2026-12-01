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

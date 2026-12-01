-- ========================================================================
-- MIGRACION 007: Cotizaciones de envio (Spec 013 - API externa)
-- Proyecto: Almacen El Hueco
-- Pendiente de aprobacion y aplicacion sobre base de datos real
-- ========================================================================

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
    PRIMARY KEY (id_cotizacion),
    CONSTRAINT fk_cotizacion_usuario
        FOREIGN KEY (id_usuario)
        REFERENCES Usuario(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE
) ENGINE=InnoDB COMMENT='Spec 013: Historial de cotizaciones de envio (Nominatim + OpenRouteService)';

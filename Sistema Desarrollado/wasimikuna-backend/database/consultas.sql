SELECT table_name 
FROM user_tables 
WHERE tablespace_name = 'TS_WASIMIKUNA'
ORDER BY table_name;

SELECT rol_id, nombre, descripcion, nivel_acceso 
FROM Rol
ORDER BY rol_id;

SELECT usuario_id, username, email, rol_id, estado, fecha_creacion, ultimo_acceso
FROM Usuario_Sistema
ORDER BY usuario_id;

SELECT institucion_id, codigo_modular, anexo, nombre, direccion, departamento, provincia, distrito, ubigeo, estado_activo
FROM Institucion_Educativa
ORDER BY institucion_id;

SELECT afiliado_id, tipo, ruc, razon_social, direccion, contacto_nombre, contacto_telefono, estado, calificacion_sanitaria
FROM Afiliado
ORDER BY afiliado_id;

SELECT producto_id, nombre, unidad_medida, categoria, vida_util_dias, requiere_refrigeracion
FROM Producto
ORDER BY producto_id;

SELECT plato_id, nombre, aporte_calorico, aporte_proteico, aporte_hierro, region_origen
FROM Plato
ORDER BY plato_id;

SELECT miembro_id, institucion_id, dni, nombre_completo, cargo, telefono, fecha_inicio_vigencia, estado_activo
FROM Comite_Gestion
ORDER BY miembro_id;

SELECT orden_compra_id, afiliado_id, fecha_emision, estado, total, fecha_entrega_prevista
FROM Orden_Compra
ORDER BY orden_compra_id DESC;

SELECT detalle_id, orden_compra_id, producto_id, cantidad, precio_unitario, subtotal
FROM Detalle_Orden
ORDER BY detalle_id;

SELECT envio_id, orden_compra_id, institucion_id, conductor_nombre, placa_vehiculo, fecha_salida, estado_envio
FROM Envio
ORDER BY envio_id DESC;

SELECT recepcion_id, envio_id, comite_miembro_id, fecha_recepcion, estado_conformidad, observaciones_generales
FROM Recepcion
ORDER BY recepcion_id DESC;

SELECT det_recepcion_id, recepcion_id, producto_id, lote_fabricacion, fecha_vencimiento, cantidad_recibida, cantidad_rechazada, motivo_rechazo
FROM Detalle_Recepcion
ORDER BY det_recepcion_id;

SELECT incidencia_id, institucion_id, producto_id, lote_afectado, tipo_riesgo, descripcion_detallada, 
       fecha_reporte, estado_atencion, accion_tomada
FROM Incidencia_Sanitaria
ORDER BY incidencia_id DESC;

SELECT programacion_id, institucion_id, fecha_consumo, plato_id, cantidad_raciones, estado_preparacion, fecha_registro
FROM Programacion_Menu
ORDER BY programacion_id DESC;

SELECT receta_id, plato_id, producto_id, cantidad_por_racion
FROM Receta_Producto
ORDER BY receta_id;

SELECT auditoria_id, tabla_afectada, accion, id_registro, usuario_db, fecha, datos_anteriores
FROM Auditoria_Sistema
ORDER BY auditoria_id DESC;

SELECT * FROM VW_KARDEX_ENTRADAS;

SELECT * FROM VW_CONSUMO_MENUS;

SELECT * FROM VW_STOCK_ACTUAL;

SELECT ie.institucion_id, ie.codigo_modular, ie.nombre AS institucion, 
       us.username, us.email, cg.nombre_completo AS contacto, cg.cargo
FROM Institucion_Educativa ie
LEFT JOIN Usuario_Sistema us ON ie.usuario_id = us.usuario_id
LEFT JOIN Comite_Gestion cg ON ie.institucion_id = cg.institucion_id AND cg.cargo = 'PRESIDENTE'
ORDER BY ie.institucion_id;

SELECT oc.orden_compra_id, af.razon_social, oc.fecha_emision, COUNT(do.detalle_id) AS cantidad_items, oc.total
FROM Orden_Compra oc
LEFT JOIN Afiliado af ON oc.afiliado_id = af.afiliado_id
LEFT JOIN Detalle_Orden do ON oc.orden_compra_id = do.orden_compra_id
GROUP BY oc.orden_compra_id, af.razon_social, oc.fecha_emision, oc.total
ORDER BY oc.orden_compra_id DESC;

SELECT ie.nombre AS institucion, COUNT(e.envio_id) AS envios_pendientes
FROM Envio e
JOIN Institucion_Educativa ie ON e.institucion_id = ie.institucion_id
WHERE e.estado_envio IN ('PENDIENTE', 'EN_RUTA')
GROUP BY ie.nombre
ORDER BY envios_pendientes DESC;

SELECT p.nombre AS producto, COUNT(dr.det_recepcion_id) AS total_rechazado, 
       SUM(dr.cantidad_rechazada) AS cantidad_total_rechazada
FROM Detalle_Recepcion dr
JOIN Producto p ON dr.producto_id = p.producto_id
WHERE dr.cantidad_rechazada > 0
GROUP BY p.nombre
ORDER BY cantidad_total_rechazada DESC;

SELECT r.nombre AS rol, COUNT(us.usuario_id) AS cantidad_usuarios
FROM Usuario_Sistema us
JOIN Rol r ON us.rol_id = r.rol_id
WHERE us.estado = 1
GROUP BY r.nombre
ORDER BY cantidad_usuarios DESC;

SELECT table_name, num_rows, blocks, last_analyzed
FROM user_tables
WHERE tablespace_name = 'TS_WASIMIKUNA'
ORDER BY table_name;

SELECT index_name, table_name, column_name
FROM user_ind_columns
WHERE table_owner = USER AND table_name IN (
    SELECT table_name FROM user_tables WHERE tablespace_name = 'TS_WASIMIKUNA'
)
ORDER BY table_name, index_name;

SELECT constraint_name, constraint_type, table_name, search_condition
FROM user_constraints
WHERE table_name IN (
    SELECT table_name FROM user_tables WHERE tablespace_name = 'TS_WASIMIKUNA'
)
ORDER BY table_name, constraint_type;

SELECT view_name, text
FROM user_views
WHERE view_name LIKE 'VW_%'
ORDER BY view_name;

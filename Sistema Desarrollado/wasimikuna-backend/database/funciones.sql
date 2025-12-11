-- =========================================================================
-- 10. TRIGGERS
-- =========================================================================

CREATE OR REPLACE TRIGGER trg_audit_envio
AFTER UPDATE OF estado_envio ON Envio
FOR EACH ROW
BEGIN
    INSERT INTO Auditoria_Sistema (tabla_afectada, accion, id_registro, usuario_db, datos_anteriores)
    VALUES ('ENVIO', 'UPDATE', :OLD.envio_id, USER, 'Estado anterior: ' || :OLD.estado_envio);
END;
/

CREATE OR REPLACE TRIGGER trg_bloqueo_vencidos
BEFORE INSERT ON Detalle_Recepcion
FOR EACH ROW
BEGIN
    IF :NEW.fecha_vencimiento < SYSDATE THEN
        RAISE_APPLICATION_ERROR(-20002, 'ALERTA WASI MIKUNA: No se puede recepcionar productos con fecha de vencimiento pasada.');
    END IF;
END;
/

-- =========================================================================
-- 11. PROCEDIMIENTOS Y FUNCIONES (LÓGICA DE NEGOCIO)
-- =========================================================================

-- FUNCIÓN 1: LOGIN CENTRALIZADO
CREATE OR REPLACE FUNCTION fn_login_centralizado (
    p_username VARCHAR2,
    p_password_text VARCHAR2
) RETURN NUMBER IS
    PRAGMA AUTONOMOUS_TRANSACTION;
    v_stored_hash VARCHAR2(64);
    v_usuario_id NUMBER;
    v_intentos NUMBER;
BEGIN
    BEGIN
        SELECT usuario_id, password_hash, intentos_fallidos 
        INTO v_usuario_id, v_stored_hash, v_intentos
        FROM Usuario_Sistema 
        WHERE username = p_username AND estado = 1;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN RETURN 0;
    END;

    IF v_intentos >= 5 THEN
        RETURN -1; -- Cuenta Bloqueada
    END IF;
    
    IF v_stored_hash = RAWTOHEX(DBMS_CRYPTO.HASH(UTL_I18N.STRING_TO_RAW(p_password_text, 'AL32UTF8'), DBMS_CRYPTO.HASH_SH256)) THEN
        UPDATE Usuario_Sistema 
        SET ultimo_acceso = CURRENT_TIMESTAMP, 
            intentos_fallidos = 0 
        WHERE usuario_id = v_usuario_id;
        COMMIT;
        RETURN 1;
    ELSE
        UPDATE Usuario_Sistema 
        SET intentos_fallidos = intentos_fallidos + 1 
        WHERE usuario_id = v_usuario_id;
        COMMIT;
        RETURN 0;
    END IF;
END;
/

-- PROCEDIMIENTO 1: Actualizar Foto de Perfil (NUEVO V3.2)
CREATE OR REPLACE PROCEDURE sp_actualizar_foto_usuario (
    p_usuario_id NUMBER,
    p_foto_blob BLOB,
    p_mime_type VARCHAR2,
    p_nombre_archivo VARCHAR2
) AS
BEGIN
    UPDATE Usuario_Sistema
    SET foto_perfil = p_foto_blob,
        foto_mime_type = p_mime_type,
        foto_nombre = p_nombre_archivo
    WHERE usuario_id = p_usuario_id;
    COMMIT;
END;
/

-- PROCEDIMIENTO 2: Crear Orden de Compra
CREATE OR REPLACE PROCEDURE sp_registrar_compra_completa (
    p_afiliado_id NUMBER,
    p_usuario_creador NUMBER,
    p_fecha_entrega DATE,
    p_detalles SYS_REFCURSOR
) AS
    v_orden_id NUMBER;
    v_prod_id NUMBER;
    v_cant NUMBER;
    v_precio NUMBER;
    v_total NUMBER := 0;
BEGIN
    INSERT INTO Orden_Compra (afiliado_id, usuario_creacion_id, fecha_entrega_prevista, estado)
    VALUES (p_afiliado_id, p_usuario_creador, p_fecha_entrega, 0)
    RETURNING orden_compra_id INTO v_orden_id;

    LOOP
        FETCH p_detalles INTO v_prod_id, v_cant, v_precio;
        EXIT WHEN p_detalles%NOTFOUND;
        
        INSERT INTO Detalle_Orden (orden_compra_id, producto_id, cantidad, precio_unitario, subtotal)
        VALUES (v_orden_id, v_prod_id, v_cant, v_precio, (v_cant * v_precio));
        
        v_total := v_total + (v_cant * v_precio);
    END LOOP;
    
    UPDATE Orden_Compra SET total = v_total WHERE orden_compra_id = v_orden_id;
    COMMIT;
EXCEPTION
    WHEN OTHERS THEN
        ROLLBACK;
        RAISE;
END;
/

-- PROCEDIMIENTO 3: Procesar Recepción (BLOB)
CREATE OR REPLACE PROCEDURE sp_procesar_recepcion (
    p_envio_id NUMBER,
    p_comite_miembro_id NUMBER,
    p_observaciones VARCHAR2,
    p_acta_blob BLOB,      
    p_acta_mime VARCHAR2,  
    p_acta_nombre VARCHAR2 
) AS
BEGIN
    INSERT INTO Recepcion (
        envio_id, 
        comite_miembro_id, 
        estado_conformidad, 
        observaciones_generales, 
        acta_archivo, 
        acta_mime_type, 
        acta_nombre_archivo
    )
    VALUES (
        p_envio_id, 
        p_comite_miembro_id, 
        'CONFORME', 
        p_observaciones, 
        p_acta_blob, 
        p_acta_mime, 
        p_acta_nombre
    );
    
    UPDATE Envio SET estado_envio = 'ENTREGADO' WHERE envio_id = p_envio_id;
    COMMIT;
END;
/
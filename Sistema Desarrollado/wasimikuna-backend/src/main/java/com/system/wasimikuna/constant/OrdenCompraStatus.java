package com.system.wasimikuna.constant;

/**
 * Constantes para los estados de una Orden de Compra
 */
public final class OrdenCompraStatus {
    
    /**
     * Estado PENDIENTE: Orden creada pero no aprobada aún.
     * En este estado se pueden agregar, modificar o eliminar detalles.
     */
    public static final Integer PENDIENTE = 0;
    
    /**
     * Estado APROBADA: Orden aprobada y lista para procesar.
     * En este estado NO se pueden modificar detalles.
     */
    public static final Integer APROBADA = 1;
    
    /**
     * Estado EN_PROCESO: Orden en proceso de entrega.
     * En este estado NO se pueden realizar cambios.
     */
    public static final Integer EN_PROCESO = 2;
    
    /**
     * Estado COMPLETADA: Orden completada y entregada.
     * En este estado NO se pueden realizar cambios.
     */
    public static final Integer COMPLETADA = 3;
    
    // Constructor privado para evitar instanciación
    private OrdenCompraStatus() {
        throw new AssertionError("No se puede instanciar la clase de constantes");
    }
    
    /**
     * Valida si un estado es válido
     */
    public static boolean esValido(Integer estado) {
        return estado != null && estado >= PENDIENTE && estado <= COMPLETADA;
    }
    
    /**
     * Obtiene el nombre del estado
     */
    public static String getNombre(Integer estado) {
        if (estado == null) return "DESCONOCIDO";
        
        return switch (estado) {
            case 0 -> "PENDIENTE";
            case 1 -> "APROBADA";
            case 2 -> "EN_PROCESO";
            case 3 -> "COMPLETADA";
            default -> "DESCONOCIDO";
        };
    }
}

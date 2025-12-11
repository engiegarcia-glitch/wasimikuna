package com.system.wasimikuna.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import jakarta.validation.constraints.Size;
import java.sql.Timestamp;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecepcionDTO {
    private Long recepcionId;
    private EnvioDTO envio;
    private ComiteGestionDTO comiteMiembro;
    private Timestamp fechaRecepcion;
    private String estadoConformidad;
    private String observacionesGenerales;
    private String actaMimeType;
    @Size(max = 100, message = "El nombre del archivo no debe exceder 100 caracteres")
    private String actaNombreArchivo;
    private String actaArchivo;
    private List<DetalleRecepcionDTO> detalles;
}
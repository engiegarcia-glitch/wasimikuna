package com.system.wasimikuna.dto;

import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UsuarioCrearDTO {
    private String username;
    private String email;
    private Object rol; // Puede ser String (nombre del rol) o Integer (rolId) o RolDTO
    private Integer estado;
}

package com.system.wasimikuna.controller;

import com.system.wasimikuna.dto.LoginRequestDTO;
import com.system.wasimikuna.dto.LoginResponseDTO;
import com.system.wasimikuna.dto.UsuarioSistemaDTO;
import com.system.wasimikuna.dto.UsuarioCrearDTO;
import com.system.wasimikuna.dto.RolDTO;
import com.system.wasimikuna.service.UsuarioSistemaService;
import com.system.wasimikuna.service.RolService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
@Tag(name = "Usuarios del Sistema", description = "API para gestión de usuarios del sistema")
public class UsuarioSistemaController {

    private final UsuarioSistemaService usuarioService;
    private final RolService rolService;

    @Operation(summary = "Obtener todos los usuarios", description = "Recupera una lista de todos los usuarios del sistema")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Lista de usuarios obtenida exitosamente",
                    content = @Content(mediaType = "application/json", 
                                     schema = @Schema(implementation = UsuarioSistemaDTO.class)))
    })
    @GetMapping
    public ResponseEntity<List<UsuarioSistemaDTO>> getAllUsuarios() {
        List<UsuarioSistemaDTO> usuarios = usuarioService.findAll();
        return ResponseEntity.ok(usuarios);
    }

    @Operation(summary = "Iniciar sesión", description = "Autentica un usuario en el sistema")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Login exitoso",
                    content = @Content(mediaType = "application/json", 
                                     schema = @Schema(implementation = LoginResponseDTO.class))),
        @ApiResponse(responseCode = "401", description = "Credenciales inválidas")
    })
    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(
            @Parameter(description = "Credenciales de usuario", required = true)
            @RequestBody LoginRequestDTO loginRequest) {
        LoginResponseDTO response = usuarioService.login(loginRequest);
        
        if (response.isSuccess()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(response);
        }
    }

    @Operation(summary = "Obtener usuario por ID", description = "Recupera un usuario específico por su identificador")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Usuario encontrado",
                    content = @Content(mediaType = "application/json", 
                                     schema = @Schema(implementation = UsuarioSistemaDTO.class))),
        @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    })
    @GetMapping("/{id}")
    public ResponseEntity<UsuarioSistemaDTO> getUsuarioById(
            @Parameter(description = "ID del usuario", required = true, example = "1") 
            @PathVariable Long id) {
        UsuarioSistemaDTO usuario = usuarioService.findById(id);
        return ResponseEntity.ok(usuario);
    }

    @Operation(summary = "Obtener usuarios por rol", description = "Recupera todos los usuarios que tienen un rol específico")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Lista de usuarios por rol obtenida exitosamente",
                    content = @Content(mediaType = "application/json", 
                                     schema = @Schema(implementation = UsuarioSistemaDTO.class)))
    })
    @GetMapping("/rol/{rolId}")
    public ResponseEntity<List<UsuarioSistemaDTO>> getUsuariosByRol(
            @Parameter(description = "ID del rol", required = true, example = "1") 
            @PathVariable Integer rolId) {
        List<UsuarioSistemaDTO> usuarios = usuarioService.findByRol(rolId);
        return ResponseEntity.ok(usuarios);
    }

    @Operation(summary = "Crear nuevo usuario", description = "Crea un nuevo usuario en el sistema")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "201", description = "Usuario creado exitosamente",
                    content = @Content(mediaType = "application/json", 
                                     schema = @Schema(implementation = UsuarioSistemaDTO.class))),
        @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos")
    })
    @PostMapping
    public ResponseEntity<UsuarioSistemaDTO> createUsuario(
            @Parameter(description = "Datos del usuario a crear", required = true)
            @RequestBody UsuarioCrearDTO usuarioCrearDTO) {
        // Convertir UsuarioCrearDTO a UsuarioSistemaDTO
        UsuarioSistemaDTO usuarioDTO = new UsuarioSistemaDTO();
        usuarioDTO.setUsername(usuarioCrearDTO.getUsername());
        usuarioDTO.setEmail(usuarioCrearDTO.getEmail());
        usuarioDTO.setEstado(usuarioCrearDTO.getEstado() != null ? usuarioCrearDTO.getEstado() : 1);
        
        // Resolver el rol desde el objeto proporcionado
        RolDTO rolDTO = resolverRol(usuarioCrearDTO.getRol());
        usuarioDTO.setRol(rolDTO);
        
        UsuarioSistemaDTO nuevoUsuario = usuarioService.save(usuarioDTO, "defaultPassword123");
        return ResponseEntity.status(HttpStatus.CREATED).body(nuevoUsuario);
    }

    private RolDTO resolverRol(Object rolObj) {
        if (rolObj == null) {
            throw new IllegalArgumentException("El rol es requerido");
        }
        
        try {
            if (rolObj instanceof String) {
                // Si es string, buscar por nombre
                String nombreRol = (String) rolObj;
                return rolService.findByNombre(nombreRol);
            } else if (rolObj instanceof Integer) {
                // Si es número, es el ID
                return rolService.findById((Integer) rolObj);
            } else if (rolObj instanceof RolDTO) {
                return (RolDTO) rolObj;
            } else if (rolObj instanceof java.util.Map) {
                // Si es un mapa (LinkedHashMap), extraer el rolId
                @SuppressWarnings("unchecked")
                java.util.Map<String, Object> rolMap = (java.util.Map<String, Object>) rolObj;
                if (rolMap.containsKey("rolId")) {
                    Object rolIdObj = rolMap.get("rolId");
                    Integer rolId;
                    if (rolIdObj instanceof Integer) {
                        rolId = (Integer) rolIdObj;
                    } else if (rolIdObj instanceof Long) {
                        rolId = ((Long) rolIdObj).intValue();
                    } else if (rolIdObj instanceof String) {
                        rolId = Integer.parseInt((String) rolIdObj);
                    } else {
                        throw new IllegalArgumentException("rolId debe ser un número");
                    }
                    return rolService.findById(rolId);
                } else if (rolMap.containsKey("nombre")) {
                    // Si contiene nombre en lugar de rolId
                    String nombreRol = (String) rolMap.get("nombre");
                    return rolService.findByNombre(nombreRol);
                } else {
                    throw new IllegalArgumentException("El mapa de rol debe contener 'rolId' o 'nombre'");
                }
            } else {
                throw new IllegalArgumentException("Formato de rol inválido: " + rolObj.getClass().getName());
            }
        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            throw new IllegalArgumentException("Error al resolver rol: " + e.getMessage());
        }
    }

    @Operation(summary = "Actualizar usuario", description = "Actualiza los datos de un usuario existente")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Usuario actualizado exitosamente",
                    content = @Content(mediaType = "application/json", 
                                     schema = @Schema(implementation = UsuarioSistemaDTO.class))),
        @ApiResponse(responseCode = "404", description = "Usuario no encontrado"),
        @ApiResponse(responseCode = "400", description = "Datos de entrada inválidos")
    })
    @PutMapping("/{id}")
    public ResponseEntity<UsuarioSistemaDTO> updateUsuario(
            @Parameter(description = "ID del usuario", required = true, example = "1")
            @PathVariable Long id, 
            @Parameter(description = "Datos actualizados del usuario", required = true)
            @RequestBody UsuarioSistemaDTO usuarioDTO) {
        UsuarioSistemaDTO usuarioActualizado = usuarioService.update(id, usuarioDTO);
        return ResponseEntity.ok(usuarioActualizado);
    }

    @Operation(summary = "Cambiar estado del usuario", description = "Activa o desactiva un usuario del sistema")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "200", description = "Estado del usuario cambiado exitosamente"),
        @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    })
    @PatchMapping("/{id}/toggle-estado")
    public ResponseEntity<Void> toggleEstadoUsuario(
            @Parameter(description = "ID del usuario", required = true, example = "1")
            @PathVariable Long id) {
        usuarioService.toggleEstado(id);
        return ResponseEntity.ok().build();
    }

    @Operation(summary = "Eliminar usuario", description = "Elimina un usuario del sistema")
    @ApiResponses(value = {
        @ApiResponse(responseCode = "204", description = "Usuario eliminado exitosamente"),
        @ApiResponse(responseCode = "404", description = "Usuario no encontrado")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteUsuario(
            @Parameter(description = "ID del usuario", required = true, example = "1")
            @PathVariable Long id) {
        usuarioService.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
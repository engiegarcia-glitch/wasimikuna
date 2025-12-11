package com.system.wasimikuna.service;

import com.system.wasimikuna.dto.RecepcionDTO;
import com.system.wasimikuna.dto.EnvioDTO;
import com.system.wasimikuna.dto.ComiteGestionDTO;
import com.system.wasimikuna.exception.BusinessLogicException;
import com.system.wasimikuna.exception.ResourceNotFoundException;
import com.system.wasimikuna.model.Recepcion;
import com.system.wasimikuna.model.Recepcion.EstadoConformidad;
import com.system.wasimikuna.model.Envio;
import com.system.wasimikuna.model.ComiteGestion;
import com.system.wasimikuna.repository.RecepcionRepository;
import com.system.wasimikuna.repository.EnvioRepository;
import com.system.wasimikuna.repository.ComiteGestionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class RecepcionService {

    private final RecepcionRepository recepcionRepository;
    private final EnvioRepository envioRepository;
    private final ComiteGestionRepository comiteRepository;

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findAll() {
        return recepcionRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public RecepcionDTO findById(Long id) {
        Recepcion recepcion = recepcionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recepción", "id", id));
        return convertToDTO(recepcion);
    }

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findByEnvio(Long envioId) {
        return recepcionRepository.findByEnvioEnvioId(envioId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findByComiteMiembro(Long miembroId) {
        return recepcionRepository.findByComiteMiembroMiembroId(miembroId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findByEstado(String estado) {
        EstadoConformidad estadoEnum = EstadoConformidad.valueOf(estado.toUpperCase());
        return recepcionRepository.findByEstadoConformidad(estadoEnum).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findRecepcionesConProblemas() {
        return recepcionRepository.findProblematicReceptions().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findConObservaciones() {
        return recepcionRepository.findWithObservations().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findByInstitucion(Long institucionId) {
        return recepcionRepository.findByInstitucionId(institucionId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findByFechaRango(Timestamp fechaInicio, Timestamp fechaFin) {
        return recepcionRepository.findByFechaRecepcionBetween(fechaInicio, fechaFin).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RecepcionDTO> findByInstitucionYEstado(Long institucionId, String estado) {
        EstadoConformidad estadoEnum = EstadoConformidad.valueOf(estado.toUpperCase());
        return recepcionRepository.findByInstitucionAndEstado(institucionId, estadoEnum).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public RecepcionDTO save(RecepcionDTO recepcionDTO) {
        // Validar que el envío existe
        Envio envio = envioRepository.findById(recepcionDTO.getEnvio().getEnvioId())
                .orElseThrow(() -> new ResourceNotFoundException("Envío", "id", recepcionDTO.getEnvio().getEnvioId()));

        // Validar comité miembro si se proporciona
        ComiteGestion comiteMiembro = null;
        if (recepcionDTO.getComiteMiembro() != null && recepcionDTO.getComiteMiembro().getMiembroId() != null) {
            comiteMiembro = comiteRepository.findById(recepcionDTO.getComiteMiembro().getMiembroId())
                    .orElseThrow(() -> new ResourceNotFoundException("Comité Miembro", "id", recepcionDTO.getComiteMiembro().getMiembroId()));
        }

        Recepcion recepcion = convertToEntity(recepcionDTO, envio, comiteMiembro);
        Recepcion savedRecepcion = recepcionRepository.save(recepcion);

        return convertToDTO(savedRecepcion);
    }

    public RecepcionDTO update(Long id, RecepcionDTO recepcionDTO) {
        // Verificar que existe y no está rechazado ANTES de actualizar
        Recepcion existingRecepcion = recepcionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recepción", "id", id));

        if (existingRecepcion.getEstadoConformidad() == EstadoConformidad.RECHAZADO) {
            throw new BusinessLogicException("No se puede modificar una recepción rechazada");
        }

        // Determinar el nuevo estado
        String estado = recepcionDTO.getEstadoConformidad() != null ? 
                recepcionDTO.getEstadoConformidad().toUpperCase() : 
                existingRecepcion.getEstadoConformidad().name();
        
        // Usar query nativa para actualizar SOLO los campos sin tocar el Blob
        recepcionRepository.updateEstadoAndObservaciones(
            id,
            estado,
            recepcionDTO.getObservacionesGenerales()
        );

        // Crear un DTO sin recargar la entidad (evita tocar el Blob)
        EnvioDTO envioDTO = new EnvioDTO();
        envioDTO.setEnvioId(existingRecepcion.getEnvio().getEnvioId());
        envioDTO.setConductorNombre(existingRecepcion.getEnvio().getConductorNombre());
        envioDTO.setPlacaVehiculo(existingRecepcion.getEnvio().getPlacaVehiculo());

        RecepcionDTO updatedDTO = new RecepcionDTO();
        updatedDTO.setRecepcionId(existingRecepcion.getRecepcionId());
        updatedDTO.setEnvio(envioDTO);
        updatedDTO.setFechaRecepcion(existingRecepcion.getFechaRecepcion());
        updatedDTO.setEstadoConformidad(estado);
        updatedDTO.setObservacionesGenerales(recepcionDTO.getObservacionesGenerales());
        updatedDTO.setActaMimeType(existingRecepcion.getActaMimeType());
        updatedDTO.setActaNombreArchivo(existingRecepcion.getActaNombreArchivo());
        updatedDTO.setActaArchivo(null); // NO incluir archivo
        updatedDTO.setDetalles(null);
        
        return updatedDTO;
    }

    public RecepcionDTO updateArchivo(Long id, RecepcionDTO recepcionDTO) {
        // Este método se ejecuta en una transacción separada para actualizar SOLO el archivo
        if (recepcionDTO.getActaArchivo() == null || recepcionDTO.getActaArchivo().isEmpty()) {
            throw new BusinessLogicException("Debe proporcionar un archivo");
        }

        Recepcion recepcion = recepcionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recepción", "id", id));

        try {
            byte[] decodedBytes = java.util.Base64.getDecoder().decode(recepcionDTO.getActaArchivo());
            java.sql.Blob blob = new javax.sql.rowset.serial.SerialBlob(decodedBytes);
            
            recepcion.setActaArchivo(blob);
            recepcion.setActaMimeType(recepcionDTO.getActaMimeType());
            
            // Truncar el nombre del archivo a máximo 100 caracteres
            String nombreArchivo = recepcionDTO.getActaNombreArchivo();
            if (nombreArchivo != null && nombreArchivo.length() > 100) {
                nombreArchivo = nombreArchivo.substring(0, 100);
            }
            recepcion.setActaNombreArchivo(nombreArchivo);
            
            recepcionRepository.save(recepcion);
        } catch (Exception e) {
            throw new BusinessLogicException("Error al actualizar archivo: " + e.getMessage());
        }

        return convertToDTO(recepcion, false);
    }

    public RecepcionDTO cambiarEstado(Long id, String nuevoEstado) {
        Recepcion recepcion = recepcionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recepción", "id", id));

        EstadoConformidad estadoEnum = EstadoConformidad.valueOf(nuevoEstado.toUpperCase());

        // Validar que no sea un estado final que no permita cambios
        if (recepcion.getEstadoConformidad() == EstadoConformidad.RECHAZADO) {
            throw new BusinessLogicException("No se puede cambiar el estado de una recepción rechazada");
        }

        recepcion.setEstadoConformidad(estadoEnum);

        Recepcion updatedRecepcion = recepcionRepository.save(recepcion);
        return convertToDTO(updatedRecepcion);
    }

    public RecepcionDTO marcarComoConforme(Long id, String observaciones) {
        Recepcion recepcion = recepcionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recepción", "id", id));

        recepcion.setEstadoConformidad(EstadoConformidad.CONFORME);
        if (observaciones != null && !observaciones.trim().isEmpty()) {
            recepcion.setObservacionesGenerales(observaciones);
        }

        Recepcion updatedRecepcion = recepcionRepository.save(recepcion);
        return convertToDTO(updatedRecepcion);
    }

    public RecepcionDTO marcarComoObservado(Long id, String observaciones) {
        Recepcion recepcion = recepcionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recepción", "id", id));

        if (observaciones == null || observaciones.trim().isEmpty()) {
            throw new BusinessLogicException("Las observaciones son obligatorias para marcar como observado");
        }

        recepcion.setEstadoConformidad(EstadoConformidad.OBSERVADO);
        recepcion.setObservacionesGenerales(observaciones);

        Recepcion updatedRecepcion = recepcionRepository.save(recepcion);
        return convertToDTO(updatedRecepcion);
    }

    public RecepcionDTO rechazarRecepcion(Long id, String motivoRechazo) {
        Recepcion recepcion = recepcionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recepción", "id", id));

        if (motivoRechazo == null || motivoRechazo.trim().isEmpty()) {
            throw new BusinessLogicException("El motivo de rechazo es obligatorio");
        }

        recepcion.setEstadoConformidad(EstadoConformidad.RECHAZADO);
        recepcion.setObservacionesGenerales(motivoRechazo);

        Recepcion updatedRecepcion = recepcionRepository.save(recepcion);
        return convertToDTO(updatedRecepcion);
    }

    public void deleteById(Long id) {
        Recepcion recepcion = recepcionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Recepción", "id", id));

        // Solo permitir eliminación si no está en estado final
        if (recepcion.getEstadoConformidad() == EstadoConformidad.CONFORME || 
            recepcion.getEstadoConformidad() == EstadoConformidad.RECHAZADO) {
            throw new BusinessLogicException("No se pueden eliminar recepciones en estado final");
        }

        recepcionRepository.deleteById(id);
    }

    private RecepcionDTO convertToDTO(Recepcion recepcion) {
        return convertToDTO(recepcion, true);
    }

    private RecepcionDTO convertToDTO(Recepcion recepcion, boolean includeArchivo) {
        // Simplificar la conversión para evitar dependencias circulares
        EnvioDTO envioDTO = new EnvioDTO();
        envioDTO.setEnvioId(recepcion.getEnvio().getEnvioId());
        envioDTO.setConductorNombre(recepcion.getEnvio().getConductorNombre());
        envioDTO.setPlacaVehiculo(recepcion.getEnvio().getPlacaVehiculo());

        ComiteGestionDTO comiteDTO = null;
        if (recepcion.getComiteMiembro() != null) {
            comiteDTO = new ComiteGestionDTO();
            comiteDTO.setMiembroId(recepcion.getComiteMiembro().getMiembroId());
            comiteDTO.setNombreCompleto(recepcion.getComiteMiembro().getNombreCompleto());
            comiteDTO.setDni(recepcion.getComiteMiembro().getDni());
            comiteDTO.setCargo(recepcion.getComiteMiembro().getCargo() != null ? recepcion.getComiteMiembro().getCargo().name() : null);
        }

        // Convertir Blob a base64 solo si se solicita
        String actaArchivoBase64 = null;
        if (includeArchivo && recepcion.getActaArchivo() != null) {
            try {
                byte[] bytes = recepcion.getActaArchivo().getBytes(1, (int) recepcion.getActaArchivo().length());
                actaArchivoBase64 = java.util.Base64.getEncoder().encodeToString(bytes);
            } catch (Exception e) {
                // Si hay error, dejar como null
                actaArchivoBase64 = null;
            }
        }

        return new RecepcionDTO(
                recepcion.getRecepcionId(),
                envioDTO,
                comiteDTO,
                recepcion.getFechaRecepcion(),
                recepcion.getEstadoConformidad() != null ? recepcion.getEstadoConformidad().name() : null,
                recepcion.getObservacionesGenerales(),
                recepcion.getActaMimeType(),
                recepcion.getActaNombreArchivo(),
                actaArchivoBase64,
                null // detalles se cargarán por separado
        );
    }

    private Recepcion convertToEntity(RecepcionDTO dto, Envio envio, ComiteGestion comiteMiembro) {
        Recepcion recepcion = new Recepcion();
        recepcion.setRecepcionId(dto.getRecepcionId());
        recepcion.setEnvio(envio);
        recepcion.setComiteMiembro(comiteMiembro);
        recepcion.setFechaRecepcion(dto.getFechaRecepcion() != null ? dto.getFechaRecepcion() : new Timestamp(System.currentTimeMillis()));
        recepcion.setEstadoConformidad(dto.getEstadoConformidad() != null ? EstadoConformidad.valueOf(dto.getEstadoConformidad().toUpperCase()) : EstadoConformidad.CONFORME);
        recepcion.setObservacionesGenerales(dto.getObservacionesGenerales());
        recepcion.setActaMimeType(dto.getActaMimeType());
        
        // Truncar el nombre del archivo a máximo 100 caracteres
        String nombreArchivo = dto.getActaNombreArchivo();
        if (nombreArchivo != null && nombreArchivo.length() > 100) {
            nombreArchivo = nombreArchivo.substring(0, 100);
        }
        recepcion.setActaNombreArchivo(nombreArchivo);
        
        // Convertir base64 a Blob si se proporciona
        if (dto.getActaArchivo() != null && !dto.getActaArchivo().isEmpty()) {
            try {
                byte[] decodedBytes = java.util.Base64.getDecoder().decode(dto.getActaArchivo());
                java.sql.Blob blob = new javax.sql.rowset.serial.SerialBlob(decodedBytes);
                recepcion.setActaArchivo(blob);
            } catch (Exception e) {
                // Si hay error en la conversión, dejar como null
                recepcion.setActaArchivo(null);
            }
        }
        
        return recepcion;
    }
}

package com.system.wasimikuna.service;

import com.system.wasimikuna.constant.OrdenCompraStatus;
import com.system.wasimikuna.dto.OrdenCompraDTO;
import com.system.wasimikuna.dto.DetalleOrdenDTO;
import com.system.wasimikuna.dto.AfiliadoDTO;
import com.system.wasimikuna.dto.UsuarioSistemaDTO;
import com.system.wasimikuna.exception.BusinessLogicException;
import com.system.wasimikuna.exception.ResourceNotFoundException;
import com.system.wasimikuna.model.OrdenCompra;
import com.system.wasimikuna.model.DetalleOrden;
import com.system.wasimikuna.model.Afiliado;
import com.system.wasimikuna.model.UsuarioSistema;
import com.system.wasimikuna.model.Producto;
import com.system.wasimikuna.repository.OrdenCompraRepository;
import com.system.wasimikuna.repository.DetalleOrdenRepository;
import com.system.wasimikuna.repository.AfiliadoRepository;
import com.system.wasimikuna.repository.UsuarioSistemaRepository;
import com.system.wasimikuna.repository.ProductoRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class OrdenCompraService {

    private final OrdenCompraRepository ordenCompraRepository;
    private final DetalleOrdenRepository detalleOrdenRepository;
    private final AfiliadoRepository afiliadoRepository;
    private final UsuarioSistemaRepository usuarioRepository;
    private final ProductoRepository productoRepository;

    @Transactional(readOnly = true)
    public List<OrdenCompraDTO> findAll() {
        return ordenCompraRepository.findAll().stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public OrdenCompraDTO findById(Long id) {
        OrdenCompra orden = ordenCompraRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Orden de Compra", "id", id));
        return convertToDTO(orden);
    }

    @Transactional(readOnly = true)
    public List<OrdenCompraDTO> findByAfiliado(Long afiliadoId) {
        return ordenCompraRepository.findByAfiliadoAfiliadoId(afiliadoId).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrdenCompraDTO> findByEstado(Integer estado) {
        return ordenCompraRepository.findByEstado(estado).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrdenCompraDTO> findByFechaRango(LocalDate fechaInicio, LocalDate fechaFin) {
        return ordenCompraRepository.findByFechaEmisionBetween(fechaInicio, fechaFin).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<OrdenCompraDTO> findOrdenesVencidas() {
        return ordenCompraRepository.findOverdueOrders(LocalDate.now()).stream()
                .map(this::convertToDTO)
                .collect(Collectors.toList());
    }

    public OrdenCompraDTO save(OrdenCompraDTO ordenDTO) {
        // Validar que el afiliado existe y está activo
        Afiliado afiliado = afiliadoRepository.findById(ordenDTO.getAfiliado().getAfiliadoId())
                .orElseThrow(() -> new ResourceNotFoundException("Afiliado", "id", ordenDTO.getAfiliado().getAfiliadoId()));
        
        Integer estadoAfiliado = afiliado.getEstado() != null ? afiliado.getEstado() : 1;
        if (estadoAfiliado == 0) {
            throw new BusinessLogicException("No se puede crear orden para afiliado inactivo");
        }

        // Validar usuario creador
        UsuarioSistema usuario = null;
        if (ordenDTO.getUsuarioCreacion() != null) {
            usuario = usuarioRepository.findById(ordenDTO.getUsuarioCreacion().getUsuarioId())
                    .orElseThrow(() -> new ResourceNotFoundException("Usuario", "id", ordenDTO.getUsuarioCreacion().getUsuarioId()));
        }

        // Crear la orden en estado PENDIENTE sin detalles
        OrdenCompra orden = new OrdenCompra();
        orden.setAfiliado(afiliado);
        orden.setUsuarioCreacion(usuario);
        orden.setFechaEntregaPrevista(ordenDTO.getFechaEntregaPrevista());
        orden.setEstado(OrdenCompraStatus.PENDIENTE);
        orden.setTotal(BigDecimal.ZERO);

        OrdenCompra savedOrden = ordenCompraRepository.save(orden);
        
        // Si se envían detalles, procesarlos de forma atómica
        if (ordenDTO.getDetalles() != null && !ordenDTO.getDetalles().isEmpty()) {
            procesarDetallesOrden(savedOrden, ordenDTO.getDetalles());
        }
        
        return convertToDTO(savedOrden);
    }

    /**
     * Crea una orden con todos sus detalles en una transacción atómica.
     * Los detalles se guardan y el total se calcula automáticamente.
     */
    @Transactional
    public OrdenCompraDTO saveConDetalles(OrdenCompraDTO ordenDTO) {
        return save(ordenDTO);
    }

    /**
     * Procesa y guarda todos los detalles de una orden, recalculando el total.
     * Este método es atómico: o se guardan todos los detalles o ninguno.
     */
    @Transactional
    private void procesarDetallesOrden(OrdenCompra orden, List<DetalleOrdenDTO> detalles) {
        BigDecimal totalFinal = BigDecimal.ZERO;
        
        for (DetalleOrdenDTO detalleDTO : detalles) {
            // Validar detalle
            validarDetalleOrden(detalleDTO);
            
            // Validar que el producto existe
            Producto producto = productoRepository.findById(detalleDTO.getProducto().getProductoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Producto", "id", detalleDTO.getProducto().getProductoId()));
            
            // Verificar que no exista ya este producto en la orden
            boolean productoYaExiste = detalleOrdenRepository.findByOrdenCompraOrdenCompraId(orden.getOrdenCompraId())
                    .stream()
                    .anyMatch(d -> d.getProducto().getProductoId().equals(producto.getProductoId()));
            
            if (productoYaExiste) {
                throw new BusinessLogicException("El producto " + producto.getNombre() + " ya existe en esta orden de compra");
            }
            
            // Crear y guardar detalle
            DetalleOrden detalle = new DetalleOrden();
            detalle.setOrdenCompra(orden);
            detalle.setProducto(producto);
            detalle.setCantidad(detalleDTO.getCantidad());
            detalle.setPrecioUnitario(detalleDTO.getPrecioUnitario());
            
            // Calcular subtotal
            BigDecimal subtotal = calcularSubtotal(detalle.getCantidad(), detalle.getPrecioUnitario());
            detalle.setSubtotal(subtotal);
            
            detalleOrdenRepository.save(detalle);
            totalFinal = totalFinal.add(subtotal);
        }
        
        // Actualizar el total de la orden
        orden.setTotal(totalFinal);
        orden.setFechaModificacion(LocalDate.now());
        ordenCompraRepository.save(orden);
    }

    public OrdenCompraDTO update(Long id, OrdenCompraDTO ordenDTO) {
        OrdenCompra existingOrden = ordenCompraRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Orden de Compra", "id", id));

        // Solo permitir actualización de fecha de entrega si está en estado PENDIENTE o APROBADA
        if (existingOrden.getEstado() > OrdenCompraStatus.APROBADA) {
            throw new BusinessLogicException("No se puede modificar una orden que ya está en proceso");
        }

        existingOrden.setFechaEntregaPrevista(ordenDTO.getFechaEntregaPrevista());
        // NO permitir actualización manual del total - siempre se calcula desde los detalles
        existingOrden.setFechaModificacion(LocalDate.now());
        
        // Actualizar el estado si se proporciona
        if (ordenDTO.getEstado() != null) {
            existingOrden.setEstado(ordenDTO.getEstado());
        }

        OrdenCompra updatedOrden = ordenCompraRepository.save(existingOrden);
        return convertToDTO(updatedOrden);
    }

    public OrdenCompraDTO cambiarEstado(Long id, Integer nuevoEstado) {
        OrdenCompra orden = ordenCompraRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Orden de Compra", "id", id));

        // Validar transiciones de estado válidas
        if (!esTransicionValida(orden.getEstado(), nuevoEstado)) {
            throw new BusinessLogicException("Transición de estado inválida");
        }

        orden.setEstado(nuevoEstado);
        orden.setFechaModificacion(LocalDate.now());

        OrdenCompra updatedOrden = ordenCompraRepository.save(orden);
        return convertToDTO(updatedOrden);
    }

    public void deleteById(Long id) {
        OrdenCompra orden = ordenCompraRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Orden de Compra", "id", id));

        // Solo permitir eliminación si está en estado PENDIENTE
        if (!orden.getEstado().equals(OrdenCompraStatus.PENDIENTE)) {
            throw new BusinessLogicException("No se puede eliminar una orden que ya está procesándose");
        }

        // Eliminar detalles primero (relación de cascada)
        detalleOrdenRepository.deleteAll(
            detalleOrdenRepository.findByOrdenCompraOrdenCompraId(id)
        );
        
        ordenCompraRepository.deleteById(id);
    }

    private boolean esTransicionValida(Integer estadoActual, Integer nuevoEstado) {
        // Validar que ambos estados son válidos
        if (!OrdenCompraStatus.esValido(estadoActual) || !OrdenCompraStatus.esValido(nuevoEstado)) {
            return false;
        }
        
        // Transiciones permitidas:
        // PENDIENTE -> APROBADA
        // APROBADA -> EN_PROCESO
        // EN_PROCESO -> COMPLETADA
        // NO permitir retroceder estados
        return nuevoEstado > estadoActual;
    }

    /**
     * Valida los datos de un detalle de orden
     */
    private void validarDetalleOrden(DetalleOrdenDTO detalleDTO) {
        // Nota: ordenCompraId puede ser null cuando se están creando detalles para una orden nueva
        // La validación de existencia de la orden se hace a nivel de la orden padre

        if (detalleDTO.getProducto() == null || detalleDTO.getProducto().getProductoId() == null) {
            throw new BusinessLogicException("El producto es obligatorio");
        }

        if (detalleDTO.getCantidad() == null || detalleDTO.getCantidad() <= 0) {
            throw new BusinessLogicException("La cantidad debe ser mayor a cero");
        }

        if (detalleDTO.getPrecioUnitario() == null || detalleDTO.getPrecioUnitario().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessLogicException("El precio unitario debe ser mayor a cero");
        }
    }

    /**
     * Calcula el subtotal de un detalle
     */
    private BigDecimal calcularSubtotal(Integer cantidad, BigDecimal precioUnitario) {
        if (cantidad == null || precioUnitario == null) {
            return BigDecimal.ZERO;
        }
        return precioUnitario.multiply(new BigDecimal(cantidad)).setScale(2, RoundingMode.HALF_UP);
    }

    private OrdenCompraDTO convertToDTO(OrdenCompra orden) {
        AfiliadoDTO afiliadoDTO = new AfiliadoDTO();
        afiliadoDTO.setAfiliadoId(orden.getAfiliado().getAfiliadoId());
        afiliadoDTO.setRazonSocial(orden.getAfiliado().getRazonSocial());
        
        UsuarioSistemaDTO usuarioDTO = null;
        if (orden.getUsuarioCreacion() != null) {
            usuarioDTO = new UsuarioSistemaDTO();
            usuarioDTO.setUsuarioId(orden.getUsuarioCreacion().getUsuarioId());
            usuarioDTO.setUsername(orden.getUsuarioCreacion().getUsername());
        }

        // Cargar detalles
        List<DetalleOrdenDTO> detalles = detalleOrdenRepository.findByOrdenCompraOrdenCompraId(orden.getOrdenCompraId())
                .stream()
                .map(this::convertDetalleToDTO)
                .collect(Collectors.toList());

        return new OrdenCompraDTO(
                orden.getOrdenCompraId(),
                afiliadoDTO,
                orden.getFechaEmision(),
                orden.getEstado(),
                orden.getTotal(),
                orden.getFechaEntregaPrevista(),
                usuarioDTO,
                orden.getFechaModificacion(),
                detalles
        );
    }

    private DetalleOrdenDTO convertDetalleToDTO(DetalleOrden detalle) {
        return new DetalleOrdenDTO(
                detalle.getDetalleId(),
                detalle.getOrdenCompra().getOrdenCompraId(),
                null, // ProductoDTO se cargaría desde ProductoService si fuera necesario
                detalle.getCantidad(),
                detalle.getPrecioUnitario(),
                detalle.getSubtotal()
        );
    }
}